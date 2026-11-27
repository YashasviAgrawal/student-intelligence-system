import { doublePrecision, index, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_helpers";
import { users } from "./users";
import { subjects } from "./curriculum";
import { students } from "./students";

/* M04: Academic Records (exam history) */

export const EXAM_TYPES = ["class9_final", "unit_test", "half_yearly", "pre_board", "mock", "other"] as const;
export type ExamType = (typeof EXAM_TYPES)[number];

export const exams = pgTable(
  "exams",
  {
    id: id("exm"),
    studentId: text("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: text("type", { enum: EXAM_TYPES }).notNull(),
    /** ISO date (yyyy-mm-dd) the exam was held. */
    heldOn: text("held_on").notNull(),
    enteredBy: text("entered_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("exams_student_idx").on(t.studentId, t.heldOn)],
);

export const examResults = pgTable(
  "exam_results",
  {
    id: id("exr"),
    examId: text("exam_id")
      .notNull()
      .references(() => exams.id, { onDelete: "cascade" }),
    subjectId: text("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    marksObtained: doublePrecision("marks_obtained").notNull(),
    maxMarks: doublePrecision("max_marks").notNull(),
  },
  (t) => [uniqueIndex("exam_result_uq").on(t.examId, t.subjectId)],
);

export type Exam = typeof exams.$inferSelect;
export type ExamResult = typeof examResults.$inferSelect;
