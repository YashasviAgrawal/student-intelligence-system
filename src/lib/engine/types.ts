/* Analysis engine contract (M07). Pure data, JSON-serialisable.
   The engine never touches the DB or React: features load data → engine → UI. */

export type Band = "weak" | "average" | "strong";
export type VerdictStatus = "on_track" | "at_risk" | "off_track";
export type ErrorType = "misconception" | "knowledge_gap" | "careless" | "time_pressure";
export type Confidence = "sure" | "unsure" | "guess";
export type Skill = "remember" | "understand" | "apply" | "analyse";
export type Difficulty = "easy" | "medium" | "hard";
export type Quadrant = "fix_first" | "protect" | "quick_wins" | "maintain";

export type EngineSettings = {
  weakBelow: number;
  strongFrom: number;
  onTrackTolerance: number;
  atRiskGap: number;
  targetGapFlag: number;
  boardExamDate: string;
};

export type EngineHabits = {
  weekdayHours: number;
  weekendHours: number;
  sleepHours: number;
  revision: "daily" | "weekly" | "before_tests" | "rarely";
  writtenPractice: "regular" | "sometimes" | "rarely";
  focusSpan: "lt20" | "20to40" | "40to60" | "gt60";
  phoneDistraction: number;
  examAnxiety: number;
  resources: string[];
  tuition: boolean;
  tuitionSubjects: string[];
};

export type EngineCurriculum = {
  id: string;
  code: string;
  name: string;
  shortName: string;
  colorSlot: number;
  chapters: {
    id: string;
    name: string;
    unit: string;
    boardWeightage: number;
    difficulty: Difficulty;
    expectedHours: number;
  }[];
}[];

export type EngineExam = {
  id: string;
  name: string;
  type: string;
  heldOn: string; // yyyy-mm-dd
  results: { subjectId: string; pct: number }[];
};

export type EngineAnswer = {
  questionId: string;
  attemptId: string;
  attemptAt: string; // ISO
  subjectId: string;
  chapterId: string;
  difficulty: Difficulty;
  skill: Skill;
  expectedTimeSec: number;
  timeSpentSec: number;
  /** null = skipped */
  isCorrect: boolean | null;
  confidence: Confidence | null;
  /** From the chosen distractor, when the bank tags it. */
  optionErrorType?: "concept" | "calculation" | "misread" | null;
  misconception?: string | null;
  /** Answered in the final 10% of the test window. */
  lateInTest: boolean;
};

export type EngineHistoryPoint = { at: string; overall: number; subjects: Record<string, number> };

export type EngineInput = {
  now: string; // ISO
  settings: EngineSettings;
  target: number;
  subjectTargets: Record<string, number | null | undefined>;
  selfRatings: Record<string, Band | null | undefined>;
  habits: EngineHabits | null;
  curriculum: EngineCurriculum;
  exams: EngineExam[];
  answers: EngineAnswer[];
  history: EngineHistoryPoint[];
};

/* ── Output ─────────────────────────────────────────────────────── */

export type ReasonKind =
  | "misconception"
  | "knowledge_gap"
  | "careless"
  | "time_pressure"
  | "fragile"
  | "higher_order_gap"
  | "weak_chapters"
  | "below_target"
  | "declining"
  | "overconfident"
  | "low_hours"
  | "no_revision"
  | "distraction"
  | "anxiety"
  | "no_written_practice"
  | "sleep"
  | "high_accuracy"
  | "higher_order"
  | "calibrated"
  | "consistent"
  | "efficient"
  | "improving"
  | "good_habits";

export type Reason = {
  kind: ReasonKind;
  tone: "negative" | "positive";
  title: string;
  evidence: string;
  weight: number;
};

export type SubjectInsight = {
  subjectId: string;
  code: string;
  name: string;
  shortName: string;
  colorSlot: number;
  score: number | null;
  band: Band | null;
  target: number;
  gap: number;
  isFocus: boolean;
  selfRating: Band | null;
  selfAwareness: "accurate" | "overconfident" | "underconfident" | null;
  trendPerExam: number;
  history: { label: string; date: string; pct: number }[];
  examScore: number | null;
  testScore: number | null;
  answered: number;
  errorMix: Record<ErrorType | "fragile", number>;
  reasons: Reason[];
};

export type ChapterInsight = {
  chapterId: string;
  subjectId: string;
  subjectCode: string;
  subjectShort: string;
  colorSlot: number;
  name: string;
  unit: string;
  weightage: number;
  difficulty: Difficulty;
  mastery: number;
  estimated: boolean;
  seen: number;
  correct: number;
  band: Band;
  marksAtRisk: number;
  quadrant: Quadrant;
  topError: ErrorType | null;
  misconceptions: string[];
};

export type SwotItem = { title: string; detail: string; subjectId?: string; chapterId?: string };

export type CapabilityDimension = {
  key: "accuracy" | "higher_order" | "speed" | "calibration" | "consistency" | "growth";
  label: string;
  score: number;
  note: string;
};

export type AnalysisReport = {
  version: 1;
  generatedAt: string;
  coverage: { exams: number; answered: number; hasHabits: boolean; confidence: "low" | "medium" | "high" };
  overall: {
    current: number;
    predicted: number;
    target: number;
    gap: number;
    grade: string;
    predictedGrade: string;
    level: string;
    velocityPerWeek: number;
    requiredPerWeek: number;
    weeksLeft: number;
    status: VerdictStatus;
    effortEnough: boolean;
    headline: string;
    explanation: string;
  };
  subjects: SubjectInsight[];
  chapters: ChapterInsight[];
  marksAtRisk: ChapterInsight[];
  priority: Record<Quadrant, ChapterInsight[]>;
  swot: { strengths: SwotItem[]; weaknesses: SwotItem[]; opportunities: SwotItem[]; threats: SwotItem[] };
  capability: { index: number; dimensions: CapabilityDimension[] };
  errorProfile: Record<ErrorType | "fragile", number>;
  habitFlags: Reason[];
};
