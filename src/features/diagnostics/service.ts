import "server-only";

export type AnalysisTrigger = "test_submitted" | "exam_added" | "profile_updated" | "manual" | "seed";

/** Re-runs the analysis engine for a student and stores a snapshot. Implemented in M07. */
export async function refreshAnalysis(studentId: string, trigger: AnalysisTrigger): Promise<void> {
  void studentId;
  void trigger;
}
