import "server-only";
import { and, asc, desc, eq, inArray, like, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { attemptAnswers, attempts, chapters, questions, students, subjects, testQuestions, tests, users } from "@/lib/db/schema";

export async function listTestsForStudent(studentId: string) {
  return db
    .select({
      id: tests.id,
      title: tests.title,
      kind: tests.kind,
      status: tests.status,
      durationMin: tests.durationMin,
      subjectIds: tests.subjectIds,
      createdAt: tests.createdAt,
      dueAt: tests.dueAt,
      questionCount: sql<number>`(select count(*) from ${testQuestions} where ${testQuestions.testId} = ${tests.id})`,
      score: attempts.score,
      maxScore: attempts.maxScore,
      submittedAt: attempts.submittedAt,
      startedAt: attempts.startedAt,
      deadlineAt: attempts.deadlineAt,
    })
    .from(tests)
    .leftJoin(attempts, eq(attempts.testId, tests.id))
    .where(eq(tests.studentId, studentId))
    .orderBy(desc(tests.createdAt));
}

export type StudentTestRow = Awaited<ReturnType<typeof listTestsForStudent>>[number];

/** Test + ordered questions (+ attempt and answers if started). Correct answers only when `reveal`. */
export async function getTestBundle(testId: string, studentId: string, reveal = false) {
  const [test] = await db.select().from(tests).where(and(eq(tests.id, testId), eq(tests.studentId, studentId))).limit(1);
  if (!test) return null;
  const qs = await db
    .select({
      id: questions.id,
      order: testQuestions.order,
      stem: questions.stem,
      kind: questions.kind,
      options: questions.options,
      correctOptionId: questions.correctOptionId,
      explanation: questions.explanation,
      difficulty: questions.difficulty,
      skill: questions.skill,
      marks: questions.marks,
      expectedTimeSec: questions.expectedTimeSec,
      pyqYears: questions.pyqYears,
      subjectId: questions.subjectId,
      chapterId: questions.chapterId,
      chapterName: chapters.name,
      subjectCode: subjects.code,
      subjectShort: subjects.shortName,
      colorSlot: subjects.colorSlot,
    })
    .from(testQuestions)
    .innerJoin(questions, eq(questions.id, testQuestions.questionId))
    .innerJoin(chapters, eq(chapters.id, questions.chapterId))
    .innerJoin(subjects, eq(subjects.id, questions.subjectId))
    .where(eq(testQuestions.testId, testId))
    .orderBy(asc(testQuestions.order));
  const [attempt] = await db.select().from(attempts).where(eq(attempts.testId, testId)).limit(1);
  const answers = attempt ? await db.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, attempt.id)) : [];
  return {
    test,
    attempt: attempt ?? null,
    answers,
    questions: qs.map((q) =>
      reveal
        ? q
        : {
            ...q,
            correctOptionId: "",
            explanation: "",
            options: q.options.map((o) => ({ id: o.id, text: o.text, misconception: null, errorType: null })),
          },
    ),
  };
}

export type TestBundle = NonNullable<Awaited<ReturnType<typeof getTestBundle>>>;

export async function listAllTests(limit = 60) {
  return db
    .select({
      id: tests.id,
      title: tests.title,
      kind: tests.kind,
      status: tests.status,
      createdAt: tests.createdAt,
      durationMin: tests.durationMin,
      studentId: students.id,
      studentName: users.name,
      score: attempts.score,
      maxScore: attempts.maxScore,
      submittedAt: attempts.submittedAt,
      questionCount: sql<number>`(select count(*) from ${testQuestions} where ${testQuestions.testId} = ${tests.id})`,
    })
    .from(tests)
    .innerJoin(students, eq(students.id, tests.studentId))
    .innerJoin(users, eq(users.id, students.userId))
    .leftJoin(attempts, eq(attempts.testId, tests.id))
    .orderBy(desc(tests.createdAt))
    .limit(limit);
}

export type QuestionFilters = { subject?: string; chapter?: string; difficulty?: string; skill?: string; q?: string };

export async function listQuestions(f: QuestionFilters) {
  const conds = [];
  if (f.subject) conds.push(eq(subjects.code, f.subject.toUpperCase()));
  if (f.chapter) conds.push(eq(questions.chapterId, f.chapter));
  if (f.difficulty === "easy" || f.difficulty === "medium" || f.difficulty === "hard") conds.push(eq(questions.difficulty, f.difficulty));
  if (f.skill === "remember" || f.skill === "understand" || f.skill === "apply" || f.skill === "analyse") conds.push(eq(questions.skill, f.skill));
  if (f.q) conds.push(like(questions.stem, `%${f.q}%`));
  const rows = await db
    .select({
      q: questions,
      chapterName: chapters.name,
      subjectCode: subjects.code,
      subjectShort: subjects.shortName,
      colorSlot: subjects.colorSlot,
    })
    .from(questions)
    .innerJoin(chapters, eq(chapters.id, questions.chapterId))
    .innerJoin(subjects, eq(subjects.id, questions.subjectId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(asc(subjects.order), asc(chapters.order));

  const ids = rows.map((r) => r.q.id);
  const stats = ids.length
    ? await db
        .select({
          questionId: attemptAnswers.questionId,
          attempts: sql<number>`count(*)`,
          correct: sql<number>`sum(case when ${attemptAnswers.isCorrect} = 1 then 1 else 0 end)`,
        })
        .from(attemptAnswers)
        .where(inArray(attemptAnswers.questionId, ids))
        .groupBy(attemptAnswers.questionId)
    : [];
  const statMap = new Map(stats.map((s) => [s.questionId, { attempts: Number(s.attempts), correct: Number(s.correct) }]));
  return rows.map((r) => ({ ...r, stats: statMap.get(r.q.id) ?? { attempts: 0, correct: 0 } }));
}

export type QuestionRow = Awaited<ReturnType<typeof listQuestions>>[number];
