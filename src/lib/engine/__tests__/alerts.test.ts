import { describe, expect, it } from "vitest";
import { alertsFor, attentionScore, type StudentFacts } from "../alerts";

const base: StudentFacts = {
  onboarded: true,
  status: "on_track",
  predicted: 88,
  target: 85,
  current: 84,
  previousCurrent: 83,
  daysSinceLastTest: 3,
  lastWeekCompletion: 0.8,
  examAnxiety: 2,
};

describe("alertsFor", () => {
  it("is quiet for an on-track, active student", () => {
    expect(alertsFor(base)).toEqual([]);
  });
  it("flags off-track students first, with the size of the gap", () => {
    const a = alertsFor({ ...base, status: "off_track", predicted: 70, target: 85 });
    expect(a[0].kind).toBe("off_track");
    expect(a[0].severity).toBe("high");
    expect(a[0].detail).toMatch(/15 points short/);
  });
  it("detects score drops, inactivity and skipped plans", () => {
    const kinds = alertsFor({ ...base, current: 70, previousCurrent: 78, daysSinceLastTest: 20, lastWeekCompletion: 0.2 }).map((x) => x.kind);
    expect(kinds).toEqual(expect.arrayContaining(["score_drop", "no_recent_test", "low_plan_completion"]));
  });
  it("only raises anxiety when the student is not on track", () => {
    expect(alertsFor({ ...base, examAnxiety: 5 }).map((x) => x.kind)).not.toContain("anxiety");
    expect(alertsFor({ ...base, status: "at_risk", examAnxiety: 5 }).map((x) => x.kind)).toContain("anxiety");
  });
  it("handles students who haven't onboarded or been analysed", () => {
    expect(alertsFor({ ...base, onboarded: false })[0].kind).toBe("not_onboarded");
    expect(alertsFor({ ...base, status: null })[0].kind).toBe("no_diagnostic");
  });
  it("scores attention so high-severity students sort first", () => {
    const worse = attentionScore(alertsFor({ ...base, status: "off_track", predicted: 60 }));
    const better = attentionScore(alertsFor({ ...base, status: "at_risk", predicted: 80 }));
    expect(worse).toBeGreaterThan(better);
  });
});
