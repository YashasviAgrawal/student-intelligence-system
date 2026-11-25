import type { VerdictStatus } from "./types";

/* Mentor alert rules (M10). Pure: summary facts in, prioritised alerts out. */

export type AlertSeverity = "high" | "medium" | "low";
export type AlertKind = "off_track" | "score_drop" | "at_risk" | "no_recent_test" | "low_plan_completion" | "anxiety" | "not_onboarded" | "no_diagnostic";

export type StudentFacts = {
  onboarded: boolean;
  status: VerdictStatus | null;
  predicted: number | null;
  target: number | null;
  current: number | null;
  previousCurrent: number | null;
  daysSinceLastTest: number | null;
  lastWeekCompletion: number | null; // 0–1
  examAnxiety: number | null;
};

export type Alert = { kind: AlertKind; severity: AlertSeverity; title: string; detail: string };

const RANK: Record<AlertSeverity, number> = { high: 0, medium: 1, low: 2 };

export function alertsFor(f: StudentFacts): Alert[] {
  const out: Alert[] = [];
  if (!f.onboarded) {
    out.push({ kind: "not_onboarded", severity: "low", title: "Hasn't set up their profile", detail: "Onboarding (targets and habits) isn't complete yet." });
    return out;
  }
  if (f.status == null) {
    out.push({ kind: "no_diagnostic", severity: "medium", title: "No analysis yet", detail: "Assign the diagnostic test to get started." });
    return out;
  }
  const short = f.target != null && f.predicted != null ? Math.round((f.target - f.predicted) * 10) / 10 : 0;
  if (f.status === "off_track") out.push({ kind: "off_track", severity: "high", title: "Off track", detail: `Predicted ${Math.round(f.predicted ?? 0)}% vs target ${f.target}%: ${short} points short.` });
  else if (f.status === "at_risk") out.push({ kind: "at_risk", severity: "medium", title: "At risk", detail: `${short} points short of ${f.target}% at the current pace.` });
  if (f.current != null && f.previousCurrent != null && f.previousCurrent - f.current >= 5)
    out.push({ kind: "score_drop", severity: "high", title: "Score dropped", detail: `Down ${Math.round(f.previousCurrent - f.current)} points since the previous analysis.` });
  if (f.daysSinceLastTest == null || f.daysSinceLastTest >= 14)
    out.push({ kind: "no_recent_test", severity: "medium", title: "No recent test", detail: f.daysSinceLastTest == null ? "Hasn't taken a test yet." : `Last test ${f.daysSinceLastTest} days ago.` });
  if (f.lastWeekCompletion != null && f.lastWeekCompletion < 0.4)
    out.push({ kind: "low_plan_completion", severity: "medium", title: "Skipping the plan", detail: `Finished ${Math.round(f.lastWeekCompletion * 100)}% of last week's tasks.` });
  if (f.examAnxiety != null && f.examAnxiety >= 4 && f.status !== "on_track")
    out.push({ kind: "anxiety", severity: "low", title: "High exam anxiety", detail: `Rated exam nerves ${f.examAnxiety}/5. Worth a conversation.` });
  return out.sort((a, b) => RANK[a.severity] - RANK[b.severity]);
}

/** Single attention score for sorting a roster (higher = needs you more). */
export function attentionScore(alerts: Alert[]) {
  return alerts.reduce((s, a) => s + (a.severity === "high" ? 10 : a.severity === "medium" ? 4 : 1), 0);
}
