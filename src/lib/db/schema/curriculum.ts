import { doublePrecision, index, integer, jsonb, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_helpers";

/* M02: Curriculum & Board Blueprint */

export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const subjects = pgTable("subjects", {
  id: id("sub"),
  code: text("code").notNull().unique(), // MATH, SCI, SST, ENG, HIN
  name: text("name").notNull(),
  shortName: text("short_name").notNull(),
  colorSlot: integer("color_slot").notNull(), // 1..5, maps to --subject-N
  theoryMarks: integer("theory_marks").notNull().default(80),
  internalMarks: integer("internal_marks").notNull().default(20),
  order: integer("order").notNull().default(0),
  createdAt: createdAt(),
});

export const chapters = pgTable(
  "chapters",
  {
    id: id("chp"),
    subjectId: text("subject_id")
      .notNull()
      .references(() => subjects.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    unit: text("unit").notNull(),
    order: integer("order").notNull().default(0),
    /** Marks this chapter carries in the board theory paper. */
    boardWeightage: doublePrecision("board_weightage").notNull().default(0),
    difficulty: text("difficulty", { enum: DIFFICULTIES }).notNull().default("medium"),
    expectedHours: doublePrecision("expected_hours").notNull().default(8),
    updatedAt: updatedAt(),
  },
  (t) => [index("chapters_subject_idx").on(t.subjectId)],
);

export const topics = pgTable(
  "topics",
  {
    id: id("top"),
    chapterId: text("chapter_id")
      .notNull()
      .references(() => chapters.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    order: integer("order").notNull().default(0),
    importance: text("importance", { enum: ["core", "important", "supplementary"] })
      .notNull()
      .default("important"),
    /** Share of the last 10 board papers in which this topic appeared (0–1). */
    pyqFrequency: doublePrecision("pyq_frequency").notNull().default(0.5),
  },
  (t) => [index("topics_chapter_idx").on(t.chapterId)],
);

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: updatedAt(),
});

export type Subject = typeof subjects.$inferSelect;
export type Chapter = typeof chapters.$inferSelect;
export type Topic = typeof topics.$inferSelect;
