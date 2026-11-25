"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { attempts, questions, students, tests, DIFFICULTIES, QUESTION_KINDS, SKILLS } from "@/lib/db/schema";
import { requireUser } from "@/lib/auth/dal";
import { assertCanActOnStudent } from "@/lib/auth/permissions";
import type { ActionState } from "@/lib/action-state";
import { refreshAnalysis } from "@/features/diagnostics/service";
import { notify } from "@/features/mentor/notify";
import { createPersonalisedTest } from "./create";
import { saveAnswer, startAttempt, submitAttempt } from "./grading";

async function currentStudentId(userId: string) {
  const [s] = await db.select({ id: students.id }).from(students).where(eq(students.userId, userId)).limit(1);
  if (!s) throw new Error("Student profile not found");
  return s.id;
}

/* ── Admin / mentor: generate tests for students ─────────────────── */

const GenerateSchema = z.object({
  studentIds: z.array(z.string().min(1)).min(1, "Pick at least one student"),
  kind: z.enum(["diagnostic", "practice", "chapter"]),
  subjectIds: z.array(z.string()).default([]),
  questionCount: z.coerce.number().int().min(5).max(40),
});

export async function generateTestsAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser("admin", "mentor");
  const parsed = GenerateSchema.safeParse({
    studentIds: formData.getAll("studentIds"),
    kind: formData.get("kind"),
    subjectIds: formData.getAll("subjectIds"),
    questionCount: formData.get("questionCount"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  const { studentIds, kind, subjectIds, questionCount } = parsed.data;
  let made = 0;
  for (const sid of studentIds) {
    await assertCanActOnStudent(user, sid);
    const test = await createPersonalisedTest(db, sid, { kind, subjectIds, questionCount, createdBy: user.id });
    const [s] = await db.select({ userId: students.userId }).from(students).where(eq(students.id, sid)).limit(1);
    if (s) await notify(s.userId, { kind: "test_assigned", title: `New test: ${test.title}`, body: `${user.name} set you a personalised test.`, href: `/student/tests/${test.id}` });
    made++;
  }
  revalidatePath("/", "layout");
  return { ok: true, message: `${made} personalised ${made === 1 ? "test" : "tests"} created` };
}

/* ── Student: self-serve diagnostic / practice ───────────────────── */

export async function startSelfTestAction(kind: "diagnostic" | "practice", subjectId?: string) {
  const user = await requireUser("student");
  const studentId = await currentStudentId(user.id);
  // Reuse an unfinished test of the same kind instead of piling up new ones.
  const [open] = await db
    .select({ id: tests.id })
    .from(tests)
    .where(and(eq(tests.studentId, studentId), eq(tests.kind, kind), eq(tests.status, "assigned")))
    .limit(1);
  const id = open && !subjectId
    ? open.id
    : (await createPersonalisedTest(db, studentId, { kind, subjectIds: subjectId ? [subjectId] : undefined, questionCount: kind === "diagnostic" ? 25 : 12, createdBy: user.id })).id;
  revalidatePath("/student", "layout");
  redirect(`/student/tests/${id}`);
}

export async function beginAttemptAction(testId: string) {
  const user = await requireUser("student");
  const studentId = await currentStudentId(user.id);
  await startAttempt(db, testId, studentId);
  redirect(`/student/tests/${testId}/take`);
}

const AnswerSchema = z.object({
  attemptId: z.string(),
  questionId: z.string(),
  selectedOptionId: z.string().nullable().optional(),
  confidence: z.enum(["sure", "unsure", "guess"]).nullable().optional(),
  timeSpentSec: z.number().min(0).max(3600),
  answeredAtSec: z.number().min(0).nullable().optional(),
  flagged: z.boolean().optional(),
  changes: z.number().int().min(0).max(100).optional(),
});

async function ownAttempt(userId: string, attemptId: string) {
  const studentId = await currentStudentId(userId);
  const [a] = await db.select().from(attempts).where(and(eq(attempts.id, attemptId), eq(attempts.studentId, studentId))).limit(1);
  if (!a) throw new Error("Attempt not found");
  return a;
}

export async function saveAnswerAction(input: z.input<typeof AnswerSchema>) {
  const user = await requireUser("student");
  const v = AnswerSchema.parse(input);
  const a = await ownAttempt(user.id, v.attemptId);
  if (a.submittedAt) return { ok: false as const, reason: "submitted" };
  await saveAnswer(db, v.attemptId, v.questionId, v);
  return { ok: true as const };
}

export async function submitAttemptAction(attemptId: string) {
  const user = await requireUser("student");
  const a = await ownAttempt(user.id, attemptId);
  await submitAttempt(db, attemptId);
  await refreshAnalysis(a.studentId, "test_submitted");
  revalidatePath("/", "layout");
  redirect(`/student/tests/${a.testId}/result`);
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
