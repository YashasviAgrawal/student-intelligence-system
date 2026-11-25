import { asc, desc, eq } from "drizzle-orm";
import type { DB } from "../index";
import { analysisSnapshots, chapters, questions, subjects, testQuestions, tests, type QuestionOption } from "../schema";
import { createPersonalisedTest } from "../../../features/tests/create";
import { saveAnswer, startAttempt, submitAttempt } from "../../../features/tests/grading";
import { runAnalysis } from "../../../features/diagnostics/build-input";
import { QUESTION_BANK } from "./question-bank";
import { abilityFor } from "./students";
import { rng } from "./rng";
import type { SeededStudent } from "./students";

const D = { e: "easy", m: "medium", h: "hard" } as const;
const K = { r: "remember", u: "understand", a: "apply", n: "analyse" } as const;
const E = { c: "concept", k: "calculation", r: "misread" } as const;
const BASE_TIME = { easy: 45, medium: 70, hard: 105 } as const;

export async function seedQuestionBank(db: DB) {
  const subs = await db.select().from(subjects);
  const chs = await db.select().from(chapters).orderBy(asc(chapters.order));
  let count = 0;
  for (const q of QUESTION_BANK) {
    const subject = subs.find((s) => s.code === q.s)!;
    const chapter = chs.find((c) => c.subjectId === subject.id && c.name.startsWith(q.c));
    if (!chapter) throw new Error(`Seed: no chapter "${q.c}" in ${q.s}`);
    const ids = ["a", "b", "c", "d"];
    // Shuffle option positions deterministically so the answer isn't always "a".
    const r = rng(q.q);
    const order = [0, 1, 2, 3].sort(() => r.next() - 0.5);
    const options: QuestionOption[] = order.map((src, pos) => ({
      id: ids[pos],
      text: q.o[src],
      misconception: src === q.a ? null : (q.m?.[src] ?? null),
      errorType: src === q.a ? null : q.e?.[src] ? E[q.e[src]!] : "concept",
    }));
    const difficulty = D[q.d];
    const numeric = q.s === "MATH" || (q.s === "SCI" && /[0-9]/.test(q.q));
    await db.insert(questions).values({
      subjectId: subject.id,
      chapterId: chapter.id,
      kind: q.kind ?? "mcq",
      stem: q.q,
      options,
      correctOptionId: ids[order.indexOf(q.a)],
      explanation: q.x,
      difficulty,
      skill: K[q.k],
      marks: 1,
      expectedTimeSec: q.t ?? BASE_TIME[difficulty] + (numeric ? 20 : 0),
      pyqYears: q.y ?? [],
    });
    count++;
  }
  return count;
}

type Behaviour = { sureWhenRight: number; sureWhenWrong: number; guessWhenWrong: number; speed: number; rushWrong: number; skipLate: number };
const BEHAVIOUR: Record<string, Behaviour> = {
  topper: { sureWhenRight: 0.9, sureWhenWrong: 0.25, guessWhenWrong: 0.35, speed: 0.8, rushWrong: 0.05, skipLate: 0 },
  riser: { sureWhenRight: 0.75, sureWhenWrong: 0.55, guessWhenWrong: 0.2, speed: 1, rushWrong: 0.1, skipLate: 0 },
  struggler: { sureWhenRight: 0.45, sureWhenWrong: 0.15, guessWhenWrong: 0.6, speed: 1.25, rushWrong: 0.1, skipLate: 0.35 },
  careless: { sureWhenRight: 0.8, sureWhenWrong: 0.5, guessWhenWrong: 0.1, speed: 0.6, rushWrong: 0.7, skipLate: 0 },
  decliner: { sureWhenRight: 0.7, sureWhenWrong: 0.65, guessWhenWrong: 0.15, speed: 0.9, rushWrong: 0.25, skipLate: 0.05 },
  anxious: { sureWhenRight: 0.5, sureWhenWrong: 0.2, guessWhenWrong: 0.3, speed: 1.35, rushWrong: 0.05, skipLate: 0.25 },
  steady: { sureWhenRight: 0.75, sureWhenWrong: 0.35, guessWhenWrong: 0.3, speed: 1, rushWrong: 0.1, skipLate: 0.02 },
};

/** Chapter-specific weak spots so analyses have recognisable stories. */
const CHAPTER_TILT: Record<string, Record<string, number>> = {
  "Aarav Mehta": { "Light: Reflection and Refraction": -22, Electricity: -16, "Reading: Discursive & Case-based Passages": -12, Triangles: 6 },
  "Diya Nair": { "Nationalism in India": -12 },
  "Kabir Singh": { "Quadratic Equations": -15, "Introduction to Trigonometry": -14 },
  "Ishaan Verma": { "Carbon and its Compounds": -18, "Life Processes": -10 },
  "Meera Joshi": { "Some Applications of Trigonometry": -15 },
  "Sara Khan": { Triangles: -14, "Coordinate Geometry": -10 },
  "Arjun Reddy": { "Sectors of the Indian Economy": -14, Grammar: -10 },
};

async function simulateTest(db: DB, student: SeededStudent, testId: string, at: Date, examIndex: number) {
  const b = BEHAVIOUR[student.profile] ?? BEHAVIOUR.steady;
  const r = rng(`${student.name}:${at.toISOString()}`);
  const attempt = await startAttempt(db, testId, student.studentId, at);
  const qs = await db
    .select({
      id: questions.id,
      options: questions.options,
      correct: questions.correctOptionId,
      difficulty: questions.difficulty,
      expected: questions.expectedTimeSec,
      chapterName: chapters.name,
      code: subjects.code,
    })
    .from(testQuestions)
    .innerJoin(questions, eq(questions.id, testQuestions.questionId))
    .innerJoin(chapters, eq(chapters.id, questions.chapterId))
    .innerJoin(subjects, eq(subjects.id, questions.subjectId))
    .where(eq(testQuestions.testId, testId))
    .orderBy(asc(testQuestions.order));

  const windowSec = (attempt.deadlineAt.getTime() - attempt.startedAt.getTime()) / 1000;
  let clock = 0;
  for (const [i, q] of qs.entries()) {
    const ability =
      abilityFor(student.name, student.profile, q.code, examIndex) + (CHAPTER_TILT[student.name]?.[q.chapterName] ?? 0) + r.normal(0, 5);
    const p = Math.min(0.97, Math.max(0.05, ability / 100 + (q.difficulty === "easy" ? 0.12 : q.difficulty === "hard" ? -0.16 : 0)));
    const late = i >= qs.length * 0.8;
    if (late && r.chance(b.skipLate)) {
      clock += 5;
      await saveAnswer(db, attempt.id, q.id, { selectedOptionId: null, timeSpentSec: 5, answeredAtSec: windowSec * 0.97 });
      continue;
    }
    const correct = r.chance(p);
    let selected = q.correct;
    let confidence: "sure" | "unsure" | "guess";
    let time = q.expected * b.speed * Math.exp(r.normal(0, 0.25));
    if (correct) {
      confidence = r.chance(b.sureWhenRight) ? "sure" : r.chance(0.7) ? "unsure" : "guess";
    } else {
      const wrong = (q.options as QuestionOption[]).filter((o) => o.id !== q.correct);
      const rushed = r.chance(b.rushWrong);
      const calc = wrong.filter((o) => o.errorType === "calculation" || o.errorType === "misread");
      const pick = rushed && calc.length ? r.pick(calc) : r.pick(wrong);
      selected = pick.id;
      if (rushed) time = q.expected * r.range(0.15, 0.32);
      const roll = r.next();
      confidence = roll < b.sureWhenWrong ? "sure" : roll < b.sureWhenWrong + b.guessWhenWrong ? "guess" : "unsure";
    }
    clock += time;
    await saveAnswer(db, attempt.id, q.id, {
      selectedOptionId: selected,
      confidence,
      timeSpentSec: Math.round(time),
      answeredAtSec: Math.min(windowSec, clock),
      changes: r.chance(0.12) ? 1 : 0,
    });
  }
  await submitAttempt(db, attempt.id, new Date(at.getTime() + Math.min(windowSec, clock + 30) * 1000));
}

async function weakestSubject(db: DB, studentId: string) {
  const [snap] = await db
    .select({ report: analysisSnapshots.report })
    .from(analysisSnapshots)
    .where(eq(analysisSnapshots.studentId, studentId))
    .orderBy(desc(analysisSnapshots.createdAt))
    .limit(1);
  return snap?.report.subjects.filter((x) => x.score != null).sort((a, b) => a.score! - b.score!)[0]?.subjectId;
}

export async function seedTestsAndAnalyses(db: DB, seeded: SeededStudent[]) {
  const day = (iso: string) => new Date(`${iso}T18:00:00+05:30`);
  // Analyse once the simulated attempt has been submitted (≤ test duration later).
  const after = (d: Date) => new Date(d.getTime() + 3 * 3_600_000);
  let testsMade = 0;
  let snapshots = 0;
  for (const s of seeded) {
    // Analyses after each school exam (the timeline the progress charts draw).
    for (const d of ["2026-07-19", "2026-09-27"]) {
      if (await runAnalysis(db, s.studentId, "exam_added", day(d))) snapshots++;
    }
    // Diagnostic three weeks ago.
    const diag = await createPersonalisedTest(db, s.studentId, { kind: "diagnostic", questionCount: 25, seed: `${s.name}:diag`, createdAt: day("2026-11-02"), createdBy: s.userId });
    await simulateTest(db, s, diag.id, day("2026-11-03"), 3);
    testsMade++;
    if (await runAnalysis(db, s.studentId, "test_submitted", after(day("2026-11-03")))) snapshots++;
    if (await runAnalysis(db, s.studentId, "exam_added", day("2026-11-08"))) snapshots++;

    // Practice on weak areas last week (most archetypes keep working).
    if (s.profile !== "decliner" && s.profile !== "struggler") {
      const weakest = await weakestSubject(db, s.studentId);
      const prac = await createPersonalisedTest(db, s.studentId, { kind: "practice", questionCount: 12, subjectIds: weakest ? [weakest] : undefined, seed: `${s.name}:prac`, createdAt: day("2026-11-19"), createdBy: s.mentorId });
      await simulateTest(db, s, prac.id, day("2026-11-20"), s.profile === "riser" ? 3.6 : 3.2);
      testsMade++;
      if (await runAnalysis(db, s.studentId, "test_submitted", after(day("2026-11-20")))) snapshots++;
    }
    // An open practice test waiting in the app.
    await createPersonalisedTest(db, s.studentId, { kind: "practice", questionCount: 10, seed: `${s.name}:open`, createdAt: day("2026-11-24"), createdBy: s.mentorId });
    testsMade++;
  }
  const open = await db.select({ id: tests.id }).from(tests).where(eq(tests.status, "assigned"));
  return { testsMade, snapshots, open: open.length };
}
