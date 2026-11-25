"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { examResults, exams, EXAM_TYPES } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/dal";
import { assertCanActOnStudent } from "@/lib/auth/permissions";
import type { ActionState } from "@/lib/action-state";
import { refreshAnalysis } from "@/features/diagnostics/service";

const ExamSchema = z.object({
  studentId: z.string().min(1),
  name: z.string().trim().min(2, "Give the exam a name").max(80),
  type: z.enum(EXAM_TYPES),
  heldOn: z.iso.date("Pick the exam date"),
});

export async function addExamAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("admin", "mentor");
  const parsed = ExamSchema.safeParse({
    studentId: formData.get("studentId"),
    name: formData.get("name"),
    type: formData.get("type"),
    heldOn: formData.get("heldOn"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const i of parsed.error.issues) (fieldErrors[String(i.path[0])] ??= []).push(i.message);
    return { ok: false, error: parsed.error.issues[0]?.message, fieldErrors };
  }
  await assertCanActOnStudent(user, parsed.data.studentId);

  const results: { subjectId: string; marksObtained: number; maxMarks: number }[] = [];
  const errors: Record<string, string[]> = {};
  for (const [key, raw] of formData.entries()) {
    if (!key.startsWith("marks:")) continue;
    const subjectId = key.slice(6);
    const marks = String(raw).trim();
    if (!marks) continue;
    const max = Number(formData.get(`max:${subjectId}`) ?? 100);
    const m = Number(marks);
    if (!Number.isFinite(m) || !Number.isFinite(max) || max <= 0 || m < 0 || m > max) {
      errors[`marks:${subjectId}`] = [`Must be between 0 and ${max}`];
      continue;
    }
    results.push({ subjectId, marksObtained: m, maxMarks: max });
  }
  if (Object.keys(errors).length) return { ok: false, error: "Some marks are out of range.", fieldErrors: errors };
  if (!results.length) return { ok: false, error: "Enter marks for at least one subject.", fieldErrors: { _: ["Enter marks for at least one subject."] } };

  await db.transaction(async (tx) => {
    const [exam] = await tx
      .insert(exams)
      .values({ ...parsed.data, enteredBy: user.id })
      .returning();
    await tx.insert(examResults).values(results.map((r) => ({ ...r, examId: exam.id })));
  });

  await refreshAnalysis(parsed.data.studentId, "exam_added");
  revalidatePath("/", "layout");
  return { ok: true, message: `${parsed.data.name} saved · analysis updated` };
}

export async function deleteExamAction(examId: string) {
  const user = await requireUser("admin", "mentor");
  const [e] = await db.select({ studentId: exams.studentId }).from(exams).where(eq(exams.id, examId)).limit(1);
  if (!e) return;
  await assertCanActOnStudent(user, e.studentId);
  await db.delete(exams).where(eq(exams.id, examId));
  await refreshAnalysis(e.studentId, "exam_added");
  revalidatePath("/", "layout");
}
