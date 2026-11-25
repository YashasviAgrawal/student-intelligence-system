import "server-only";
import { db } from "@/lib/db";
import { runAnalysis } from "./build-input";

export type AnalysisTrigger = "test_submitted" | "exam_added" | "profile_updated" | "manual" | "seed";

/** Re-run the analysis engine for a student and store a snapshot (history for M09). */
export async function refreshAnalysis(studentId: string, trigger: AnalysisTrigger) {
  return runAnalysis(db, studentId, trigger);
}
