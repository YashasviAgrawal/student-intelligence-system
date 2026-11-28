import "server-only";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { attempts, students, tests } from "@/lib/db/schema";
import type { CurrentUser } from "@/lib/auth/dal";
import { assertCanActOnStudent } from "@/lib/auth/permissions";
import { ApiError } from "@/lib/api/http";
import type { ResultDTO, ResultKind, TakeDTO, TestIntroDTO } from "@/lib/api/contracts";
import { classifyAnswer } from "@/lib/engine/analyze";
import { refreshAnalysis } from "@/features/diagnostics/service";
import { notify } from "@/features/mentor/notify";
import { createPersonalisedTest } from "./create";
import { saveAnswer, startAttempt, submitAttempt } from "./grading";
import { getTestBundle } from "./queries";

/* Test flows (M05/M06) shared by the admin console and the mobile API. */

export async function studentIdFor(userId: string) {
  const [s] = await db.select({ id: students.id }).from(students).where(eq(students.userId, userId)).limit(1);
  if (!s) throw new ApiError(404, "Student profile not found");
  return s.id;
}

export const GenerateSchema = z.object({
  studentIds: z.array(z.string().min(1)).min(1, "Pick at least one student"),
  kind: z.enum(["diagnostic", "practice", "chapter"]),
  subjectIds: z.array(z.string()).default([]),
  questionCount: z.coerce.number().int().min(5).max(40),
});

/** Admins and mentors set personalised tests; each student is notified. */
export async function generateTests(user: CurrentUser, input: z.infer<typeof GenerateSchema>) {
  let made = 0;
  for (const sid of input.studentIds) {
    await assertCanActOnStudent(user, sid);
    const test = await createPersonalisedTest(db, sid, { kind: input.kind, subjectIds: input.subjectIds, questionCount: input.questionCount, createdBy: user.id });
    const [s] = await db.select({ userId: students.userId }).from(students).where(eq(students.id, sid)).limit(1);
    if (s) await notify(s.userId, { kind: "test_assigned", title: `New test: ${test.title}`, body: `${user.name} set you a personalised test.`, href: `/tests/${test.id}` });
    made++;
  }
  return made;
}

/** Student self-serve: reuse an open test of the same kind, else build a new one. */
export async function startSelfTest(user: CurrentUser, kind: "diagnostic" | "practice", subjectId?: string) {
  const studentId = await studentIdFor(user.id);
  if (!subjectId) {
    const [open] = await db
      .select({ id: tests.id })
      .from(tests)
      .where(and(eq(tests.studentId, studentId), eq(tests.kind, kind), eq(tests.status, "assigned")))
      .limit(1);
    if (open) return open.id;
  }
  const test = await createPersonalisedTest(db, studentId, {
    kind,
    subjectIds: subjectId ? [subjectId] : undefined,
    questionCount: kind === "diagnostic" ? 25 : 12,
    createdBy: user.id,
  });
  return test.id;
}

export async function testIntro(studentId: string, testId: string): Promise<TestIntroDTO> {
  const bundle = await getTestBundle(testId, studentId);
  if (!bundle) throw new ApiError(404, "Test not found");
  const { test, attempt, questions } = bundle;
  return {
    test: { id: test.id, title: test.title, kind: test.kind, status: test.status, durationMin: test.durationMin, personalisation: test.personalisation },
    questionCount: questions.length,
    attempt: attempt
      ? { id: attempt.id, startedAt: attempt.startedAt.toISOString(), deadlineAt: attempt.deadlineAt.toISOString(), submittedAt: attempt.submittedAt?.toISOString() ?? null }
      : null,
  };
}

/** Questions (without answers) plus any saved progress: used to start and to resume. */
export async function takePayload(studentId: string, testId: string, start = false): Promise<TakeDTO> {
  if (start) await startAttempt(db, testId, studentId);
  const bundle = await getTestBundle(testId, studentId);
  if (!bundle) throw new ApiError(404, "Test not found");
  if (!bundle.attempt) throw new ApiError(409, "This test hasn't been started yet.");
  if (bundle.attempt.submittedAt) throw new ApiError(409, "This test is already submitted.");
  return {
    testId,
    title: bundle.test.title,
    attemptId: bundle.attempt.id,
    startedAt: bundle.attempt.startedAt.toISOString(),
    deadlineAt: bundle.attempt.deadlineAt.toISOString(),
    serverNow: new Date().toISOString(),
    questions: bundle.questions.map((q) => ({
      id: q.id,
      stem: q.stem,
      kind: q.kind,
      options: q.options.map((o) => ({ id: o.id, text: o.text })),
      difficulty: q.difficulty,
      chapterName: q.chapterName,
      subjectCode: q.subjectCode,
      subjectShort: q.subjectShort,
      colorSlot: q.colorSlot,
      pyqYears: q.pyqYears,
    })),
    answers: Object.fromEntries(
      bundle.answers.map((a) => [
        a.questionId,
        { selectedOptionId: a.selectedOptionId, confidence: a.confidence, flagged: a.flagged, timeSpentSec: a.timeSpentSec, changes: a.changes, answeredAtSec: a.answeredAtSec },
      ]),
    ),
  };
}

export const AnswerSchema = z.object({
  questionId: z.string(),
  selectedOptionId: z.string().nullable().optional(),
  confidence: z.enum(["sure", "unsure", "guess"]).nullable().optional(),
  timeSpentSec: z.number().min(0).max(3600),
  answeredAtSec: z.number().min(0).nullable().optional(),
  flagged: z.boolean().optional(),
  changes: z.number().int().min(0).max(100).optional(),
});

async function ownAttempt(userId: string, attemptId: string) {
  const studentId = await studentIdFor(userId);
  const [a] = await db.select().from(attempts).where(and(eq(attempts.id, attemptId), eq(attempts.studentId, studentId))).limit(1);
  if (!a) throw new ApiError(404, "Attempt not found");
  return a;
}

export async function saveAnswerFor(user: CurrentUser, attemptId: string, input: z.infer<typeof AnswerSchema>) {
  const a = await ownAttempt(user.id, attemptId);
  if (a.submittedAt) throw new ApiError(409, "This test is already submitted.");
  await saveAnswer(db, attemptId, input.questionId, input);
}

export async function submitFor(user: CurrentUser, attemptId: string) {
  const a = await ownAttempt(user.id, attemptId);
  await submitAttempt(db, attemptId);
  await refreshAnalysis(a.studentId, "test_submitted");
  return { testId: a.testId };
}

/** Score, error-type breakdown and full answer review for a submitted test. */
export async function testResult(studentId: string, testId: string): Promise<ResultDTO> {
  const bundle = await getTestBundle(testId, studentId, true);
  if (!bundle) throw new ApiError(404, "Test not found");
  const { test, attempt, answers, questions } = bundle;
  if (!attempt?.submittedAt) throw new ApiError(409, "This test hasn't been submitted yet.");
  const byQ = new Map(answers.map((a) => [a.questionId, a]));
  const windowSec = (attempt.deadlineAt.getTime() - attempt.startedAt.getTime()) / 1000;

  const rows = questions.map((q) => {
    const a = byQ.get(q.id);
    const answered = !!a?.selectedOptionId;
    const isCorrect = answered ? a!.selectedOptionId === q.correctOptionId : null;
    const chosen = q.options.find((o) => o.id === a?.selectedOptionId);
    const kind = classifyAnswer({
      questionId: q.id,
      attemptId: attempt.id,
      attemptAt: attempt.submittedAt!.toISOString(),
      subjectId: q.subjectId,
      chapterId: q.chapterId,
      difficulty: q.difficulty,
      skill: q.skill,
      expectedTimeSec: q.expectedTimeSec,
      timeSpentSec: a?.timeSpentSec ?? 0,
      isCorrect,
      confidence: a?.confidence ?? null,
      optionErrorType: chosen && !isCorrect ? (chosen.errorType ?? null) : null,
      misconception: chosen && !isCorrect ? (chosen.misconception ?? null) : null,
      lateInTest: a?.answeredAtSec != null ? a.answeredAtSec > windowSec * 0.9 : !answered,
    });
    return {
      questionId: q.id,
      stem: q.stem,
      subjectCode: q.subjectCode,
      subjectShort: q.subjectShort,
      colorSlot: q.colorSlot,
      chapterName: q.chapterName,
      options: q.options.map((o) => ({ id: o.id, text: o.text })),
      correctOptionId: q.correctOptionId,
      selectedOptionId: a?.selectedOptionId ?? null,
      confidence: a?.confidence ?? null,
      isCorrect,
      misconception: chosen && !isCorrect ? (chosen.misconception ?? null) : null,
      explanation: q.explanation,
      kind,
      subjectId: q.subjectId,
    };
  });

  const mix: Partial<Record<ResultKind, number>> = {};
  for (const r of rows) if (r.kind) mix[r.kind] = (mix[r.kind] ?? 0) + 1;
  const bySubject = new Map<string, { code: string; shortName: string; colorSlot: number; total: number; correct: number }>();
  for (const r of rows) {
    const s = bySubject.get(r.subjectId) ?? { code: r.subjectCode, shortName: r.subjectShort, colorSlot: r.colorSlot, total: 0, correct: 0 };
    s.total++;
    if (r.isCorrect) s.correct++;
    bySubject.set(r.subjectId, s);
  }
  const score = attempt.score ?? 0;
  const maxScore = attempt.maxScore ?? questions.length;
  return {
    test: { id: test.id, title: test.title, kind: test.kind },
    score,
    maxScore,
    percent: maxScore ? Math.round((score / maxScore) * 100) : 0,
    timeUsedSec: Math.round((attempt.submittedAt.getTime() - attempt.startedAt.getTime()) / 1000),
    correct: rows.filter((r) => r.isCorrect).length,
    wrong: rows.filter((r) => r.isCorrect === false).length,
    skipped: rows.filter((r) => r.isCorrect === null).length,
    mix,
    bySubject: [...bySubject.values()],
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    rows: rows.map(({ subjectId: _s, ...r }) => r),
  };
}
