import { Brain, CircleHelp, Clock3, Dices, Gauge, Zap, type LucideIcon } from "lucide-react";

/* Human language for the engine's error taxonomy (shared by results, insights, mentor views). */
export const ERROR_META: Record<
  "misconception" | "knowledge_gap" | "careless" | "time_pressure" | "fragile",
  { label: string; meaning: string; fix: string; icon: LucideIcon; tone: "weak" | "average" | "info" | "neutral"; chip: string }
> = {
  misconception: {
    label: "Confident but wrong",
    meaning: "You were sure, but the idea in your head is off. These are the most important to fix.",
    fix: "Re-learn the concept from NCERT and compare it with the wrong idea.",
    icon: Brain,
    tone: "weak",
    chip: "bg-weak-soft text-weak-ink",
  },
  knowledge_gap: {
    label: "Concept gap",
    meaning: "You guessed, weren't sure, or skipped. This topic hasn't been learnt yet.",
    fix: "Learn the topic, then do 10 easy-to-medium questions.",
    icon: CircleHelp,
    tone: "average",
    chip: "bg-average-soft text-average-ink",
  },
  careless: {
    label: "Careless slip",
    meaning: "You knew it but rushed or slipped on a calculation. Marks lost for free.",
    fix: "Slow down on the last step and recheck units and signs.",
    icon: Zap,
    tone: "info",
    chip: "bg-info-soft text-info-ink",
  },
  time_pressure: {
    label: "Ran out of time",
    meaning: "Skipped or rushed near the end of the test.",
    fix: "Practise timed sets and skip-and-return on long questions.",
    icon: Clock3,
    tone: "neutral",
    chip: "bg-muted text-muted-foreground",
  },
  fragile: {
    label: "Lucky guess",
    meaning: "Correct, but you were guessing. Not yet reliable on exam day.",
    fix: "Revise once, then retest in a week.",
    icon: Dices,
    tone: "neutral",
    chip: "bg-muted text-muted-foreground",
  },
};

export const QUADRANT_META = {
  fix_first: { label: "Fix first", hint: "High board weight · low mastery", tone: "weak" as const, icon: Gauge },
  quick_wins: { label: "Quick wins", hint: "Lighter chapters you can lift fast", tone: "average" as const, icon: Zap },
  protect: { label: "Protect", hint: "High weight · already strong", tone: "strong" as const, icon: Brain },
  maintain: { label: "Maintain", hint: "Light and strong: revise occasionally", tone: "neutral" as const, icon: Clock3 },
};
