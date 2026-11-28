"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/dal";
import type { ActionState } from "@/lib/action-state";
import { addExam, deleteExam, ExamInputSchema } from "./service";

/* Admin console form actions. The mentor app calls the same service via /api/v1. */

export async function addExamAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("admin", "mentor");
  const results: { subjectId: string; marksObtained: string; maxMarks: string }[] = [];
  for (const [key, raw] of formData.entries()) {
    if (!key.startsWith("marks:") || !String(raw).trim()) continue;
    const subjectId = key.slice(6);
    results.push({ subjectId, marksObtained: String(raw), maxMarks: String(formData.get(`max:${subjectId}`) ?? 100) });
  }
  const parsed = ExamInputSchema.safeParse({
    studentId: formData.get("studentId"),
    name: formData.get("name"),
    type: formData.get("type"),
    heldOn: formData.get("heldOn"),
    results,
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const i of parsed.error.issues) {
      const key = i.path[0] === "results" ? (typeof i.path[1] === "number" ? `marks:${results[i.path[1]]?.subjectId}` : "_") : String(i.path[0]);
      (fieldErrors[key] ??= []).push(i.message);
    }
    return { ok: false, error: parsed.error.issues[0]?.message, fieldErrors };
  }
  await addExam(user, parsed.data);
  revalidatePath("/admin", "layout");
  return { ok: true, message: `${parsed.data.name} saved · analysis updated` };
}

export async function deleteExamAction(examId: string) {
  const user = await requireUser("admin", "mentor");
  await deleteExam(user, examId);
  revalidatePath("/admin", "layout");
}
