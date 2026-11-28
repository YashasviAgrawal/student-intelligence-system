"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { questions, DIFFICULTIES, QUESTION_KINDS, SKILLS } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/dal";
import type { ActionState } from "@/lib/action-state";
import { GenerateSchema, generateTests } from "./service";

/* ── Admin: generate personalised tests (the mobile API reuses the same service) ── */

export async function generateTestsAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("admin", "mentor");
  const parsed = GenerateSchema.safeParse({
    studentIds: formData.getAll("studentIds"),
    kind: formData.get("kind"),
    subjectIds: formData.getAll("subjectIds"),
    questionCount: formData.get("questionCount"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  const made = await generateTests(user, parsed.data);
  revalidatePath("/admin", "layout");
  return { ok: true, message: `${made} personalised ${made === 1 ? "test" : "tests"} created` };
}

/* ── Admin: question bank ────────────────────────────────────────── */

const OptionSchema = z.object({
  id: z.string(),
  text: z.string().trim().min(1, "Every option needs text"),
  misconception: z.string().trim().max(200).nullable().optional(),
  errorType: z.enum(["concept", "calculation", "misread"]).nullable().optional(),
});

const QuestionSchema = z.object({
  id: z.string().optional(),
  subjectId: z.string().min(1),
  chapterId: z.string().min(1, "Pick a chapter"),
  kind: z.enum(QUESTION_KINDS),
  stem: z.string().trim().min(8, "Question text is too short").max(1200),
  options: z.array(OptionSchema).length(4),
  correctOptionId: z.string().min(1, "Mark the correct option"),
  explanation: z.string().trim().max(1200).default(""),
  difficulty: z.enum(DIFFICULTIES),
  skill: z.enum(SKILLS),
  expectedTimeSec: z.coerce.number().int().min(15).max(600),
  pyqYears: z.array(z.coerce.number().int().min(2000).max(2100)).default([]),
  status: z.enum(["active", "draft"]).default("active"),
});

export type QuestionInput = z.input<typeof QuestionSchema>;

export async function saveQuestionAction(input: QuestionInput): Promise<ActionState> {
  await requireUser("admin");
  const parsed = QuestionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  const { id, ...v } = parsed.data;
  if (!v.options.some((o) => o.id === v.correctOptionId)) return { ok: false, error: "Mark the correct option" };
  const options = v.options.map((o) => (o.id === v.correctOptionId ? { id: o.id, text: o.text } : o));
  if (id) await db.update(questions).set({ ...v, options }).where(eq(questions.id, id));
  else await db.insert(questions).values({ ...v, options });
  revalidatePath("/admin/questions");
  return { ok: true, message: id ? "Question updated" : "Question added to the bank" };
}

export async function setQuestionStatusAction(id: string, status: "active" | "draft") {
  await requireUser("admin");
  await db.update(questions).set({ status }).where(eq(questions.id, id));
  revalidatePath("/admin/questions");
}
