import { describe, expect, it } from "vitest";
import { analyze } from "../analyze";
import { generatePlan, weeklyBudgetMinutes } from "../plan-generator";
import { answer, baseInput } from "./fixtures";

const habits = {
  weekdayHours: 1.5,
  weekendHours: 3,
  sleepHours: 6,
  revision: "rarely" as const,
  writtenPractice: "rarely" as const,
  focusSpan: "lt20" as const,
  phoneDistraction: 5,
  examAnxiety: 2,
  resources: ["youtube"],
  tuition: false,
  tuitionSubjects: [],
};

function report() {
  const answers = [
    ...Array.from({ length: 3 }, () => answer({ subjectId: "sci", chapterId: "s1", isCorrect: false, confidence: "sure", misconception: "Used cm instead of metres" })),
    ...Array.from({ length: 3 }, () => answer({ subjectId: "sci", chapterId: "s2", isCorrect: false, confidence: "unsure", optionErrorType: "calculation" })),
  ];
  return analyze(baseInput({ answers, habits }));
}

describe("weeklyBudgetMinutes", () => {
  it("uses ~70% of self-study time within sane bounds", () => {
    expect(weeklyBudgetMinutes(null)).toBe(510);
    expect(weeklyBudgetMinutes({ ...habits, weekdayHours: 0, weekendHours: 0 })).toBe(240);
    expect(weeklyBudgetMinutes({ ...habits, weekdayHours: 6, weekendHours: 10 })).toBe(900);
  });
});

describe("generatePlan", () => {
  const plan = generatePlan(report(), habits, "w1");

  it("targets the fix-first chapters with realistic lifts", () => {
    expect(plan.targets.length).toBeGreaterThanOrEqual(2);
    expect(plan.targets.length).toBeLessThanOrEqual(4);
    const light = plan.targets.find((t) => t.chapterId === "s1")!;
    expect(light.to).toBeGreaterThan(light.from);
    expect(light.to).toBeLessThanOrEqual(88);
  });

  it("shapes tasks by error type and gives every task a reason", () => {
    expect(plan.tasks.some((t) => t.chapterId === "s1" && t.title.startsWith("Re-learn"))).toBe(true);
    expect(plan.tasks.some((t) => t.chapterId === "s2" && /accuracy drill/.test(t.title))).toBe(true);
    for (const t of plan.tasks) expect(t.reason.length).toBeGreaterThan(5);
  });

  it("adds habit tasks for flagged habits and a weekly check-in test", () => {
    const titles = plan.tasks.map((t) => t.title);
    expect(titles).toContain("Sunday revision hour");
    expect(titles).toContain("Two phone-free study sessions");
    expect(titles).toContain("Weekly check-in test");
  });

  it("fits within the weekly budget and spreads across days", () => {
    const total = plan.tasks.reduce((s, t) => s + t.minutes, 0);
    expect(total).toBeLessThanOrEqual(plan.budgetMinutes + 30);
    expect(new Set(plan.tasks.map((t) => t.day)).size).toBeGreaterThanOrEqual(4);
    for (const t of plan.tasks) expect(t.day).toBeGreaterThanOrEqual(0);
  });

  it("returns all three recommendation groups from the notes", () => {
    expect(plan.recommendations.habits.length).toBeGreaterThan(0);
    expect(plan.recommendations.resources.length).toBeGreaterThan(0);
    expect(plan.recommendations.strategy.length).toBeGreaterThan(0);
    expect(plan.recommendations.habits.map((r) => r.title).join(" ")).toMatch(/Phone/);
  });
});
