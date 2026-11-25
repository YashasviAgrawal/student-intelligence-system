import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";
import type { DB } from "@/lib/db";
import {
  analysisSnapshots,
  attemptAnswers,
  attempts,
  chapters,
  examResults,
  exams,
  questions,
  settings as settingsT,
  studentSubjects,
  students,
  studyProfiles,
  subjects,
  testQuestions as testQuestionsView,
  tests,
} from "@/lib/db/schema";
import { analyze } from "@/lib/engine/analyze";
import type { AnalysisReport, EngineAnswer, EngineCurriculum, EngineInput } from "@/lib/engine/types";
import { DEFAULT_SETTINGS, SETTINGS_KEY, SettingsSchema } from "../curriculum/settings-schema";

/* DB → EngineInput. No "server-only" import so the seed script can reuse it. */

export async function loadCurriculum(db: DB): Promise<EngineCurriculum> {
  const [subs, chs] = await Promise.all([
    db.select().from(subjects).orderBy(asc(subjects.order)),
    db.select().from(chapters).orderBy(asc(chapters.order)),
  ]);
  return subs.map((s) => ({
    id: s.id,
    code: s.code,
    name: s.name,
    shortName: s.shortName,
    colorSlot: s.colorSlot,
    chapters: chs
      .filter((c) => c.subjectId === s.id)
      .map((c) => ({ id: c.id, name: c.name, unit: c.unit, boardWeightage: c.boardWeightage, difficulty: c.difficulty, expectedHours: c.expectedHours })),
  }));
}

export async function loadSettings(db: DB) {
  const [row] = await db.select().from(settingsT).where(eq(settingsT.key, SETTINGS_KEY)).limit(1);
  const parsed = SettingsSchema.safeParse({ ...DEFAULT_SETTINGS, ...((row?.value as object) ?? {}) });
  return parsed.success ? parsed.data : DEFAULT_SETTINGS;
}

export async function loadAnswers(db: DB, studentId: string, until?: Date): Promise<EngineAnswer[]> {
  const rows = await db
    .select({
      questionId: attemptAnswers.questionId,
      attemptId: attemptAnswers.attemptId,
      selectedOptionId: attemptAnswers.selectedOptionId,
      isCorrect: attemptAnswers.isCorrect,
      confidence: attemptAnswers.confidence,
      timeSpentSec: attemptAnswers.timeSpentSec,
      answeredAtSec: attemptAnswers.answeredAtSec,
      submittedAt: attempts.submittedAt,
      startedAt: attempts.startedAt,
      deadlineAt: attempts.deadlineAt,
      subjectId: questions.subjectId,
      chapterId: questions.chapterId,
      difficulty: questions.difficulty,
      skill: questions.skill,
      expectedTimeSec: questions.expectedTimeSec,
      options: questions.options,
    })
    .from(attemptAnswers)
    .innerJoin(attempts, eq(attempts.id, attemptAnswers.attemptId))
    .innerJoin(questions, eq(questions.id, attemptAnswers.questionId))
    .where(and(eq(attempts.studentId, studentId), isNotNull(attempts.submittedAt)))
    .orderBy(asc(attempts.submittedAt));

  return rows
    .filter((r) => !until || (r.submittedAt && r.submittedAt <= until))
    .map((r) => {
      const windowSec = (r.deadlineAt.getTime() - r.startedAt.getTime()) / 1000;
      const opt = r.selectedOptionId ? r.options.find((o) => o.id === r.selectedOptionId) : undefined;
      const answered = r.selectedOptionId != null;
      return {
        questionId: r.questionId,
        attemptId: r.attemptId,
        attemptAt: (r.submittedAt ?? r.startedAt).toISOString(),
        subjectId: r.subjectId,
        chapterId: r.chapterId,
        difficulty: r.difficulty,
        skill: r.skill,
        expectedTimeSec: r.expectedTimeSec,
        timeSpentSec: r.timeSpentSec,
        isCorrect: answered ? !!r.isCorrect : null,
        confidence: r.confidence,
        optionErrorType: opt && !r.isCorrect ? (opt.errorType ?? null) : null,
        misconception: opt && !r.isCorrect ? (opt.misconception ?? null) : null,
        lateInTest: r.answeredAtSec != null ? r.answeredAtSec > windowSec * 0.9 : !answered,
      } satisfies EngineAnswer;
    });
}

export async function buildEngineInput(db: DB, studentId: string, now: Date = new Date()): Promise<EngineInput | null> {
  const [student] = await db.select().from(students).where(eq(students.id, studentId)).limit(1);
  if (!student) return null;
  const nowIso = now.toISOString().slice(0, 10);

  const [settings, curriculum, subs, habitsRow, examRows, answers, history] = await Promise.all([
    loadSettings(db),
    loadCurriculum(db),
    db.select().from(studentSubjects).where(eq(studentSubjects.studentId, studentId)),
    db.select().from(studyProfiles).where(eq(studyProfiles.studentId, studentId)).limit(1),
    db.select().from(exams).where(eq(exams.studentId, studentId)).orderBy(asc(exams.heldOn)),
    loadAnswers(db, studentId, now),
    db
      .select({ at: analysisSnapshots.createdAt, overall: analysisSnapshots.overall })
      .from(analysisSnapshots)
      .where(eq(analysisSnapshots.studentId, studentId))
      .orderBy(desc(analysisSnapshots.createdAt))
      .limit(12),
  ]);
  const validExams = examRows.filter((e) => e.heldOn <= nowIso);
  const results = validExams.length
    ? await db.select().from(examResults).where(inArray(examResults.examId, validExams.map((e) => e.id)))
    : [];

  return {
    now: now.toISOString(),
    settings: {
      weakBelow: settings.weakBelow,
      strongFrom: settings.strongFrom,
      onTrackTolerance: settings.onTrackTolerance,
      atRiskGap: settings.atRiskGap,
      targetGapFlag: settings.targetGapFlag,
      boardExamDate: settings.boardExamDate,
    },
    target: student.targetPercentage ?? 85,
    subjectTargets: Object.fromEntries(subs.map((s) => [s.subjectId, s.targetPercentage])),
    selfRatings: Object.fromEntries(subs.map((s) => [s.subjectId, s.selfRating])),
    habits: habitsRow[0]?.answers ?? null,
    curriculum,
    exams: validExams.map((e) => ({
      id: e.id,
      name: e.name,
      type: e.type,
      heldOn: e.heldOn,
      results: results.filter((r) => r.examId === e.id).map((r) => ({ subjectId: r.subjectId, pct: (r.marksObtained / r.maxMarks) * 100 })),
    })),
    answers,
    history: history
      .filter((h) => h.at <= now)
      .reverse()
      .map((h) => ({ at: h.at.toISOString(), overall: h.overall, subjects: {} })),
  };
}

export async function runAnalysis(
  db: DB,
  studentId: string,
  trigger: "test_submitted" | "exam_added" | "profile_updated" | "manual" | "seed",
  now: Date = new Date(),
): Promise<AnalysisReport | null> {
  const input = await buildEngineInput(db, studentId, now);
  if (!input) return null;
  if (!input.exams.length && !input.answers.length) return null;
  const report = analyze(input);
  await db.insert(analysisSnapshots).values({
    studentId,
    trigger,
    overall: report.overall.current,
    predicted: report.overall.predicted,
    status: report.overall.status,
    report,
    createdAt: now,
  });
  return report;
}

/** Questions this student has seen in submitted tests (most recent first). */
export async function recentlySeenQuestionIds(db: DB, studentId: string) {
  const rows = await db
    .select({ id: testQuestionsView.questionId })
    .from(testQuestionsView)
    .innerJoin(tests, eq(tests.id, testQuestionsView.testId))
    .where(eq(tests.studentId, studentId));
  return rows.map((r) => r.id);
}
