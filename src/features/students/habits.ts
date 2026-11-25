import { z } from "zod";

/* Study habits & resources questionnaire (M03).
   Answers feed the "why weak" root-cause analysis (M07) and the
   Study habits / Resources / Strategy recommendations (M08). */

export const BEST_TIMES = ["early_morning", "morning", "afternoon", "evening", "night"] as const;
export const RESOURCES = ["ncert", "exemplar", "reference", "sample_papers", "youtube", "coaching_app", "own_notes"] as const;
export const REVISION = ["daily", "weekly", "before_tests", "rarely"] as const;
export const WRITTEN = ["regular", "sometimes", "rarely"] as const;
export const FOCUS = ["lt20", "20to40", "40to60", "gt60"] as const;
export const STYLES = ["visual", "reading", "practice", "listening"] as const;

export const StudyHabitsSchema = z.object({
  weekdayHours: z.coerce.number().min(0).max(12),
  weekendHours: z.coerce.number().min(0).max(14),
  sleepHours: z.coerce.number().min(3).max(12),
  bestTime: z.enum(BEST_TIMES),
  tuition: z.boolean(),
  tuitionSubjects: z.array(z.string()).default([]),
  resources: z.array(z.enum(RESOURCES)).default([]),
  revision: z.enum(REVISION),
  writtenPractice: z.enum(WRITTEN),
  focusSpan: z.enum(FOCUS),
  learningStyle: z.enum(STYLES),
  /** 1 = never distracted, 5 = constantly. */
  phoneDistraction: z.coerce.number().int().min(1).max(5),
  /** 1 = calm, 5 = very anxious before/during exams. */
  examAnxiety: z.coerce.number().int().min(1).max(5),
});

export type StudyHabits = z.infer<typeof StudyHabitsSchema>;

export const DEFAULT_HABITS: StudyHabits = {
  weekdayHours: 2,
  weekendHours: 4,
  sleepHours: 7.5,
  bestTime: "evening",
  tuition: false,
  tuitionSubjects: [],
  resources: ["ncert"],
  revision: "weekly",
  writtenPractice: "sometimes",
  focusSpan: "20to40",
  learningStyle: "practice",
  phoneDistraction: 3,
  examAnxiety: 3,
};

export const LABELS = {
  bestTime: {
    early_morning: "Early morning",
    morning: "Morning",
    afternoon: "Afternoon",
    evening: "Evening",
    night: "Late night",
  },
  resources: {
    ncert: "NCERT textbook",
    exemplar: "NCERT Exemplar",
    reference: "Reference books",
    sample_papers: "Sample / past papers",
    youtube: "YouTube",
    coaching_app: "Coaching app",
    own_notes: "My own notes",
  },
  revision: {
    daily: "Every day",
    weekly: "Every week",
    before_tests: "Only before tests",
    rarely: "Rarely",
  },
  writtenPractice: { regular: "Regularly", sometimes: "Sometimes", rarely: "Rarely" },
  focusSpan: { lt20: "< 20 min", "20to40": "20–40 min", "40to60": "40–60 min", gt60: "60+ min" },
  learningStyle: {
    visual: "Seeing diagrams & videos",
    reading: "Reading & making notes",
    practice: "Solving problems",
    listening: "Listening & discussing",
  },
} as const;

export function weeklyStudyHours(h: Pick<StudyHabits, "weekdayHours" | "weekendHours">) {
  return h.weekdayHours * 5 + h.weekendHours * 2;
}
