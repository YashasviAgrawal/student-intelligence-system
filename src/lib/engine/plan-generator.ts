import type { AnalysisReport, ChapterInsight, EngineHabits } from "./types";

/* Weekly targets & improvement plan (M08). Pure + deterministic.
   Turns the analysis into this week's targets and tasks, each with the reason it exists,
   plus recommendations in the three areas from the notes: Study habits · Resources · Strategy. */

export type PlanTaskKind = "learn" | "practice" | "revise" | "test" | "habit";

export type PlanTaskDraft = {
  subjectId: string | null;
  chapterId: string | null;
  kind: PlanTaskKind;
  title: string;
  detail: string;
  minutes: number;
  day: number; // 0 = Monday … 6 = Sunday
  priority: 1 | 2 | 3;
  reason: string;
};

export type PlanTarget = { id: string; subjectId: string | null; chapterId: string | null; label: string; from: number; to: number; unit: "%" };
export type Recommendation = { title: string; detail: string };

export type PlanDraft = {
  focus: string;
  budgetMinutes: number;
  targets: PlanTarget[];
  tasks: PlanTaskDraft[];
  recommendations: { habits: Recommendation[]; resources: Recommendation[]; strategy: Recommendation[] };
};

const RESOURCE_BY_SUBJECT: Record<string, Recommendation[]> = {
  MATH: [
    { title: "NCERT exercises, then Exemplar", detail: "Finish every NCERT example and exercise first; use NCERT Exemplar for harder problems." },
    { title: "Past-paper question bank", detail: "Solve the last 5 years' board questions for each fix-first chapter." },
  ],
  SCI: [
    { title: "NCERT line by line", detail: "Board questions closely follow NCERT text, diagrams and in-text questions." },
    { title: "Exemplar MCQs + diagram practice", detail: "Practise labelled diagrams (eye, heart, ray diagrams) every week." },
  ],
  SST: [
    { title: "NCERT + map practice", detail: "Use the CBSE map list; practise maps every week, it's easy marks." },
    { title: "Previous-year answers", detail: "Read toppers' answer sheets to learn the expected answer structure." },
  ],
  ENG: [
    { title: "CBSE sample papers for reading", detail: "Do one unseen passage every two days, timed to 10 minutes." },
    { title: "Grammar workbook", detail: "Daily 10-minute grammar set (tenses, reported speech, determiners)." },
  ],
  HIN: [
    { title: "पाठ्यपुस्तक प्रश्न-अभ्यास", detail: "स्पर्श और संचयन के प्रत्येक पाठ के प्रश्न लिखकर हल करें।" },
    { title: "व्याकरण अभ्यास-पत्र", detail: "समास, पदबंध, वाक्य भेद और मुहावरों के रोज़ 10 प्रश्न।" },
  ],
};

function prng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function weeklyBudgetMinutes(habits: EngineHabits | null) {
  const hours = habits ? habits.weekdayHours * 5 + habits.weekendHours * 2 : 12;
  return Math.round(Math.min(900, Math.max(240, hours * 60 * 0.7)) / 15) * 15;
}

export function generatePlan(report: AnalysisReport, habits: EngineHabits | null, seed = "plan"): PlanDraft {
  const rand = prng(seed);
  const budget = weeklyBudgetMinutes(habits);

  // 1 ─ Focus chapters: fix-first, then a quick win, topped up from marks-at-risk.
  const focus: ChapterInsight[] = [];
  const add = (c?: ChapterInsight) => c && !focus.some((f) => f.chapterId === c.chapterId) && focus.push(c);
  report.priority.fix_first.slice(0, 2).forEach(add);
  add(report.priority.quick_wins[0]);
  for (const c of report.marksAtRisk) if (focus.length < 3) add(c);
  const protect = report.priority.protect.find((c) => !focus.includes(c));

  // 2 ─ Targets (3–4): chapter mastery lifts + the weakest focus subject.
  const targets: PlanTarget[] = focus.map((c) => ({
    id: `ch:${c.chapterId}`,
    subjectId: c.subjectId,
    chapterId: c.chapterId,
    label: `${c.name} mastery`,
    from: Math.round(c.mastery),
    to: Math.min(88, Math.round(c.mastery + (c.mastery < 50 ? 18 : 12))),
    unit: "%",
  }));
  const weakest = [...report.subjects].filter((s) => s.isFocus && s.score != null).sort((a, b) => a.score! - b.score!)[0];
  if (weakest) {
    targets.push({
      id: `sub:${weakest.subjectId}`,
      subjectId: weakest.subjectId,
      chapterId: null,
      label: `${weakest.shortName} score`,
      from: Math.round(weakest.score!),
      to: Math.min(weakest.target, Math.round(weakest.score! + Math.max(2, Math.min(5, weakest.gap / 4)))),
      unit: "%",
    });
  }

  // 3 ─ Tasks per focus chapter, shaped by the dominant error type.
  const tasks: Omit<PlanTaskDraft, "day">[] = [];
  for (const [i, c] of focus.entries()) {
    const p = (i === 0 ? 1 : i === 1 ? 2 : 3) as 1 | 2 | 3;
    const why = `${c.weightage} board marks · ${Math.round(c.mastery)}% mastery · ${c.marksAtRisk.toFixed(1)} marks at risk`;
    const base = { subjectId: c.subjectId, chapterId: c.chapterId, priority: p };
    switch (c.topError) {
      case "misconception":
        tasks.push({ ...base, kind: "learn", title: `Re-learn ${c.name}`, detail: `Read the NCERT section again and write the key idea in your own words.${c.misconceptions[0] ? ` Watch out: ${c.misconceptions[0].toLowerCase()}.` : ""}`, minutes: 45, reason: `You were confident but wrong here. ${why}` });
        tasks.push({ ...base, kind: "practice", title: `${c.name}: 12 concept questions`, detail: "Mix of easy and medium. For each one, say why the other options are wrong.", minutes: 40, reason: "Replace the wrong idea with the right one through practice" });
        break;
      case "careless":
        tasks.push({ ...base, kind: "practice", title: `${c.name}: timed accuracy drill`, detail: "12 questions in 20 minutes. Recheck the last step, units and signs before moving on.", minutes: 30, reason: `Marks lost to slips, not concepts. ${why}` });
        tasks.push({ ...base, kind: "habit", title: "Start a mistakes log", detail: "Write each slip in one line: what happened, and the check that would have caught it.", minutes: 10, reason: "Careless errors repeat in patterns; a log breaks them" });
        break;
      case "time_pressure":
        tasks.push({ ...base, kind: "practice", title: `${c.name}: speed set`, detail: "10 questions in 12 minutes. Skip anything over 90 seconds and return later.", minutes: 25, reason: `Ran out of time. ${why}` });
        tasks.push({ ...base, kind: "learn", title: `${c.name}: shortcut sheet`, detail: "Make a one-page sheet of formulas and patterns for this chapter.", minutes: 25, reason: "Faster recall means faster answers" });
        break;
      default:
        tasks.push({ ...base, kind: "learn", title: `Learn ${c.name} from NCERT`, detail: "Read, make short notes, and solve the in-text questions.", minutes: c.difficulty === "hard" ? 60 : 45, reason: `Concept gaps here. ${why}` });
        tasks.push({ ...base, kind: "practice", title: `${c.name}: 10 practice questions`, detail: "Start easy, then medium. Mark any you guessed.", minutes: 35, reason: "Turn new learning into marks" });
    }
  }
  if (protect) {
    tasks.push({ subjectId: protect.subjectId, chapterId: protect.chapterId, priority: 3, kind: "revise", title: `Quick revision: ${protect.name}`, detail: "Spaced revision so a strong, high-weight chapter stays strong.", minutes: 25, reason: `${protect.weightage} marks you already have: protect them` });
  }
  tasks.push({ subjectId: null, chapterId: null, priority: 2, kind: "test", title: "Weekly check-in test", detail: "A short personalised test from the Tests tab measures this week's progress.", minutes: 25, reason: "Progress is re-measured every week" });

  // Habit tasks from flagged habits.
  const flags = new Set(report.habitFlags.map((f) => f.kind));
  if (flags.has("no_revision")) tasks.push({ subjectId: null, chapterId: null, priority: 2, kind: "revise", title: "Sunday revision hour", detail: "Revise every chapter you studied this week from your notes.", minutes: 45, reason: "No regular revision yet: earlier chapters fade" });
  if (flags.has("distraction")) tasks.push({ subjectId: null, chapterId: null, priority: 3, kind: "habit", title: "Two phone-free study sessions", detail: "Phone in another room for two full sessions this week.", minutes: 0, reason: "Phone distraction rated high" });
  if (flags.has("no_written_practice")) tasks.push({ subjectId: null, chapterId: null, priority: 3, kind: "practice", title: "Write two long answers", detail: "Pick two 5-mark questions and write full answers; check them against the marking scheme.", minutes: 40, reason: "Little written practice: long answers lose marks" });

  // 4 ─ Fit to budget, then spread across the week (Mon–Sat heavier, Sunday light).
  let total = tasks.reduce((s, t) => s + t.minutes, 0);
  if (total > budget) {
    const scale = budget / total;
    for (const t of tasks) if (t.minutes) t.minutes = Math.max(15, Math.round((t.minutes * scale) / 5) * 5);
    total = tasks.reduce((s, t) => s + t.minutes, 0);
  }
  const sorted = [...tasks].sort((a, b) => a.priority - b.priority || b.minutes - a.minutes);
  const load = [0, 0, 0, 0, 0, 0, 0];
  const placed: PlanTaskDraft[] = sorted.map((t) => {
    let day: number;
    if (t.kind === "test") day = 5;
    else if (t.title.startsWith("Sunday")) day = 6;
    else {
      const candidates = [0, 1, 2, 3, 4, 5].sort((a, b) => load[a] - load[b] || rand() - 0.5);
      day = candidates[0];
    }
    load[day] += t.minutes || 10;
    return { ...t, day };
  });

  // 5 ─ Recommendations.
  const habitsRec: Recommendation[] = [];
  const weekly = habits ? habits.weekdayHours * 5 + habits.weekendHours * 2 : null;
  if (weekly != null && weekly < 15) habitsRec.push({ title: `Grow study time to ~15 h/week`, detail: `You're at ${weekly} h. Add one 45-minute slot on three weekdays.` });
  if (habits?.focusSpan === "lt20" || habits?.focusSpan === "20to40") habitsRec.push({ title: "Use 25/5 focus blocks", detail: "25 minutes on, 5 off (Pomodoro). Stretch to 40/10 over a month." });
  if (flags.has("distraction")) habitsRec.push({ title: "Phone out of the room", detail: "Notifications off and phone away during study blocks. Check it only in breaks." });
  if (flags.has("sleep")) habitsRec.push({ title: "Protect 7–8 hours of sleep", detail: "Memory consolidates during sleep; late-night cramming backfires." });
  if (flags.has("anxiety")) habitsRec.push({ title: "Practise under exam conditions", detail: "One timed test a week in a quiet room. Familiarity reduces exam-day nerves." });
  if (flags.has("no_revision")) habitsRec.push({ title: "Revise on a schedule", detail: "Revisit each chapter 1, 3 and 7 days after studying it (spaced repetition)." });
  if (!habitsRec.length) habitsRec.push({ title: "Keep your rhythm", detail: "Your habits are working. Keep your study slots fixed at the same time each day." });

  const resources: Recommendation[] = [];
  const focusSubjects = [...new Set(focus.map((c) => c.subjectCode))];
  for (const code of focusSubjects.slice(0, 2)) resources.push(...(RESOURCE_BY_SUBJECT[code] ?? []).slice(0, 1));
  if (habits && !habits.resources.includes("sample_papers")) resources.push({ title: "Start CBSE sample papers", detail: "Official sample papers and marking schemes show exactly how answers are graded." });
  if (focusSubjects[0]) resources.push(...(RESOURCE_BY_SUBJECT[focusSubjects[0]] ?? []).slice(1, 2));

  const strategy: Recommendation[] = [];
  const fixMarks = report.priority.fix_first.reduce((s, c) => s + c.marksAtRisk, 0);
  if (report.priority.fix_first.length)
    strategy.push({ title: "Fix heavy chapters first", detail: `Your fix-first chapters hold about ${Math.round(fixMarks)} board marks at risk. They give the biggest return per hour.` });
  if (report.errorProfile.misconception >= 2) strategy.push({ title: "Explain it out loud", detail: "For confident-but-wrong topics, teach the concept to someone. Gaps show up immediately." });
  if (report.errorProfile.careless >= 2) strategy.push({ title: "Two-pass answering", detail: "First pass: answer. Second pass (last 10 min): recheck calculations and units only." });
  if (report.errorProfile.time_pressure >= 2) strategy.push({ title: "Section timing", detail: "Give each section a time budget in mocks; skip anything over 90 seconds and return." });
  strategy.push({ title: "Board pattern first", detail: "Prioritise topics asked in most recent board papers; your tests already weight them." });

  const focusText = focus.length ? `Fix ${focus.slice(0, 2).map((c) => c.name).join(" and ")}${protect ? `; protect ${protect.name}` : ""}` : "Build your baseline";

  return {
    focus: focusText,
    budgetMinutes: budget,
    targets: targets.slice(0, 4),
    tasks: placed.sort((a, b) => a.day - b.day || a.priority - b.priority),
    recommendations: { habits: habitsRec.slice(0, 4), resources: resources.slice(0, 4), strategy: strategy.slice(0, 4) },
  };
}
