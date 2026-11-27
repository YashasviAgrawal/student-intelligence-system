import { index, integer, jsonb, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { createdAt, id, ts } from "./_helpers";
import { users } from "./users";
import { students } from "./students";
import { chapters, subjects } from "./curriculum";
import type { PlanTarget, Recommendation } from "@/lib/engine/plan-generator";

/* M08: Weekly Targets & Improvement Plan */

export const weeklyPlans = pgTable(
  "weekly_plans",
  {
    id: id("pln"),
    studentId: text("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    /** Monday of the plan week (yyyy-mm-dd). */
    weekStart: text("week_start").notNull(),
    focus: text("focus").notNull(),
    budgetMinutes: integer("budget_minutes").notNull(),
    targets: jsonb("targets").$type<PlanTarget[]>().notNull(),
    recommendations: jsonb("recommendations")
      .$type<{ habits: Recommendation[]; resources: Recommendation[]; strategy: Recommendation[] }>()
      .notNull(),
    mentorNote: text("mentor_note"),
    mentorReviewedAt: ts("mentor_reviewed_at"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("plan_student_week_uq").on(t.studentId, t.weekStart)],
);

export const PLAN_TASK_KINDS = ["learn", "practice", "revise", "test", "habit"] as const;

export const planTasks = pgTable(
  "plan_tasks",
  {
    id: id("ptk"),
    planId: text("plan_id")
      .notNull()
      .references(() => weeklyPlans.id, { onDelete: "cascade" }),
    subjectId: text("subject_id").references(() => subjects.id, { onDelete: "set null" }),
    chapterId: text("chapter_id").references(() => chapters.id, { onDelete: "set null" }),
    kind: text("kind", { enum: PLAN_TASK_KINDS }).notNull(),
    title: text("title").notNull(),
    detail: text("detail").notNull().default(""),
    minutes: integer("minutes").notNull().default(30),
    day: integer("day").notNull(),
    priority: integer("priority").notNull().default(2),
    reason: text("reason").notNull().default(""),
    addedBy: text("added_by").references(() => users.id, { onDelete: "set null" }),
    doneAt: ts("done_at"),
    createdAt: createdAt(),
  },
  (t) => [index("plan_tasks_plan_idx").on(t.planId, t.day)],
);

export type WeeklyPlan = typeof weeklyPlans.$inferSelect;
export type PlanTask = typeof planTasks.$inferSelect;
