import { doublePrecision, index, jsonb, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { createdAt, id, ts, updatedAt } from "./_helpers";
import { users } from "./users";
import { subjects } from "./curriculum";
import type { StudyHabits } from "@/features/students/habits";

/* M03: Student Profile, Onboarding & Targets */

export const RATINGS = ["weak", "average", "strong"] as const;
export type Rating = (typeof RATINGS)[number];

export const students = pgTable(
  "students",
  {
    id: id("stu"),
    userId: text("user_id")
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    mentorId: text("mentor_id").references(() => users.id, { onDelete: "set null" }),
    school: text("school"),
    section: text("section"),
    rollNo: text("roll_no"),
    city: text("city"),
    dateOfBirth: text("date_of_birth"),
    guardianName: text("guardian_name"),
    guardianPhone: text("guardian_phone"),
    /** Overall board target (percentage). */
    targetPercentage: doublePrecision("target_percentage"),
    aspiration: text("aspiration"),
    motivation: text("motivation"),
    onboardedAt: ts("onboarded_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("students_mentor_idx").on(t.mentorId)],
);

export const studentSubjects = pgTable(
  "student_subjects",
  {
    id: id("ssu"),
    studentId: text("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    subjectId: text("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    selfRating: text("self_rating", { enum: RATINGS }),
    targetPercentage: doublePrecision("target_percentage"),
  },
  (t) => [uniqueIndex("student_subject_uq").on(t.studentId, t.subjectId)],
);

export const studyProfiles = pgTable("study_profiles", {
  studentId: text("student_id")
    .primaryKey()
    .references(() => students.id, { onDelete: "cascade" }),
  answers: jsonb("answers").$type<StudyHabits>().notNull(),
  updatedAt: updatedAt(),
});

export type Student = typeof students.$inferSelect;
export type StudentSubject = typeof studentSubjects.$inferSelect;
