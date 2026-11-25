import { describe, expect, it } from "vitest";
import { analyze, bandFor, classifyAnswer, slope } from "../analyze";
import { answer, baseInput } from "./fixtures";

describe("bandFor", () => {
  it("uses configurable thresholds", () => {
    expect(bandFor(59.9, 60, 80)).toBe("weak");
    expect(bandFor(60, 60, 80)).toBe("average");
    expect(bandFor(80, 60, 80)).toBe("strong");
    expect(bandFor(70, 50, 70)).toBe("strong");
  });
});

describe("slope", () => {
  it("is the least-squares gradient", () => {
    expect(slope([{ x: 0, y: 0 }, { x: 1, y: 2 }, { x: 2, y: 4 }])).toBeCloseTo(2);
    expect(slope([{ x: 0, y: 5 }])).toBe(0);
  });
});

describe("classifyAnswer", () => {
  const base = { subjectId: "sci", chapterId: "s1" };
  it("wrong + sure → misconception", () => {
    expect(classifyAnswer(answer({ ...base, isCorrect: false, confidence: "sure" }))).toBe("misconception");
  });
  it("wrong + guess → knowledge gap", () => {
    expect(classifyAnswer(answer({ ...base, isCorrect: false, confidence: "guess" }))).toBe("knowledge_gap");
  });
  it("wrong and very fast → careless", () => {
    expect(classifyAnswer(answer({ ...base, isCorrect: false, confidence: "unsure", timeSpentSec: 10 }))).toBe("careless");
  });
  it("calculation distractor → careless even when sure", () => {
    expect(classifyAnswer(answer({ ...base, isCorrect: false, confidence: "sure", optionErrorType: "calculation" }))).toBe("careless");
  });
  it("skipped late in the test → time pressure", () => {
    expect(classifyAnswer(answer({ ...base, isCorrect: null, confidence: null, lateInTest: true }))).toBe("time_pressure");
  });
  it("correct but guessed → fragile; correct and sure → no error", () => {
    expect(classifyAnswer(answer({ ...base, isCorrect: true, confidence: "guess" }))).toBe("fragile");
    expect(classifyAnswer(answer({ ...base, isCorrect: true, confidence: "sure" }))).toBeNull();
  });
});

describe("analyze", () => {
  it("classifies subjects from exam evidence and flags focus subjects", () => {
    const r = analyze(baseInput());
    const math = r.subjects.find((s) => s.code === "MATH")!;
    const sci = r.subjects.find((s) => s.code === "SCI")!;
    expect(math.band).toBe("strong");
    expect(sci.band).toBe("weak");
    expect(sci.isFocus).toBe(true);
    expect(math.isFocus).toBe(false);
    expect(math.trendPerExam).toBeGreaterThan(0);
  });

  it("explains a weak subject with evidence-backed causes", () => {
    const misconceptions = Array.from({ length: 4 }, () =>
      answer({ subjectId: "sci", chapterId: "s1", isCorrect: false, confidence: "sure", misconception: "Used cm instead of metres" }),
    );
    const gaps = Array.from({ length: 3 }, () => answer({ subjectId: "sci", chapterId: "s2", isCorrect: false, confidence: "guess" }));
    const r = analyze(baseInput({ answers: [...misconceptions, ...gaps, answer({ subjectId: "sci", chapterId: "s3" })] }));
    const sci = r.subjects.find((s) => s.code === "SCI")!;
    const kinds = sci.reasons.map((x) => x.kind);
    expect(kinds).toContain("misconception");
    expect(kinds).toContain("knowledge_gap");
    const mis = sci.reasons.find((x) => x.kind === "misconception")!;
    expect(mis.evidence).toMatch(/4 of 7 mistakes/);
    expect(mis.evidence).toMatch(/Light/);
    expect(mis.evidence).toMatch(/cm instead of metres/);
    // Chapter keeps the misconception text for the Insights screen
    expect(r.chapters.find((c) => c.chapterId === "s1")!.misconceptions).toContain("Used cm instead of metres");
  });

  it("gives strong subjects positive reasons", () => {
    const answers = Array.from({ length: 5 }, (_, i) =>
      answer({ subjectId: "math", chapterId: "m2", isCorrect: true, confidence: "sure", skill: i % 2 ? "apply" : "analyse", timeSpentSec: 40 }),
    );
    const r = analyze(baseInput({ answers }));
    const kinds = r.subjects.find((s) => s.code === "MATH")!.reasons.map((x) => x.kind);
    expect(kinds).toContain("high_accuracy");
    expect(kinds).toContain("higher_order");
    expect(kinds).toContain("consistent");
  });

  it("ranks marks at risk by weightage × (1 − mastery)", () => {
    const r = analyze(baseInput());
    const first = r.marksAtRisk[0];
    for (const c of r.marksAtRisk) expect(first.marksAtRisk).toBeGreaterThanOrEqual(c.marksAtRisk);
    expect(first.subjectCode).toBe("SCI");
    expect(first.marksAtRisk).toBeCloseTo(first.weightage * (1 - first.mastery / 100), 0);
  });

  it("puts high-weight, low-mastery chapters in fix_first", () => {
    const r = analyze(baseInput());
    const light = r.chapters.find((c) => c.chapterId === "s1")!;
    expect(light.quadrant).toBe("fix_first");
    expect(r.priority.fix_first.map((c) => c.chapterId)).toContain("s1");
  });

  it("smooths chapter mastery toward the subject score with few answers", () => {
    const r = analyze(baseInput({ answers: [answer({ subjectId: "math", chapterId: "m1", isCorrect: false, confidence: "unsure" })] }));
    const m1 = r.chapters.find((c) => c.chapterId === "m1")!;
    expect(m1.mastery).toBeGreaterThan(40); // one miss doesn't zero a strong student's chapter
    expect(m1.estimated).toBe(false);
  });

  it("verdict: on track when prediction meets target, off track when far below", () => {
    const easy = analyze(baseInput({ target: 70 }));
    expect(easy.overall.status).toBe("on_track");
    const hard = analyze(baseInput({ target: 98 }));
    expect(hard.overall.status).toBe("off_track");
    expect(hard.overall.effortEnough).toBe(false);
    expect(hard.overall.requiredPerWeek).toBeGreaterThan(0);
  });

  it("habit signals show up as reasons on focus subjects and in SWOT threats", () => {
    const r = analyze(
      baseInput({
        habits: {
          weekdayHours: 1,
          weekendHours: 2,
          sleepHours: 6,
          revision: "rarely",
          writtenPractice: "rarely",
          focusSpan: "lt20",
          phoneDistraction: 5,
          examAnxiety: 2,
          resources: ["youtube"],
          tuition: false,
          tuitionSubjects: [],
        },
      }),
    );
    const sci = r.subjects.find((s) => s.code === "SCI")!;
    expect(sci.reasons.map((x) => x.kind)).toEqual(expect.arrayContaining(["low_hours", "no_revision", "distraction"]));
    expect(r.swot.threats.map((t) => t.title).join(" ")).toMatch(/Distraction/);
    expect(r.swot.opportunities.map((t) => t.title).join(" ")).toMatch(/past papers/);
  });

  it("produces a capability index from six dimensions within 0–100", () => {
    const r = analyze(baseInput({ answers: [answer({ subjectId: "math", chapterId: "m1" })] }));
    expect(r.capability.dimensions).toHaveLength(6);
    for (const d of r.capability.dimensions) {
      expect(d.score).toBeGreaterThanOrEqual(0);
      expect(d.score).toBeLessThanOrEqual(100);
    }
    expect(r.capability.index).toBeGreaterThan(0);
  });

  it("is JSON-serialisable", () => {
    const r = analyze(baseInput());
    expect(JSON.parse(JSON.stringify(r))).toEqual(r);
  });
});
