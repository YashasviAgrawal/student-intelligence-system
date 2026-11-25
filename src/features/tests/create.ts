import { desc, eq } from "drizzle-orm";
import type { DB } from "@/lib/db";
import { analysisSnapshots, questions, studentSubjects, testQuestions, tests } from "@/lib/db/schema";
import { generateTest } from "@/lib/engine/test-generator";
import { loadCurriculum, loadSettings, recentlySeenQuestionIds } from "../diagnostics/build-input";

/* Personalised test creation (M05). DB-agnostic so the seed can reuse it. */

export type CreateTestOptions = {
  kind: "diagnostic" | "practice" | "chapter";
  subjectIds?: string[];
  questionCount?: number;
  focusChapterIds?: string[];
  createdBy?: string | null;
  title?: string;
  seed?: string;
  createdAt?: Date;
};

const TITLES = {
  diagnostic: "Diagnostic test",
  practice: "Weak-area practice",
  chapter: "Chapter check",
} as const;

export async function createPersonalisedTest(db: DB, studentId: string, opts: CreateTestOptions) {
  const [curriculum, settings, bank, subs, [snapshot], seen] = await Promise.all([
    loadCurriculum(db),
    loadSettings(db),
    db.select().from(questions).where(eq(questions.status, "active")),
    db.select().from(studentSubjects).where(eq(studentSubjects.studentId, studentId)),
    db
      .select({ report: analysisSnapshots.report })
      .from(analysisSnapshots)
      .where(eq(analysisSnapshots.studentId, studentId))
      .orderBy(desc(analysisSnapshots.createdAt))
      .limit(1),
    recentlySeenQuestionIds(db, studentId),
  ]);

  const report = snapshot?.report;
  const subjectIds = opts.subjectIds?.length ? opts.subjectIds : curriculum.map((s) => s.id);
  const mastery: Record<string, number | undefined> = {};
  const subjectLevel: Record<string, number | undefined> = {};
  if (report) {
    for (const c of report.chapters) if (!c.estimated || opts.kind !== "diagnostic") mastery[c.chapterId] = c.mastery;
    for (const s of report.subjects) subjectLevel[s.subjectId] = s.score ?? undefined;
  }

  const count = opts.questionCount ?? (opts.kind === "diagnostic" ? 25 : 12);
  const out = generateTest({
    kind: opts.kind,
    subjectIds,
    questionCount: count,
    curriculum,
    bank: bank.map((q) => ({
      id: q.id,
      subjectId: q.subjectId,
      chapterId: q.chapterId,
      difficulty: q.difficulty,
      skill: q.skill,
      expectedTimeSec: q.expectedTimeSec,
      pyqYears: q.pyqYears,
    })),
    mastery,
    subjectLevel,
    selfRatings: Object.fromEntries(subs.map((s) => [s.subjectId, s.selfRating])),
    recentlySeen: seen,
    focusChapterIds: opts.focusChapterIds,
    weakBelow: settings.weakBelow,
    seed: opts.seed ?? `${studentId}:${Date.now()}`,
  });
  if (!out.questionIds.length) throw new Error("Not enough questions in the bank for this test.");

  const subjectNames = curriculum.filter((s) => subjectIds.includes(s.id)).map((s) => s.shortName);
  const title =
    opts.title ??
    (opts.kind === "diagnostic" && subjectIds.length === curriculum.length
      ? "Full diagnostic"
      : `${TITLES[opts.kind]}${subjectNames.length <= 2 ? ` · ${subjectNames.join(" & ")}` : ""}`);

  const [test] = await db
    .insert(tests)
    .values({
      studentId,
      title,
      kind: opts.kind,
      subjectIds,
      durationMin: out.durationMin,
      personalisation: out.personalisation,
      createdBy: opts.createdBy ?? null,
      ...(opts.createdAt ? { createdAt: opts.createdAt } : {}),
    })
    .returning();
  await db.insert(testQuestions).values(out.questionIds.map((questionId, order) => ({ testId: test.id, questionId, order })));
  return test;
}
