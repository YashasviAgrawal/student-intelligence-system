/* ══════════════════════════════════════════════════════════════════
   Mobile API contracts (/api/v1). TYPES ONLY, no runtime imports.
   Shared by the Next.js route handlers and the React Native app
   (mobile/ imports this file via the "@contracts" path alias).
   Dates travel as ISO strings.
   ══════════════════════════════════════════════════════════════════ */

import type { AnalysisReport, Band, Confidence, ErrorType, VerdictStatus } from "../engine/types";
import type { PlanTarget, PlanTaskKind, Recommendation } from "../engine/plan-generator";
import type { Alert } from "../engine/alerts";

export type { AnalysisReport, Band, Confidence, ErrorType, VerdictStatus, PlanTarget, PlanTaskKind, Recommendation, Alert };
export type {
  ChapterInsight,
  SubjectInsight,
  Reason,
  Quadrant,
  SwotItem,
  CapabilityDimension,
} from "../engine/types";

export type Iso = string;
export type Role = "admin" | "mentor" | "student";

export type ApiError = { error: string; fieldErrors?: Record<string, string[]> };

/* ── Auth ─────────────────────────────────────────────────────────── */
export type ApiUser = { id: string; name: string; email: string; role: Role; title: string | null };
export type LoginRequest = { email: string; password: string };
export type LoginResponse = { token: string; expiresAt: Iso; user: ApiUser };

/* ── Shared ───────────────────────────────────────────────────────── */
export type SubjectDTO = { id: string; code: string; name: string; shortName: string; colorSlot: number };

export type StudyHabitsDTO = {
  weekdayHours: number;
  weekendHours: number;
  sleepHours: number;
  bestTime: "early_morning" | "morning" | "afternoon" | "evening" | "night";
  tuition: boolean;
  tuitionSubjects: string[];
  resources: ("ncert" | "exemplar" | "reference" | "sample_papers" | "youtube" | "coaching_app" | "own_notes")[];
  revision: "daily" | "weekly" | "before_tests" | "rarely";
  writtenPractice: "regular" | "sometimes" | "rarely";
  focusSpan: "lt20" | "20to40" | "40to60" | "gt60";
  learningStyle: "visual" | "reading" | "practice" | "listening";
  phoneDistraction: number;
  examAnxiety: number;
};

export type StudentSubjectDTO = SubjectDTO & { subjectId: string; selfRating: Band | null; targetPercentage: number | null };

export type StudentProfileDTO = {
  id: string;
  onboarded: boolean;
  school: string | null;
  section: string | null;
  city: string | null;
  dateOfBirth: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  targetPercentage: number | null;
  aspiration: string | null;
  motivation: string | null;
  user: { id: string; name: string; email: string; phone: string | null; lastLoginAt: Iso | null };
  mentor: { id: string; name: string; title: string | null; phone: string | null; email: string } | null;
  subjects: StudentSubjectDTO[];
  habits: StudyHabitsDTO | null;
};

export type PlanTaskDTO = {
  id: string;
  kind: PlanTaskKind;
  title: string;
  detail: string;
  reason: string;
  minutes: number;
  day: number;
  priority: number;
  subjectId: string | null;
  chapterId: string | null;
  doneAt: Iso | null;
  fromMentor: boolean;
};

export type PlanDTO = {
  id: string;
  weekStart: string;
  focus: string;
  budgetMinutes: number;
  targets: PlanTarget[];
  recommendations: { habits: Recommendation[]; resources: Recommendation[]; strategy: Recommendation[] };
  mentorNote: string | null;
  mentorReviewedAt: Iso | null;
  tasks: PlanTaskDTO[];
};

export type WeekCompletionDTO = { weekStart: string; total: number; done: number; rate: number };

export type TestKind = "diagnostic" | "practice" | "chapter" | "mock";
export type TestStatus = "assigned" | "in_progress" | "submitted";

export type TestListItemDTO = {
  id: string;
  title: string;
  kind: TestKind;
  status: TestStatus;
  durationMin: number;
  subjectIds: string[];
  questionCount: number;
  createdAt: Iso;
  score: number | null;
  maxScore: number | null;
  submittedAt: Iso | null;
  deadlineAt: Iso | null;
};

export type ExamDTO = {
  id: string;
  name: string;
  type: string;
  typeLabel: string;
  heldOn: string;
  average: number | null;
  results: { subjectId: string; code: string; shortName: string; colorSlot: number; marksObtained: number; maxMarks: number; pct: number }[];
};

export type NotificationDTO = {
  id: string;
  kind: "nudge" | "test_assigned" | "plan_ready" | "plan_updated" | "exam_added" | "alert";
  title: string;
  body: string | null;
  href: string | null;
  readAt: Iso | null;
  createdAt: Iso;
};

/* ── Student ──────────────────────────────────────────────────────── */
export type StudentHomeDTO = {
  user: ApiUser;
  student: StudentProfileDTO;
  report: AnalysisReport | null;
  reportAt: Iso | null;
  hasDiagnostic: boolean;
  plan: PlanDTO | null;
  todayIndex: number;
  nextTest: TestListItemDTO | null;
  unread: number;
  weeklyStreak: number;
};

export type InsightsDTO = { report: AnalysisReport | null; createdAt: Iso | null };

export type OnboardingPayload = {
  about: { school: string; section?: string; city?: string; dateOfBirth?: string; guardianName?: string; guardianPhone?: string };
  class9: Record<string, number | null>;
  ratings: Record<string, Band>;
  target: { overall: number; perSubject: Record<string, number>; aspiration?: string; motivation?: string };
  habits: StudyHabitsDTO;
};

export type OnboardingInitialDTO = {
  firstName: string;
  isEdit: boolean;
  subjects: SubjectDTO[];
  value: Omit<OnboardingPayload, "habits"> & { habits: StudyHabitsDTO | null };
  aspirations: string[];
};

export type TestIntroDTO = {
  test: { id: string; title: string; kind: TestKind; status: TestStatus; durationMin: number; personalisation: { summary: string; lines: { subjectId: string; chapterId?: string; label: string; count: number; why: string }[] } };
  questionCount: number;
  attempt: { id: string; startedAt: Iso; deadlineAt: Iso; submittedAt: Iso | null } | null;
};

export type TakeQuestionDTO = {
  id: string;
  stem: string;
  kind: "mcq" | "assertion_reason" | "case_based";
  options: { id: string; text: string }[];
  difficulty: "easy" | "medium" | "hard";
  chapterName: string;
  subjectCode: string;
  subjectShort: string;
  colorSlot: number;
  pyqYears: number[];
};

export type TakeAnswerDTO = {
  selectedOptionId: string | null;
  confidence: Confidence | null;
  flagged: boolean;
  timeSpentSec: number;
  changes: number;
  answeredAtSec: number | null;
};

export type TakeDTO = {
  testId: string;
  title: string;
  attemptId: string;
  startedAt: Iso;
  deadlineAt: Iso;
  serverNow: Iso;
  questions: TakeQuestionDTO[];
  answers: Record<string, TakeAnswerDTO>;
};

export type SaveAnswerRequest = TakeAnswerDTO & { questionId: string };

export type ResultKind = ErrorType | "fragile";

export type ResultRowDTO = {
  questionId: string;
  stem: string;
  subjectCode: string;
  subjectShort: string;
  colorSlot: number;
  chapterName: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
  selectedOptionId: string | null;
  confidence: Confidence | null;
  isCorrect: boolean | null;
  misconception: string | null;
  explanation: string;
  kind: ResultKind | null;
};

export type ResultDTO = {
  test: { id: string; title: string; kind: TestKind };
  score: number;
  maxScore: number;
  percent: number;
  timeUsedSec: number;
  correct: number;
  wrong: number;
  skipped: number;
  mix: Partial<Record<ResultKind, number>>;
  bySubject: { code: string; shortName: string; colorSlot: number; total: number; correct: number }[];
  rows: ResultRowDTO[];
};

export type PlanResponseDTO = { plan: PlanDTO | null; report: AnalysisReport | null; streak: number; history: WeekCompletionDTO[]; todayIndex: number };

export type ProgressDiffDTO = {
  overallDelta: number;
  predictedDelta: number;
  statusChanged: { from: VerdictStatus; to: VerdictStatus } | null;
  subjects: { subjectId: string; shortName: string; code: string; colorSlot: number; from: number | null; to: number | null; delta: number }[];
  improved: { chapterId: string; name: string; subjectShort: string; delta: number }[];
  declined: { chapterId: string; name: string; subjectShort: string; delta: number }[];
};

export type ProgressDTO = {
  report: AnalysisReport | null;
  reportAt: Iso | null;
  previousAt: Iso | null;
  diff: ProgressDiffDTO | null;
  timeline: { label: string; current: number; predicted: number }[];
  examRows: Record<string, string | number | null>[];
  plans: WeekCompletionDTO[];
};

/* ── Mentor ───────────────────────────────────────────────────────── */
export type RosterRowDTO = {
  studentId: string;
  userId: string;
  name: string;
  school: string | null;
  section: string | null;
  target: number | null;
  onboarded: boolean;
  status: VerdictStatus | null;
  current: number | null;
  predicted: number | null;
  history: number[];
  focus: string[];
  lastTestAt: Iso | null;
  weekDone: number;
  weekTotal: number;
  alerts: Alert[];
  attention: number;
};

export type FollowUpDTO = { noteId: string; studentId: string; studentName: string; body: string; followUpOn: string };
export type ActivityDTO = { testId: string; studentId: string; name: string; title: string; percent: number; at: Iso };

export type MentorTodayDTO = { user: ApiUser; roster: RosterRowDTO[]; followUps: FollowUpDTO[]; activity: ActivityDTO[] };

export type NoteKind = "session" | "observation" | "parent_call" | "nudge";
export type NoteDTO = { id: string; kind: NoteKind; body: string; followUpOn: string | null; followUpDone: boolean; createdAt: Iso; mentorName: string };

export type MentorStudentDTO = {
  student: StudentProfileDTO;
  report: AnalysisReport | null;
  reportAt: Iso | null;
  plan: PlanDTO | null;
  todayIndex: number;
  notes: NoteDTO[];
  exams: ExamDTO[];
  subjects: SubjectDTO[];
};

export type AddNoteRequest = { kind: Exclude<NoteKind, "nudge">; body: string; followUpOn?: string | null };
export type NudgeRequest = { message: string };
export type AddExamRequest = { name: string; type: "class9_final" | "unit_test" | "half_yearly" | "pre_board" | "mock" | "other"; heldOn: string; results: { subjectId: string; marksObtained: number; maxMarks: number }[] };
export type AssignTestRequest = { kind: "diagnostic" | "practice"; subjectIds: string[]; questionCount: number };
export type AddTaskRequest = { title: string; detail?: string; kind: PlanTaskKind; minutes: number; day: number };
