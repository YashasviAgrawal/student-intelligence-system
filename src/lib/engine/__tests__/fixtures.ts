import type { EngineAnswer, EngineCurriculum, EngineInput } from "../types";

export const CURRICULUM: EngineCurriculum = [
  {
    id: "math",
    code: "MATH",
    name: "Mathematics",
    shortName: "Maths",
    colorSlot: 1,
    chapters: [
      { id: "m1", name: "Real Numbers", unit: "Number Systems", boardWeightage: 6, difficulty: "easy", expectedHours: 6 },
      { id: "m2", name: "Triangles", unit: "Geometry", boardWeightage: 9, difficulty: "hard", expectedHours: 10 },
      { id: "m3", name: "Probability", unit: "Stats", boardWeightage: 5, difficulty: "easy", expectedHours: 4 },
    ],
  },
  {
    id: "sci",
    code: "SCI",
    name: "Science",
    shortName: "Science",
    colorSlot: 2,
    chapters: [
      { id: "s1", name: "Light", unit: "Natural Phenomena", boardWeightage: 7, difficulty: "hard", expectedHours: 10 },
      { id: "s2", name: "Acids", unit: "Chemical Substances", boardWeightage: 7, difficulty: "medium", expectedHours: 7 },
      { id: "s3", name: "Our Environment", unit: "Natural Resources", boardWeightage: 5, difficulty: "easy", expectedHours: 3 },
    ],
  },
];

let n = 0;
export function answer(p: Partial<EngineAnswer> & Pick<EngineAnswer, "subjectId" | "chapterId">): EngineAnswer {
  n++;
  return {
    questionId: `q${n}`,
    attemptId: "a1",
    attemptAt: "2026-11-20T10:00:00.000Z",
    difficulty: "medium",
    skill: "understand",
    expectedTimeSec: 60,
    timeSpentSec: 60,
    isCorrect: true,
    confidence: "sure",
    lateInTest: false,
    ...p,
  };
}

export function baseInput(over: Partial<EngineInput> = {}): EngineInput {
  return {
    now: "2026-11-25T10:00:00.000Z",
    settings: { weakBelow: 60, strongFrom: 80, onTrackTolerance: 2, atRiskGap: 10, targetGapFlag: 10, boardExamDate: "2027-02-17" },
    target: 85,
    subjectTargets: {},
    selfRatings: {},
    habits: null,
    curriculum: CURRICULUM,
    exams: [
      { id: "e1", name: "UT1", type: "unit_test", heldOn: "2026-07-18", results: [{ subjectId: "math", pct: 88 }, { subjectId: "sci", pct: 52 }] },
      { id: "e2", name: "Half-yearly", type: "half_yearly", heldOn: "2026-09-26", results: [{ subjectId: "math", pct: 90 }, { subjectId: "sci", pct: 55 }] },
      { id: "e3", name: "UT2", type: "unit_test", heldOn: "2026-11-07", results: [{ subjectId: "math", pct: 92 }, { subjectId: "sci", pct: 58 }] },
    ],
    answers: [],
    history: [],
    ...over,
  };
}
