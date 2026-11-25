import type { Band, Difficulty, EngineCurriculum, Skill } from "./types";

/* Personalised test generator (M05). Pure + deterministic for a given seed.
   Allocation = board weightage × (uncertainty or weakness), difficulty aimed at
   the student's current level, skills mixed, recently-seen questions avoided. */

export type BankItem = {
  id: string;
  subjectId: string;
  chapterId: string;
  difficulty: Difficulty;
  skill: Skill;
  expectedTimeSec: number;
  pyqYears: number[];
};

export type GeneratorInput = {
  kind: "diagnostic" | "practice" | "chapter";
  subjectIds: string[];
  questionCount: number;
  curriculum: EngineCurriculum;
  bank: BankItem[];
  /** Chapter mastery 0–100 from the latest analysis (undefined = never assessed). */
  mastery: Record<string, number | undefined>;
  /** Subject score 0–100 (undefined = no evidence yet). */
  subjectLevel: Record<string, number | undefined>;
  selfRatings: Record<string, Band | null | undefined>;
  recentlySeen: string[];
  focusChapterIds?: string[];
  weakBelow?: number;
  seed: string;
};

export type GeneratorOutput = {
  questionIds: string[];
  durationMin: number;
  personalisation: {
    summary: string;
    lines: { subjectId: string; chapterId?: string; label: string; count: number; why: string }[];
  };
};

const DIFF_RANK: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };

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

function weightedPick<T>(items: T[], weight: (t: T) => number, rand: () => number): T | undefined {
  const ws = items.map((i) => Math.max(0, weight(i)));
  const total = ws.reduce((a, b) => a + b, 0);
  if (total <= 0) return items[0];
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) {
    r -= ws[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

export function difficultyMix(level: number | undefined, weakBelow = 60): Record<Difficulty, number> {
  if (level == null) return { easy: 0.3, medium: 0.45, hard: 0.25 };
  if (level < weakBelow) return { easy: 0.45, medium: 0.4, hard: 0.15 };
  if (level < 80) return { easy: 0.25, medium: 0.5, hard: 0.25 };
  return { easy: 0.12, medium: 0.43, hard: 0.45 };
}

/** Allocate `total` across keys proportionally to weights with a per-key floor (largest remainder). */
export function allocate(weights: Record<string, number>, total: number, floor = 0, caps: Record<string, number> = {}) {
  const keys = Object.keys(weights).filter((k) => (caps[k] ?? Infinity) > 0);
  const out: Record<string, number> = Object.fromEntries(keys.map((k) => [k, 0]));
  if (!keys.length || total <= 0) return out;
  let remaining = total;
  for (const k of keys) {
    const f = Math.min(floor, caps[k] ?? Infinity, Math.floor(total / keys.length));
    out[k] = f;
    remaining -= f;
  }
  const sumW = keys.reduce((s, k) => s + Math.max(0, weights[k]), 0) || 1;
  const raw = keys.map((k) => ({ k, v: (Math.max(0, weights[k]) / sumW) * remaining }));
  for (const r of raw) out[r.k] += Math.floor(r.v);
  let left = total - Object.values(out).reduce((a, b) => a + b, 0);
  raw.sort((a, b) => (b.v % 1) - (a.v % 1));
  let i = 0;
  while (left > 0 && i < raw.length * 4) {
    const k = raw[i % raw.length].k;
    if (out[k] < (caps[k] ?? Infinity)) {
      out[k]++;
      left--;
    }
    i++;
  }
  // Respect caps by moving overflow to others.
  for (const k of keys) {
    const cap = caps[k] ?? Infinity;
    if (out[k] > cap) {
      let overflow = out[k] - cap;
      out[k] = cap;
      for (const o of keys) {
        if (overflow <= 0) break;
        const room = (caps[o] ?? Infinity) - out[o];
        const add = Math.min(room, overflow);
        if (add > 0) {
          out[o] += add;
          overflow -= add;
        }
      }
    }
  }
  return out;
}

export function generateTest(input: GeneratorInput): GeneratorOutput {
  const rand = prng(input.seed);
  const weakBelow = input.weakBelow ?? 60;
  const seen = new Set(input.recentlySeen);
  const subjects = input.curriculum.filter((s) => input.subjectIds.includes(s.id));
  const bankBySubject = new Map<string, BankItem[]>();
  for (const q of input.bank) {
    if (!input.subjectIds.includes(q.subjectId)) continue;
    if (input.focusChapterIds?.length && !input.focusChapterIds.includes(q.chapterId)) continue;
    bankBySubject.set(q.subjectId, [...(bankBySubject.get(q.subjectId) ?? []), q]);
  }

  // 1 ─ subject allocation
  const subjectWeights: Record<string, number> = {};
  const subjectWhy: Record<string, string> = {};
  for (const s of subjects) {
    const level = input.subjectLevel[s.id];
    const rating = input.selfRatings[s.id];
    let w = 1;
    const why: string[] = [];
    if (level == null) {
      w += 0.35;
      why.push("no test evidence yet");
    } else if (level < weakBelow) {
      w += 0.6;
      why.push(`current level ${Math.round(level)}% is in the weak band`);
    } else if (level < 80) {
      w += 0.25;
      why.push(`room to grow from ${Math.round(level)}%`);
    } else why.push(`strong at ${Math.round(level)}%, so checking you're ready for harder questions`);
    if (rating === "weak") {
      w += 0.4;
      why.push("you rated it as a struggle");
    }
    if (input.kind === "practice" && level != null) {
      const risk = s.chapters.reduce((sum, c) => sum + c.boardWeightage * (1 - (input.mastery[c.id] ?? level) / 100), 0);
      w = 0.4 + risk / 20;
    }
    subjectWeights[s.id] = w;
    subjectWhy[s.id] = why.join("; ");
  }
  const caps = Object.fromEntries(subjects.map((s) => [s.id, (bankBySubject.get(s.id) ?? []).length]));
  const perSubject = allocate(subjectWeights, input.questionCount, input.kind === "diagnostic" ? 2 : 0, caps);

  const picked: BankItem[] = [];
  const lines: GeneratorOutput["personalisation"]["lines"] = [];

  for (const s of subjects) {
    const n = perSubject[s.id] ?? 0;
    if (!n) continue;
    const pool = (bankBySubject.get(s.id) ?? []).slice();
    const level = input.subjectLevel[s.id];
    const mix = difficultyMix(level, weakBelow);
    const chapterById = new Map(s.chapters.map((c) => [c.id, c]));
    const chapterPriority = (chapterId: string) => {
      const c = chapterById.get(chapterId);
      if (!c) return 0.1;
      const m = input.mastery[chapterId];
      const factor = m == null ? 1 : 1 - m / 100 + 0.15;
      return Math.max(0.5, c.boardWeightage) * factor;
    };

    const chapterCounts = new Map<string, number>();
    const skillCounts = new Map<Skill, number>();
    const diffCounts: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0 };

    for (let i = 0; i < n && pool.length; i++) {
      // Which difficulty is most under-represented relative to the target mix?
      const wantDiff = (Object.keys(mix) as Difficulty[]).sort(
        (a, b) => diffCounts[a] / (i + 1) - mix[a] - (diffCounts[b] / (i + 1) - mix[b]),
      )[0];
      const q = weightedPick(
        pool,
        (q) => {
          const repeats = chapterCounts.get(q.chapterId) ?? 0;
          let w = chapterPriority(q.chapterId) / (1 + repeats * 1.6);
          w *= q.difficulty === wantDiff ? 1.8 : Math.abs(DIFF_RANK[q.difficulty] - DIFF_RANK[wantDiff]) === 1 ? 0.8 : 0.35;
          w *= 1 / (1 + (skillCounts.get(q.skill) ?? 0) * 0.35);
          w *= seen.has(q.id) ? 0.08 : 1;
          w *= 1 + Math.min(q.pyqYears.length, 4) * 0.08;
          return w;
        },
        rand,
      )!;
      pool.splice(pool.indexOf(q), 1);
      picked.push(q);
      chapterCounts.set(q.chapterId, (chapterCounts.get(q.chapterId) ?? 0) + 1);
      skillCounts.set(q.skill, (skillCounts.get(q.skill) ?? 0) + 1);
      diffCounts[q.difficulty]++;
    }

    const got = [...chapterCounts.values()].reduce((a, b) => a + b, 0);
    lines.push({ subjectId: s.id, label: s.shortName, count: got, why: capitalise(subjectWhy[s.id] || "core coverage") });
    for (const [chapterId, count] of [...chapterCounts.entries()].sort((a, b) => b[1] - a[1])) {
      const c = chapterById.get(chapterId)!;
      if (count < 2 && input.kind === "diagnostic") continue;
      const m = input.mastery[chapterId];
      lines.push({
        subjectId: s.id,
        chapterId,
        label: c.name,
        count,
        why:
          m == null
            ? `${c.boardWeightage} board marks, not assessed yet`
            : `${c.boardWeightage} board marks, current mastery ${Math.round(m)}%`,
      });
    }
  }

  // Order: warm-up first (easy → hard), subjects interleaved.
  const ordered = picked
    .map((q) => ({ q, k: DIFF_RANK[q.difficulty] * 10 + rand() * 9 }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.q);

  const totalSec = ordered.reduce((s, q) => s + q.expectedTimeSec, 0) * 1.15;
  const durationMin = Math.max(5, Math.ceil(totalSec / 60 / 5) * 5);

  const focus = lines
    .filter((l) => l.chapterId)
    .slice(0, 2)
    .map((l) => l.label);
  const summary =
    input.kind === "diagnostic"
      ? `${ordered.length} questions across ${lines.filter((l) => !l.chapterId).length} subjects. More questions where marks are heavy and we know least about you.`
      : `${ordered.length} questions aimed at your highest-risk chapters${focus.length ? `: ${focus.join(", ")}` : ""}.`;

  return { questionIds: ordered.map((q) => q.id), durationMin, personalisation: { summary, lines } };
}

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
