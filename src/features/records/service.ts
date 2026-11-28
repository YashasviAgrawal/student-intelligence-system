import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { examResults, exams, EXAM_TYPES } from "@/lib/db/schema";
import type { CurrentUser } from "@/lib/auth/dal";
import { assertCanActOnStudent } from "@/lib/auth/permissions";
import { refreshAnalysis } from "@/features/diagnostics/service";

/* Exam records (M04): shared by the admin console and the mentor app. */

export const ExamInputSchema = z.object({
  studentId: z.string().min(1),
  name: z.string().trim().min(2, "Give the exam a name").max(80),
  type: z.enum(EXAM_TYPES),
  heldOn: z.iso.date("Pick the exam date"),
  results: z
    .array(
      z
        .object({ subjectId: z.string().min(1), marksObtained: z.coerce.number().min(0), maxMarks: z.coerce.number().positive() })
        .refine((r) => r.marksObtained <= r.maxMarks, { message: "Marks can't exceed the maximum", path: ["marksObtained"] }),
    )
    .min(1, "Enter marks for at least one subject."),
});

export type ExamInput = z.infer<typeof ExamInputSchema>;

export async function addExam(user: CurrentUser, input: ExamInput) {
  await assertCanActOnStudent(user, input.studentId);
  const { results, ...exam } = input;
  const id = await db.transaction(async (tx) => {
    const [row] = await tx.insert(exams).values({ ...exam, enteredBy: user.id }).returning();
    await tx.insert(examResults).values(results.map((r) => ({ ...r, examId: row.id })));
    return row.id;
  });
  await refreshAnalysis(input.studentId, "exam_added");
  return id;
}

export async function deleteExam(user: CurrentUser, examId: string) {
  const [e] = await db.select({ studentId: exams.studentId }).from(exams).where(eq(exams.id, examId)).limit(1);
  if (!e) return;
  await assertCanActOnStudent(user, e.studentId);
  await db.delete(exams).where(eq(exams.id, examId));
  await refreshAnalysis(e.studentId, "exam_added");
}
