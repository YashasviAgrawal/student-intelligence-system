import { AlertTriangle, Brain, CircleCheck, CircleHelp, Clock3, Dices, Gauge, Shield, TrendingDown, Zap, type LucideIcon } from "lucide-react-native";
import type { ResultKind, VerdictStatus } from "@contracts";
import type { Tone } from "@/ui/core";

export const VERDICT: Record<VerdictStatus, { label: string; tone: Tone; icon: LucideIcon }> = {
  on_track: { label: "On track", tone: "strong", icon: CircleCheck },
  at_risk: { label: "At risk", tone: "average", icon: AlertTriangle },
  off_track: { label: "Off track", tone: "weak", icon: TrendingDown },
};

export const BAND = {
  strong: { label: "Strong", tone: "strong" as Tone },
  average: { label: "Average", tone: "average" as Tone },
  weak: { label: "Weak", tone: "weak" as Tone },
};

/* Human language for the engine's error taxonomy. */
export const ERROR_META: Record<ResultKind, { label: string; meaning: string; fix: string; icon: LucideIcon; tone: Tone }> = {
  misconception: { label: "Confident but wrong", meaning: "You were sure, but the idea in your head is off. These matter most.", fix: "Re-learn the concept from NCERT and compare it with the wrong idea.", icon: Brain, tone: "weak" },
  knowledge_gap: { label: "Concept gap", meaning: "You guessed, weren't sure, or skipped. This topic isn't learnt yet.", fix: "Learn the topic, then do 10 easy-to-medium questions.", icon: CircleHelp, tone: "average" },
  careless: { label: "Careless slip", meaning: "You knew it but rushed or slipped on a calculation. Marks lost for free.", fix: "Slow down on the last step; recheck units and signs.", icon: Zap, tone: "info" },
  time_pressure: { label: "Ran out of time", meaning: "Skipped or rushed near the end of the test.", fix: "Practise timed sets; skip and return on long questions.", icon: Clock3, tone: "neutral" },
  fragile: { label: "Lucky guess", meaning: "Correct, but you were guessing. Not reliable on exam day yet.", fix: "Revise once, then retest in a week.", icon: Dices, tone: "neutral" },
};

export const QUADRANT_META = {
  fix_first: { label: "Fix first", hint: "Heavy chapters, low mastery", tone: "weak" as Tone, icon: Gauge },
  protect: { label: "Protect", hint: "Heavy chapters, already strong", tone: "strong" as Tone, icon: Shield },
  quick_wins: { label: "Quick wins", hint: "Lighter chapters to lift fast", tone: "average" as Tone, icon: Zap },
  maintain: { label: "Maintain", hint: "Light and strong: revise sometimes", tone: "neutral" as Tone, icon: Clock3 },
};

export const HABIT_LABELS = {
  bestTime: { early_morning: "Early morning", morning: "Morning", afternoon: "Afternoon", evening: "Evening", night: "Late night" },
  resources: { ncert: "NCERT textbook", exemplar: "NCERT Exemplar", reference: "Reference books", sample_papers: "Sample / past papers", youtube: "YouTube", coaching_app: "Coaching app", own_notes: "My own notes" },
  revision: { daily: "Every day", weekly: "Every week", before_tests: "Only before tests", rarely: "Rarely" },
  writtenPractice: { regular: "Regularly", sometimes: "Sometimes", rarely: "Rarely" },
  focusSpan: { lt20: "< 20 min", "20to40": "20–40 min", "40to60": "40–60 min", gt60: "60+ min" },
  learningStyle: { visual: "Seeing diagrams & videos", reading: "Reading & notes", practice: "Solving problems", listening: "Listening & discussing" },
} as const;
