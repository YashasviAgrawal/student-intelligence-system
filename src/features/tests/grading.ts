import { and, eq, inArray } from "drizzle-orm";
import type { DB } from "@/lib/db";
import { attemptAnswers, attempts, questions, testQuestions, tests } from "@/lib/db/schema";

/* Attempt lifecycle (M06). DB-agnostic so the seed can simulate attempts. */

export async function startAttempt(db: DB, testId: string, studentId: string, now = new Date()) {
  const [existing] = await db.select().from(attempts).where(eq(attempts.testId, testId)).limit(1);
  if (existing) return existing;
  const [test] = await db.select().from(tests).where(and(eq(tests.id, testId), eq(tests.studentId, studentId))).limit(1);
  if (!test) throw new Error("Test not found");
  const [attempt] = await db
    .insert(attempts)
    .values({ testId, studentId, startedAt: now, deadlineAt: new Date(now.getTime() + test.durationMin * 60_000) })
    .returning();
  await db.update(tests).set({ status: "in_progress" }).where(eq(tests.id, testId));
  return attempt;
}

export type AnswerPatch = {
  selectedOptionId?: string | null;
  confidence?: "sure" | "unsure" | "guess" | null;
  timeSpentSec?: number;
  answeredAtSec?: number | null;
  flagged?: boolean;
  changes?: number;
};

export async function saveAnswer(db: DB, attemptId: string, questionId: string, patch: AnswerPatch) {
  const values = {
    attemptId,
    questionId,
    selectedOptionId: patch.selectedOptionId ?? null,
    confidence: patch.confidence ?? null,
    timeSpentSec: Math.max(0, Math.min(3600, patch.timeSpentSec ?? 0)),
    answeredAtSec: patch.answeredAtSec ?? null,
    flagged: patch.flagged ?? false,
    changes: patch.changes ?? 0,
  };
  await db
    .insert(attemptAnswers)
    .values(values)
    .onConflictDoUpdate({
      target: [attemptAnswers.attemptId, attemptAnswers.questionId],
      set: {
        selectedOptionId: values.selectedOptionId,
        confidence: values.confidence,
        timeSpentSec: values.timeSpentSec,
        answeredAtSec: values.answeredAtSec,
        flagged: values.flagged,
        changes: values.changes,
      },
    });
}

export async function submitAttempt(db: DB, attemptId: string, now = new Date()) {
  const [attempt] = await db.select().from(attempts).where(eq(attempts.id, attemptId)).limit(1);
  if (!attempt) throw new Error("Attempt not found");
  if (attempt.submittedAt) return attempt;

  const tq = await db.select({ questionId: testQuestions.questionId }).from(testQuestions).where(eq(testQuestions.testId, attempt.testId));
  const qs = await db
    .select({ id: questions.id, correct: questions.correctOptionId, marks: questions.marks })
    .from(questions)
    .where(inArray(questions.id, tq.map((t) => t.questionId)));
  const answers = await db.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, attemptId));
  const byQ = new Map(answers.map((a) => [a.questionId, a]));

  let score = 0;
  let maxScore = 0;
  for (const q of qs) {
    maxScore += q.marks;
    const a = byQ.get(q.id);
    const isCorrect = a?.selectedOptionId ? a.selectedOptionId === q.correct : null;
    if (isCorrect) score += q.marks;
    if (a) await db.update(attemptAnswers).set({ isCorrect }).where(eq(attemptAnswers.id, a.id));
    else await db.insert(attemptAnswers).values({ attemptId, questionId: q.id, isCorrect: null, timeSpentSec: 0 });
  }

  const [done] = await db
    .update(attempts)
    .set({ submittedAt: now, score, maxScore })
    .where(eq(attempts.id, attemptId))
    .returning();
  await db.update(tests).set({ status: "submitted" }).where(eq(tests.id, attempt.testId));
  return done;
}
