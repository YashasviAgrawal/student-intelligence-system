import { describe, expect, it } from "vitest";
import { allocate, difficultyMix, generateTest, type BankItem } from "../test-generator";
import { CURRICULUM } from "./fixtures";

const bank: BankItem[] = CURRICULUM.flatMap((s) =>
  s.chapters.flatMap((c) =>
    (["easy", "medium", "hard"] as const).flatMap((d, i) =>
      [0, 1].map((k) => ({
        id: `${c.id}-${d}-${k}`,
        subjectId: s.id,
        chapterId: c.id,
        difficulty: d,
        skill: (["remember", "understand", "apply", "analyse"] as const)[(i + k) % 4],
        expectedTimeSec: 60,
        pyqYears: k ? [2023] : [],
      })),
    ),
  ),
);

const base = {
  kind: "diagnostic" as const,
  subjectIds: ["math", "sci"],
  questionCount: 12,
  curriculum: CURRICULUM,
  bank,
  mastery: {},
  subjectLevel: {},
  selfRatings: {},
  recentlySeen: [],
  seed: "s1",
};

describe("allocate", () => {
  it("sums to the total and respects floors and caps", () => {
    const out = allocate({ a: 1, b: 3 }, 10, 2, { a: 100, b: 100 });
    expect(out.a + out.b).toBe(10);
    expect(out.a).toBeGreaterThanOrEqual(2);
    const capped = allocate({ a: 1, b: 10 }, 10, 0, { a: 10, b: 3 });
    expect(capped.b).toBe(3);
    expect(capped.a).toBe(7);
  });
});

describe("difficultyMix", () => {
  it("leans easy for weak students and hard for strong ones", () => {
    expect(difficultyMix(45).easy).toBeGreaterThan(difficultyMix(90).easy);
    expect(difficultyMix(90).hard).toBeGreaterThan(difficultyMix(45).hard);
  });
});

describe("generateTest", () => {
  it("returns the requested number of unique questions", () => {
    const out = generateTest(base);
    expect(out.questionIds).toHaveLength(12);
    expect(new Set(out.questionIds).size).toBe(12);
    expect(out.durationMin).toBeGreaterThanOrEqual(5);
  });

  it("is deterministic for a seed and varies across seeds", () => {
    expect(generateTest(base).questionIds).toEqual(generateTest(base).questionIds);
    expect(generateTest({ ...base, seed: "other" }).questionIds).not.toEqual(generateTest(base).questionIds);
  });

  it("allocates more questions to a weak, self-rated-weak subject", () => {
    const out = generateTest({ ...base, subjectLevel: { math: 92, sci: 48 }, selfRatings: { sci: "weak" } });
    const sci = out.questionIds.filter((id) => id.startsWith("s")).length;
    const math = out.questionIds.filter((id) => id.startsWith("m")).length;
    expect(sci).toBeGreaterThan(math);
    expect(out.personalisation.lines.find((l) => l.subjectId === "sci" && !l.chapterId)!.why).toMatch(/weak band/);
  });

  it("favours low-mastery, high-weight chapters in practice tests", () => {
    const out = generateTest({
      ...base,
      kind: "practice",
      questionCount: 8,
      subjectLevel: { math: 80, sci: 60 },
      mastery: { s1: 30, s2: 90, s3: 90, m1: 90, m2: 85, m3: 95 },
    });
    const light = out.questionIds.filter((id) => id.startsWith("s1")).length;
    expect(light).toBeGreaterThanOrEqual(3);
  });

  it("avoids recently seen questions when alternatives exist", () => {
    const seen = bank.filter((q) => q.subjectId === "math").slice(0, 9).map((q) => q.id);
    const out = generateTest({ ...base, recentlySeen: seen, subjectIds: ["math"], questionCount: 6 });
    const overlap = out.questionIds.filter((id) => seen.includes(id)).length;
    expect(overlap).toBeLessThanOrEqual(1);
  });

  it("orders questions as a warm-up: easy before hard", () => {
    const out = generateTest(base);
    const rank = { easy: 0, medium: 1, hard: 2 } as const;
    const diffs = out.questionIds.map((id) => rank[id.split("-")[1] as keyof typeof rank]);
    for (let i = 1; i < diffs.length; i++) expect(diffs[i]).toBeGreaterThanOrEqual(diffs[i - 1]);
  });
});
