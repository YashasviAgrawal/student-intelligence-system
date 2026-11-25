import type {
  AnalysisReport,
  Band,
  CapabilityDimension,
  ChapterInsight,
  EngineAnswer,
  EngineInput,
  ErrorType,
  Quadrant,
  Reason,
  SubjectInsight,
  SwotItem,
  VerdictStatus,
} from "./types";

/* ══════════════════════════════════════════════════════════════════
   Diagnostic & Analysis Engine (M07)
   Pure function: EngineInput → AnalysisReport. Every number is
   traceable to inputs; every "why" carries its evidence.
   ══════════════════════════════════════════════════════════════════ */

const DIFF_WEIGHT = { easy: 1, medium: 1.3, hard: 1.7 } as const;
const HIGHER_ORDER = new Set(["apply", "analyse"]);
const SMOOTHING_K = 5;
const DAY = 86_400_000;

export const clamp = (v: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, v));
const r1 = (v: number) => Math.round(v * 10) / 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const stdev = (xs: number[]) => {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
};

export function bandFor(score: number, weakBelow: number, strongFrom: number): Band {
  return score >= strongFrom ? "strong" : score >= weakBelow ? "average" : "weak";
}

const GRADES = [
  [91, "A1"],
  [81, "A2"],
  [71, "B1"],
  [61, "B2"],
  [51, "C1"],
  [41, "C2"],
  [33, "D"],
  [0, "E"],
] as const;
export const gradeOf = (p: number) => GRADES.find(([m]) => p >= m)![1];
const LEVELS = [
  [90, "Board Topper"],
  [80, "Advanced"],
  [65, "Proficient"],
  [50, "Developing"],
  [0, "Foundation"],
] as const;
export const levelOf = (p: number) => LEVELS.find(([m]) => p >= m)![1];

/** Least-squares slope of y over x. */
export function slope(points: { x: number; y: number }[]) {
  if (points.length < 2) return 0;
  const mx = mean(points.map((p) => p.x));
  const my = mean(points.map((p) => p.y));
  const num = points.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
  const den = points.reduce((s, p) => s + (p.x - mx) ** 2, 0);
  return den === 0 ? 0 : num / den;
}

/* ── Answer-level classification ─────────────────────────────────── */

export function classifyAnswer(a: EngineAnswer): ErrorType | "fragile" | null {
  const ratio = a.expectedTimeSec > 0 ? a.timeSpentSec / a.expectedTimeSec : 1;
  if (a.isCorrect === true) return a.confidence === "guess" ? "fragile" : null;
  if (a.isCorrect === null) return a.lateInTest ? "time_pressure" : "knowledge_gap";
  // wrong
  if (a.lateInTest && ratio < 0.5) return "time_pressure";
  if (a.optionErrorType === "calculation" || a.optionErrorType === "misread") {
    return a.confidence === "guess" ? "knowledge_gap" : "careless";
  }
  if (ratio < 0.35 && a.confidence !== "guess") return "careless";
  if (a.confidence === "sure") return "misconception";
  return "knowledge_gap";
}

function emptyMix(): Record<ErrorType | "fragile", number> {
  return { misconception: 0, knowledge_gap: 0, careless: 0, time_pressure: 0, fragile: 0 };
}

function weightedAccuracy(answers: EngineAnswer[]) {
  let num = 0;
  let den = 0;
  for (const a of answers) {
    const w = DIFF_WEIGHT[a.difficulty];
    den += w;
    if (a.isCorrect) num += w;
  }
  return den ? { score: (num / den) * 100, weight: den } : null;
}

/* ── Main ────────────────────────────────────────────────────────── */

export function analyze(input: EngineInput): AnalysisReport {
  const now = new Date(input.now);
  const st = input.settings;
  const weeksLeft = Math.max(0, (new Date(st.boardExamDate).getTime() - now.getTime()) / (7 * DAY));
  const habits = input.habits;
  const weeklyHours = habits ? habits.weekdayHours * 5 + habits.weekendHours * 2 : null;

  const answersBySubject = new Map<string, EngineAnswer[]>();
  const answersByChapter = new Map<string, EngineAnswer[]>();
  for (const a of input.answers) {
    answersBySubject.set(a.subjectId, [...(answersBySubject.get(a.subjectId) ?? []), a]);
    answersByChapter.set(a.chapterId, [...(answersByChapter.get(a.chapterId) ?? []), a]);
  }
  const examsSorted = [...input.exams].sort((a, b) => a.heldOn.localeCompare(b.heldOn));

  /* 1 ─ Subject scores ───────────────────────────────────────────── */
  const subjects: SubjectInsight[] = input.curriculum.map((s) => {
    const series = examsSorted
      .map((e) => ({ e, r: e.results.find((r) => r.subjectId === s.id) }))
      .filter((x) => x.r)
      .map(({ e, r }) => ({ label: e.name, date: e.heldOn, pct: r1(r!.pct) }));
    const latest = series.at(-1)?.pct ?? null;
    const older = series.slice(0, -1);
    let olderAvg: number | null = null;
    if (older.length) {
      // exponential decay: recent older exams count more
      let num = 0;
      let den = 0;
      older.forEach((p, i) => {
        const w = 0.6 ** (older.length - 1 - i);
        num += p.pct * w;
        den += w;
      });
      olderAvg = num / den;
    }
    const examScore = latest == null ? null : olderAvg == null ? latest : 0.65 * latest + 0.35 * olderAvg;

    const ans = answersBySubject.get(s.id) ?? [];
    const acc = weightedAccuracy(ans);
    const testScore = acc && ans.length >= 3 ? acc.score : null;

    let score: number | null = null;
    if (testScore != null && latest != null) {
      score = 0.45 * testScore + 0.35 * latest + 0.2 * (olderAvg ?? latest);
    } else if (testScore != null) score = testScore;
    else if (examScore != null) score = examScore;

    const trendPerExam = series.length >= 2 ? slope(series.map((p, i) => ({ x: i, y: p.pct }))) : 0;
    const target = input.subjectTargets[s.id] ?? input.target;
    const band = score == null ? null : bandFor(score, st.weakBelow, st.strongFrom);
    const gap = score == null ? 0 : target - score;
    const selfRating = input.selfRatings[s.id] ?? null;
    let selfAwareness: SubjectInsight["selfAwareness"] = null;
    if (selfRating && band) {
      const rank = { weak: 0, average: 1, strong: 2 } as const;
      const d = rank[selfRating] - rank[band];
      selfAwareness = d === 0 ? "accurate" : d > 0 ? "overconfident" : "underconfident";
    }

    const errorMix = emptyMix();
    for (const a of ans) {
      const c = classifyAnswer(a);
      if (c) errorMix[c]++;
    }

    return {
      subjectId: s.id,
      code: s.code,
      name: s.name,
      shortName: s.shortName,
      colorSlot: s.colorSlot,
      score: score == null ? null : r1(score),
      band,
      target,
      gap: r1(gap),
      isFocus: band === "weak" || (score != null && gap >= st.targetGapFlag),
      selfRating,
      selfAwareness,
      trendPerExam: r1(trendPerExam),
      history: series,
      examScore: examScore == null ? null : r1(examScore),
      testScore: testScore == null ? null : r1(testScore),
      answered: ans.length,
      errorMix,
      reasons: [],
    };
  });
  const subjectById = new Map(subjects.map((s) => [s.subjectId, s]));

  /* 2 ─ Chapter mastery (Bayesian-smoothed toward the subject score) ── */
  const chapters: ChapterInsight[] = [];
  for (const s of input.curriculum) {
    const subj = subjectById.get(s.id)!;
    const prior = subj.score ?? 60;
    const weights = s.chapters.map((c) => c.boardWeightage).sort((a, b) => a - b);
    const medianW = weights.length ? weights[Math.floor((weights.length - 1) / 2)] : 0;
    for (const c of s.chapters) {
      const ans = answersByChapter.get(c.id) ?? [];
      let mastery: number;
      let estimated = false;
      if (ans.length) {
        let num = 0;
        let den = 0;
        for (const a of ans) {
          const w = DIFF_WEIGHT[a.difficulty];
          den += w;
          if (a.isCorrect) num += a.confidence === "guess" ? w * 0.6 : w;
        }
        mastery = ((num + (SMOOTHING_K * prior) / 100) / (den + SMOOTHING_K)) * 100;
      } else {
        estimated = true;
        mastery = prior + (c.difficulty === "hard" ? -8 : c.difficulty === "easy" ? 5 : 0);
      }
      mastery = clamp(mastery);
      const mix = emptyMix();
      const misconceptions: string[] = [];
      for (const a of ans) {
        const k = classifyAnswer(a);
        if (k) mix[k]++;
        if (k === "misconception" && a.misconception && !misconceptions.includes(a.misconception)) {
          misconceptions.push(a.misconception);
        }
      }
      const topError = (["misconception", "knowledge_gap", "careless", "time_pressure"] as ErrorType[])
        .filter((k) => mix[k] > 0)
        .sort((a, b) => mix[b] - mix[a])[0] ?? null;
      const highWeight = c.boardWeightage >= medianW;
      const low = mastery < 65;
      const quadrant: Quadrant = highWeight ? (low ? "fix_first" : "protect") : low ? "quick_wins" : "maintain";
      chapters.push({
        chapterId: c.id,
        subjectId: s.id,
        subjectCode: s.code,
        subjectShort: s.shortName,
        colorSlot: s.colorSlot,
        name: c.name,
        unit: c.unit,
        weightage: c.boardWeightage,
        difficulty: c.difficulty,
        mastery: r1(mastery),
        estimated,
        seen: ans.length,
        correct: ans.filter((a) => a.isCorrect).length,
        band: bandFor(mastery, st.weakBelow, st.strongFrom),
        marksAtRisk: r1(c.boardWeightage * (1 - mastery / 100)),
        quadrant,
        topError,
        misconceptions: misconceptions.slice(0, 3),
      });
    }
  }

  /* 3 ─ Overall, velocity, prediction, verdict ────────────────────── */
  const scored = subjects.filter((s) => s.score != null);
  const current = scored.length ? mean(scored.map((s) => s.score!)) : 0;

  // Velocity (points/week). School exams are the like-for-like series; MCQ test
  // scores sit on a different scale, so snapshots are only a fallback.
  const horizon = now.getTime() - 200 * DAY;
  const examPoints = examsSorted
    .filter((e) => e.type !== "class9_final" && e.results.length && new Date(e.heldOn).getTime() >= horizon)
    .map((e) => ({ x: new Date(e.heldOn).getTime() / (7 * DAY), y: mean(e.results.map((r) => r.pct)) }));
  const snapPoints = input.history
    .filter((h) => new Date(h.at).getTime() >= horizon)
    .map((h) => ({ x: new Date(h.at).getTime() / (7 * DAY), y: h.overall }));
  const rawVelocity = examPoints.length >= 2 ? slope(examPoints) : snapPoints.length >= 2 ? slope([...snapPoints, { x: now.getTime() / (7 * DAY), y: current }]) : 0;
  const velocity = clamp(rawVelocity, -3, 3);

  const target = input.target;
  const projectedGain = clamp(velocity * weeksLeft * 0.6, -15, 25);
  const predicted = clamp(current + projectedGain);
  const requiredPerWeek = weeksLeft > 0 ? (target - current) / weeksLeft : target - current;
  let status: VerdictStatus;
  if (predicted >= target - st.onTrackTolerance) status = "on_track";
  else if (target - predicted <= st.atRiskGap) status = "at_risk";
  else status = "off_track";
  const effortEnough = status === "on_track" || velocity * 0.6 >= requiredPerWeek;
  const shortBy = r1(target - predicted);

  const headline =
    status === "on_track"
      ? `On track for ${Math.round(predicted)}%`
      : status === "at_risk"
        ? `${shortBy} points short at this pace`
        : `${shortBy} points short: time to change gear`;
  const explanation =
    current === 0
      ? "Take the diagnostic test so we can see where you stand."
      : `You're at ${Math.round(current)}% now and moving ${velocity >= 0 ? "+" : ""}${r1(velocity)} points a week. ` +
        (status === "on_track"
          ? `At this pace you'll reach about ${Math.round(predicted)}% by the boards, which meets your ${target}% target.`
          : `That projects to about ${Math.round(predicted)}% by the boards. Reaching ${target}% needs about +${r1(Math.max(0, requiredPerWeek))} points a week.`);

  /* 4 ─ Reasons: why weak / why strong ─────────────────────────────── */
  const habitFlags: Reason[] = [];
  if (habits && weeklyHours != null) {
    if (weeklyHours < 12)
      habitFlags.push({ kind: "low_hours", tone: "negative", title: "Not enough study time", evidence: `About ${weeklyHours} h of self-study a week. Board prep typically needs 15–20 h.`, weight: 0.8 });
    if (habits.revision === "rarely" || habits.revision === "before_tests")
      habitFlags.push({ kind: "no_revision", tone: "negative", title: "No regular revision", evidence: `Revises ${habits.revision === "rarely" ? "rarely" : "only before tests"}, so earlier chapters fade.`, weight: 0.7 });
    if (habits.phoneDistraction >= 4)
      habitFlags.push({ kind: "distraction", tone: "negative", title: "Phone distraction", evidence: `Rated phone distraction ${habits.phoneDistraction}/5 while studying.`, weight: 0.6 });
    if (habits.examAnxiety >= 4)
      habitFlags.push({ kind: "anxiety", tone: "negative", title: "Exam anxiety", evidence: `Rated exam nerves ${habits.examAnxiety}/5. Exam scores may understate real ability.`, weight: 0.6 });
    if (habits.writtenPractice === "rarely")
      habitFlags.push({ kind: "no_written_practice", tone: "negative", title: "Little written-answer practice", evidence: "Rarely writes full answers, which costs marks in long-answer questions.", weight: 0.5 });
    if (habits.sleepHours < 6.5)
      habitFlags.push({ kind: "sleep", tone: "negative", title: "Short sleep", evidence: `About ${habits.sleepHours} h of sleep. Under 7 h hurts memory consolidation.`, weight: 0.4 });
  }
  const writtenHeavy = new Set(["SST", "ENG", "HIN", "SCI"]);

  for (const s of subjects) {
    const ans = answersBySubject.get(s.subjectId) ?? [];
    const wrong = ans.filter((a) => a.isCorrect !== true);
    const reasons: Reason[] = [];
    const subjChapters = chapters.filter((c) => c.subjectId === s.subjectId);
    const chapterOf = (id: string) => subjChapters.find((c) => c.chapterId === id)?.name ?? "";
    const topChapter = (kind: ErrorType | "fragile") => {
      const counts = new Map<string, number>();
      for (const a of ans) if (classifyAnswer(a) === kind) counts.set(a.chapterId, (counts.get(a.chapterId) ?? 0) + 1);
      const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
      return best ? chapterOf(best[0]) : "";
    };
    const mix = s.errorMix;
    const needsHelp = s.band !== "strong" || s.isFocus;

    if (needsHelp) {
      if (mix.misconception >= 2) {
        const example = ans.find((a) => classifyAnswer(a) === "misconception" && a.misconception)?.misconception;
        reasons.push({
          kind: "misconception",
          tone: "negative",
          title: "Confident but wrong",
          evidence: `${mix.misconception} of ${wrong.length} mistakes were marked “Sure”${topChapter("misconception") ? `, mostly in ${topChapter("misconception")}` : ""}.${example ? ` For example: ${lower(example)}.` : ""}`,
          weight: 1 + mix.misconception * 0.1,
        });
      }
      if (mix.knowledge_gap >= 2) {
        reasons.push({
          kind: "knowledge_gap",
          tone: "negative",
          title: "Concept gaps",
          evidence: `Guessed, unsure or skipped on ${mix.knowledge_gap} questions${topChapter("knowledge_gap") ? `, especially ${topChapter("knowledge_gap")}` : ""}. These topics haven't been learnt properly yet.`,
          weight: 0.9 + mix.knowledge_gap * 0.08,
        });
      }
      if (mix.careless >= 2) {
        reasons.push({
          kind: "careless",
          tone: "negative",
          title: "Rushed or careless mistakes",
          evidence: `${mix.careless} wrong answers came from calculation slips or were answered far faster than expected. The concepts are known; accuracy is slipping.`,
          weight: 0.75 + mix.careless * 0.08,
        });
      }
      if (mix.time_pressure >= 2) {
        reasons.push({ kind: "time_pressure", tone: "negative", title: "Running out of time", evidence: `${mix.time_pressure} questions were skipped or rushed at the end of the test.`, weight: 0.7 });
      }
      if (mix.fragile >= 2) {
        reasons.push({ kind: "fragile", tone: "negative", title: "Lucky guesses", evidence: `${mix.fragile} correct answers were guesses. That knowledge isn't secure yet.`, weight: 0.5 });
      }
      const lower_ = ans.filter((a) => !HIGHER_ORDER.has(a.skill));
      const higher = ans.filter((a) => HIGHER_ORDER.has(a.skill));
      if (higher.length >= 3 && lower_.length >= 2) {
        const hAcc = (higher.filter((a) => a.isCorrect).length / higher.length) * 100;
        const lAcc = (lower_.filter((a) => a.isCorrect).length / lower_.length) * 100;
        if (lAcc - hAcc >= 25)
          reasons.push({ kind: "higher_order_gap", tone: "negative", title: "Knows facts, struggles to apply them", evidence: `${Math.round(lAcc)}% on recall questions vs ${Math.round(hAcc)}% on application and analysis.`, weight: 0.85 });
      }
      if (s.history.length >= 3 && s.trendPerExam <= -2) {
        reasons.push({ kind: "declining", tone: "negative", title: "Marks are slipping", evidence: `Dropped from ${Math.round(s.history[0].pct)}% to ${Math.round(s.history.at(-1)!.pct)}% across ${s.history.length} exams.`, weight: 0.9 });
      }
      const assessedWeak = subjChapters
        .filter((c) => !c.estimated && c.mastery < st.weakBelow)
        .sort((a, b) => b.marksAtRisk - a.marksAtRisk)
        .slice(0, 3);
      if (assessedWeak.length) {
        reasons.push({
          kind: "weak_chapters",
          tone: "negative",
          title: assessedWeak.length > 1 ? "Specific chapters are dragging it down" : `${assessedWeak[0].name} is the weak spot`,
          evidence:
            assessedWeak.length > 1
              ? assessedWeak.map((c) => `${c.name} ${Math.round(c.mastery)}% (${c.weightage} marks)`).join(" · ")
              : `${Math.round(assessedWeak[0].mastery)}% mastery on a ${assessedWeak[0].weightage}-mark chapter.`,
          weight: 0.95,
        });
      }
      if (s.history.length && s.examScore != null && target - s.history.at(-1)!.pct >= st.targetGapFlag) {
        reasons.push({
          kind: "below_target",
          tone: "negative",
          title: "Below target in school exams",
          evidence: `Latest exam ${Math.round(s.history.at(-1)!.pct)}% vs a target of ${target}%.`,
          weight: 0.55,
        });
      }
      if (s.selfAwareness === "overconfident") {
        reasons.push({ kind: "overconfident", tone: "negative", title: "Feels stronger than results show", evidence: `Rated it “${s.selfRating === "strong" ? "Confident" : "Okay"}”, but the evidence puts it at ${Math.round(s.score!)}%.`, weight: 0.45 });
      }
      if (s.isFocus && habits) {
        const tuition = habits.tuition && habits.tuitionSubjects.includes(s.code);
        for (const f of habitFlags) {
          if (f.kind === "no_written_practice" && !writtenHeavy.has(s.code)) continue;
          if (f.kind === "anxiety" && s.testScore != null && s.examScore != null && s.testScore - s.examScore < 5) continue;
          reasons.push({ ...f, weight: f.weight * 0.8 });
        }
        if (!tuition && s.band === "weak" && (weeklyHours ?? 99) < 15) {
          reasons.push({ kind: "low_hours", tone: "negative", title: "No extra support for this subject", evidence: "No tuition for this subject, and self-study time is limited.", weight: 0.35 });
        }
      }
    }

    // Strengths (for strong subjects, and as balance for others)
    if (s.score != null && s.band === "strong") {
      const acc = ans.length ? (ans.filter((a) => a.isCorrect).length / ans.length) * 100 : null;
      if (acc != null && acc >= 75 && ans.length >= 3)
        reasons.push({ kind: "high_accuracy", tone: "positive", title: "High accuracy", evidence: `${Math.round(acc)}% of test questions correct.`, weight: 0.8 });
      const higher = ans.filter((a) => HIGHER_ORDER.has(a.skill));
      if (higher.length >= 2) {
        const hAcc = (higher.filter((a) => a.isCorrect).length / higher.length) * 100;
        if (hAcc >= 70) reasons.push({ kind: "higher_order", tone: "positive", title: "Applies concepts well", evidence: `${Math.round(hAcc)}% on application and analysis questions.`, weight: 0.75 });
      }
      const sure = ans.filter((a) => a.confidence === "sure");
      if (sure.length >= 3) {
        const sAcc = (sure.filter((a) => a.isCorrect).length / sure.length) * 100;
        if (sAcc >= 85) reasons.push({ kind: "calibrated", tone: "positive", title: "Knows what they know", evidence: `${Math.round(sAcc)}% of “Sure” answers were right.`, weight: 0.6 });
      }
      if (s.history.length >= 3 && s.history.every((h) => h.pct >= st.strongFrom - 5))
        reasons.push({ kind: "consistent", tone: "positive", title: "Consistent", evidence: `Stayed at or above ${st.strongFrom - 5}% in all ${s.history.length} exams.`, weight: 0.6 });
      const ratio = ans.length ? mean(ans.map((a) => a.timeSpentSec / Math.max(1, a.expectedTimeSec))) : null;
      if (ratio != null && ratio < 0.9 && (acc ?? 0) >= 70)
        reasons.push({ kind: "efficient", tone: "positive", title: "Quick and accurate", evidence: `Answers in about ${Math.round(ratio * 100)}% of the expected time.`, weight: 0.5 });
    }
    if (s.history.length >= 3 && s.trendPerExam >= 2) {
      reasons.push({ kind: "improving", tone: "positive", title: "Improving steadily", evidence: `Up from ${Math.round(s.history[0].pct)}% to ${Math.round(s.history.at(-1)!.pct)}% across ${s.history.length} exams.`, weight: 0.7 });
    }
    s.reasons = reasons.sort((a, b) => (a.tone === b.tone ? b.weight - a.weight : a.tone === "negative" ? -1 : 1));
  }

  /* 5 ─ Marks at risk + priority matrix ───────────────────────────── */
  const marksAtRisk = [...chapters].sort((a, b) => b.marksAtRisk - a.marksAtRisk).slice(0, 8);
  const priority: Record<Quadrant, ChapterInsight[]> = { fix_first: [], protect: [], quick_wins: [], maintain: [] };
  for (const c of [...chapters].sort((a, b) => b.marksAtRisk - a.marksAtRisk)) priority[c.quadrant].push(c);

  /* 6 ─ SWOT: current problems (W) vs problems likely later (T) ───── */
  const swot: AnalysisReport["swot"] = { strengths: [], weaknesses: [], opportunities: [], threats: [] };
  for (const s of subjects.filter((x) => x.band === "strong").sort((a, b) => b.score! - a.score!).slice(0, 2)) {
    const r = s.reasons.find((x) => x.tone === "positive");
    swot.strengths.push({ title: `${s.shortName} at ${Math.round(s.score!)}%`, detail: r ? r.evidence : "Consistently in the strong band.", subjectId: s.subjectId });
  }
  for (const c of priority.protect.filter((c) => c.mastery >= 80).sort((a, b) => b.weightage - a.weightage).slice(0, 1)) {
    swot.strengths.push({ title: `${c.name} mastered`, detail: `${Math.round(c.mastery)}% mastery on a ${c.weightage}-mark chapter.`, chapterId: c.chapterId, subjectId: c.subjectId });
  }
  if (habits && habits.revision === "daily") swot.strengths.push({ title: "Daily revision habit", detail: "Regular revision protects marks in earlier chapters." });
  if (habits && weeklyHours != null && weeklyHours >= 18) swot.strengths.push({ title: "Solid study hours", detail: `${weeklyHours} h of self-study a week.` });

  for (const s of subjects.filter((x) => x.isFocus).sort((a, b) => (a.score ?? 0) - (b.score ?? 0)).slice(0, 2)) {
    const r = s.reasons.find((x) => x.tone === "negative");
    swot.weaknesses.push({ title: `${s.shortName}: ${s.score != null ? `${Math.round(s.score)}%` : "no data"}`, detail: r ? `${r.title}. ${r.evidence}` : `${Math.round(s.gap)} points below target.`, subjectId: s.subjectId });
  }
  for (const c of priority.fix_first.slice(0, 2)) {
    swot.weaknesses.push({ title: c.name, detail: `${Math.round(c.mastery)}% mastery, about ${r1(c.marksAtRisk)} of ${c.weightage} board marks at risk.`, chapterId: c.chapterId, subjectId: c.subjectId });
  }

  const cheap = chapters
    .filter((c) => c.mastery >= 50 && c.mastery < 75 && c.weightage >= 4)
    .sort((a, b) => b.weightage * (80 - b.mastery) - a.weightage * (80 - a.mastery))
    .slice(0, 2);
  for (const c of cheap) {
    swot.opportunities.push({ title: `Quick gains in ${c.name}`, detail: `At ${Math.round(c.mastery)}%, reaching 80% adds about ${r1(c.weightage * (0.8 - c.mastery / 100))} marks for modest effort.`, chapterId: c.chapterId, subjectId: c.subjectId });
  }
  if (weeksLeft >= 4) swot.opportunities.push({ title: `${Math.floor(weeksLeft)} weeks to the boards`, detail: `Enough time to fix about ${Math.max(1, Math.floor(weeksLeft / 2))} fix-first chapters at one every two weeks.` });
  if (habits && !habits.resources.includes("sample_papers")) swot.opportunities.push({ title: "Start past papers", detail: "Not using sample or past papers yet. They build board-pattern familiarity fast." });

  for (const s of subjects.filter((x) => x.history.length >= 3 && x.trendPerExam <= -2)) {
    swot.threats.push({ title: `${s.shortName} is declining`, detail: `${r1(s.trendPerExam)} points per exam. If it continues, it falls a band by the boards.`, subjectId: s.subjectId });
  }
  if (priority.fix_first.length >= 3) {
    const marks = r1(priority.fix_first.reduce((n, c) => n + c.marksAtRisk, 0));
    swot.threats.push({ title: `${priority.fix_first.length} heavy chapters below 65% mastery`, detail: `About ${marks} board marks at risk if these aren't fixed before revision season.` });
  }
  const em = subjects.reduce((acc, s) => {
    for (const k of Object.keys(acc) as (keyof typeof acc)[]) acc[k] += s.errorMix[k];
    return acc;
  }, emptyMix());
  if (em.time_pressure >= 2) swot.threats.push({ title: "Time management under exam conditions", detail: `${em.time_pressure} questions lost to time. The 3-hour board paper will magnify this.` });
  if (habits?.examAnxiety && habits.examAnxiety >= 4) swot.threats.push({ title: "Exam-day anxiety", detail: "High nerves can cost 5–10% on the day without practice under timed conditions." });
  if (habits && weeklyHours != null && weeklyHours < 12 && status !== "on_track") swot.threats.push({ title: "Effort gap", detail: `${weeklyHours} h a week isn't enough to close a ${r1(target - current)}-point gap.` });
  if (habits?.phoneDistraction && habits.phoneDistraction >= 4) swot.threats.push({ title: "Distraction", detail: "Phone use during study cuts the value of every study hour." });

  /* 7 ─ Learning Capability Index ─────────────────────────────────── */
  const all = input.answers;
  const accAll = all.length ? (all.filter((a) => a.isCorrect).length / all.length) * 100 : current;
  const ho = all.filter((a) => HIGHER_ORDER.has(a.skill));
  const hoAcc = ho.length >= 3 ? (ho.filter((a) => a.isCorrect).length / ho.length) * 100 : accAll * 0.9;
  const answeredNonSkipped = all.filter((a) => a.isCorrect !== null);
  const ratio = answeredNonSkipped.length ? mean(answeredNonSkipped.map((a) => a.timeSpentSec / Math.max(1, a.expectedTimeSec))) : 1;
  const speed = clamp(100 - (ratio - 0.6) * 70);
  const withConf = all.filter((a) => a.confidence && a.isCorrect !== null);
  const calibrated = withConf.filter((a) => (a.confidence === "sure" && a.isCorrect) || (a.confidence !== "sure" && !a.isCorrect)).length;
  const calibration = withConf.length >= 5 ? (calibrated / withConf.length) * 100 : 60;
  const consistency = clamp(100 - stdev(scored.map((s) => s.score!)) * 3);
  const growth = clamp(55 + velocity * 18);
  const dims: CapabilityDimension[] = [
    { key: "accuracy", label: "Accuracy", score: Math.round(accAll), note: `${Math.round(accAll)}% of answers correct` },
    { key: "higher_order", label: "Application", score: Math.round(hoAcc), note: ho.length >= 3 ? `${Math.round(hoAcc)}% on apply/analyse questions` : "Estimated from overall accuracy" },
    { key: "speed", label: "Speed", score: Math.round(speed), note: `Uses about ${Math.round(ratio * 100)}% of the expected time` },
    { key: "calibration", label: "Self-awareness", score: Math.round(calibration), note: withConf.length >= 5 ? `Confidence matched the result ${Math.round(calibration)}% of the time` : "Not enough answers yet" },
    { key: "consistency", label: "Consistency", score: Math.round(consistency), note: "How evenly subjects are performing" },
    { key: "growth", label: "Growth", score: Math.round(growth), note: `${velocity >= 0 ? "+" : ""}${r1(velocity)} points a week` },
  ];
  const capabilityIndex = Math.round(mean(dims.map((d) => d.score)));

  const answered = input.answers.length;
  const coverage = {
    exams: input.exams.length,
    answered,
    hasHabits: !!habits,
    confidence: (answered >= 15 && input.exams.length >= 2 ? "high" : answered >= 8 || input.exams.length >= 2 ? "medium" : "low") as "low" | "medium" | "high",
  };

  return {
    version: 1,
    generatedAt: now.toISOString(),
    coverage,
    overall: {
      current: r1(current),
      predicted: r1(predicted),
      target,
      gap: r1(target - predicted),
      grade: gradeOf(current),
      predictedGrade: gradeOf(predicted),
      level: levelOf(current),
      velocityPerWeek: r1(velocity),
      requiredPerWeek: r1(requiredPerWeek),
      weeksLeft: r1(weeksLeft),
      status,
      effortEnough,
      headline,
      explanation,
    },
    subjects,
    chapters,
    marksAtRisk,
    priority,
    swot: {
      strengths: swot.strengths.slice(0, 4),
      weaknesses: swot.weaknesses.slice(0, 4),
      opportunities: swot.opportunities.slice(0, 4),
      threats: swot.threats.slice(0, 4),
    },
    capability: { index: capabilityIndex, dimensions: dims },
    errorProfile: em,
    habitFlags,
  };
}

function lower(s: string) {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

export type { SwotItem };
