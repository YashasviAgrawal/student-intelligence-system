import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { createdAt, id } from "./_helpers";
import { users } from "./users";
import { students } from "./students";

/* M10: Mentor Workspace, Alerts & Interventions */

export const NOTE_KINDS = ["session", "observation", "parent_call", "nudge"] as const;

export const mentorNotes = sqliteTable(
  "mentor_notes",
  {
    id: id("mn"),
    mentorId: text("mentor_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: NOTE_KINDS }).notNull(),
    body: text("body").notNull(),
    followUpOn: text("follow_up_on"),
    followUpDone: integer("follow_up_done", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("notes_student_idx").on(t.studentId, t.createdAt)],
);

export const NOTIFICATION_KINDS = ["nudge", "test_assigned", "plan_ready", "plan_updated", "exam_added", "alert"] as const;

export const notifications = sqliteTable(
  "notifications",
  {
    id: id("ntf"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: NOTIFICATION_KINDS }).notNull(),
    title: text("title").notNull(),
    body: text("body"),
    href: text("href"),
    readAt: integer("read_at", { mode: "timestamp_ms" }),
    createdAt: createdAt(),
  },
  (t) => [index("notifications_user_idx").on(t.userId, t.createdAt)],
);

export type MentorNote = typeof mentorNotes.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
