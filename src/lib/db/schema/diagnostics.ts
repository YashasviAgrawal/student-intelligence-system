import { doublePrecision, index, jsonb, pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_helpers";
import { students } from "./students";
import type { AnalysisReport, VerdictStatus } from "@/lib/engine/types";

/* M07: Diagnostic & Analysis Engine: one snapshot per (re)analysis. */

export const analysisSnapshots = pgTable(
  "analysis_snapshots",
  {
    id: id("ans"),
    studentId: text("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    trigger: text("trigger", { enum: ["test_submitted", "exam_added", "profile_updated", "manual", "seed"] }).notNull(),
    overall: doublePrecision("overall").notNull(),
    predicted: doublePrecision("predicted").notNull(),
    status: text("status").$type<VerdictStatus>().notNull(),
    report: jsonb("report").$type<AnalysisReport>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("snapshots_student_idx").on(t.studentId, t.createdAt)],
);

export type AnalysisSnapshot = typeof analysisSnapshots.$inferSelect;
