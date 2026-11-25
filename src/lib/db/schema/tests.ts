import { index, integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { createdAt, id, updatedAt } from "./_helpers";
import { users } from "./users";
import { chapters, subjects, topics, DIFFICULTIES } from "./curriculum";
import { students } from "./students";

/* M05: Question Bank & Personalised Test Generator */

export const SKILLS = ["remember", "understand", "apply", "analyse"] as const;
export const QUESTION_KINDS = ["mcq", "assertion_reason", "case_based"] as const;
export const ERROR_TYPES = ["concept", "calculation", "misread"] as const;

export type QuestionOption = {
  id: string;
  text: string;
  /** What choosing this distractor reveals, e.g. "Used tan 30° instead of tan 60°". */
  misconception?: string | null;
  errorType?: (typeof ERROR_TYPES)[number] | null;
};

export const questions = sqliteTable(
  "questions",
  {
    id: id("qst"),
    subjectId: text("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    chapterId: text("chapter_id")
      .notNull()
      .references(() => chapters.id, { onDelete: "cascade" }),
    topicId: text("topic_id").references(() => topics.id, { onDelete: "set null" }),
    kind: text("kind", { enum: QUESTION_KINDS }).notNull().default("mcq"),
    stem: text("stem").notNull(),
    options: text("options", { mode: "json" }).$type<QuestionOption[]>().notNull(),
    correctOptionId: text("correct_option_id").notNull(),
    explanation: text("explanation").notNull().default(""),
    difficulty: text("difficulty", { enum: DIFFICULTIES }).notNull().default("medium"),
    skill: text("skill", { enum: SKILLS }).notNull().default("understand"),
    marks: real("marks").notNull().default(1),
    expectedTimeSec: integer("expected_time_sec").notNull().default(60),
    pyqYears: text("pyq_years", { mode: "json" }).$type<number[]>().notNull().default([]),
    status: text("status", { enum: ["active", "draft"] }).notNull().default("active"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("questions_chapter_idx").on(t.chapterId), index("questions_subject_idx").on(t.subjectId)],
);

export const TEST_KINDS = ["diagnostic", "practice", "chapter", "mock"] as const;

export type Personalisation = {
  summary: string;
  lines: { subjectId: string; chapterId?: string; label: string; count: number; why: string }[];
};

export const tests = sqliteTable(
  "tests",
  {
    id: id("tst"),
    studentId: text("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    kind: text("kind", { enum: TEST_KINDS }).notNull(),
    subjectIds: text("subject_ids", { mode: "json" }).$type<string[]>().notNull(),
    durationMin: integer("duration_min").notNull(),
    status: text("status", { enum: ["assigned", "in_progress", "submitted"] }).notNull().default("assigned"),
    personalisation: text("personalisation", { mode: "json" }).$type<Personalisation>().notNull(),
    createdBy: text("created_by").references(() => users.id, { onDelete: "set null" }),
    dueAt: integer("due_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (t) => [index("tests_student_idx").on(t.studentId, t.status)],
);

export const testQuestions = sqliteTable(
  "test_questions",
  {
    id: id("tq"),
    testId: text("test_id")
      .notNull()
      .references(() => tests.id, { onDelete: "cascade" }),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    order: integer("order").notNull(),
  },
  (t) => [uniqueIndex("test_question_uq").on(t.testId, t.questionId)],
);

/* M06: Test Experience: attempts capture behaviour, not just answers. */

export const CONFIDENCE = ["sure", "unsure", "guess"] as const;

export const attempts = sqliteTable(
  "attempts",
  {
    id: id("att"),
    testId: text("test_id")
      .notNull()
      .unique()
      .references(() => tests.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
    deadlineAt: integer("deadline_at", { mode: "timestamp_ms" }).notNull(),
    submittedAt: integer("submitted_at", { mode: "timestamp_ms" }),
    score: real("score"),
    maxScore: real("max_score"),
  },
  (t) => [index("attempts_student_idx").on(t.studentId, t.submittedAt)],
);

export const attemptAnswers = sqliteTable(
  "attempt_answers",
  {
    id: id("aa"),
    attemptId: text("attempt_id")
      .notNull()
      .references(() => attempts.id, { onDelete: "cascade" }),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    selectedOptionId: text("selected_option_id"),
    isCorrect: integer("is_correct", { mode: "boolean" }),
    confidence: text("confidence", { enum: CONFIDENCE }),
    timeSpentSec: real("time_spent_sec").notNull().default(0),
    /** Seconds from attempt start when the answer was last changed. */
    answeredAtSec: real("answered_at_sec"),
    changes: integer("changes").notNull().default(0),
    flagged: integer("flagged", { mode: "boolean" }).notNull().default(false),
  },
  (t) => [uniqueIndex("attempt_answer_uq").on(t.attemptId, t.questionId)],
);

export type Question = typeof questions.$inferSelect;
export type Test = typeof tests.$inferSelect;
export type Attempt = typeof attempts.$inferSelect;
export type AttemptAnswer = typeof attemptAnswers.$inferSelect;
