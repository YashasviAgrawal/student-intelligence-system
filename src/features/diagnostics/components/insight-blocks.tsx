import { ArrowDownRight, ArrowUpRight, CheckCircle2, CircleAlert, Gauge, ShieldAlert, Sparkle, Target, TrendingUp, TriangleAlert } from "lucide-react";
import { Ring } from "@/components/charts/ring";
import { Sparkline } from "@/components/charts/sparkline";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/primitives";
import { SubjectIcon, subjectColor } from "@/features/curriculum/subject-meta";
import type { AnalysisReport, ChapterInsight, Reason, SubjectInsight } from "@/lib/engine/types";
import { cn, round, signed } from "@/lib/utils";
import { QUADRANT_META } from "../labels";
import { BandPill, VERDICT } from "./verdict-pill";

/* ── Verdict hero: "Where am I, am I on track, is my effort enough?" ── */
export function VerdictHero({ report, compact }: { report: AnalysisReport; compact?: boolean }) {
  const o = report.overall;
  const v = VERDICT[o.status];
  return (
    <section className={cn("surface-aurora relative overflow-hidden shadow-pop", compact ? "rounded-2xl p-5" : "rounded-[28px] p-5")}>
      <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:20px_20px]" />
      <div className="relative flex items-center justify-between">
        <Badge tone="ink" size="sm">
          <Sparkle /> {o.level} · {o.grade}
        </Badge>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-xs font-medium ring-1 ring-inset ring-white/15">
          <span className={cn("size-1.5 rounded-full", o.status === "on_track" ? "bg-strong" : o.status === "at_risk" ? "bg-average" : "bg-weak")} />
          {v.label}
        </span>
      </div>
      <div className="relative mt-4 flex items-center gap-5">
        <Ring value={o.predicted} target={o.target} size={compact ? 108 : 120} stroke={10} tone="white" track="rgb(255 255 255 / 0.14)" targetColor="#fbb315" label={`Predicted ${o.predicted}%, target ${o.target}%`}>
          <div>
            <div className="text-[28px] font-semibold leading-none tracking-[-0.04em] tabular">{Math.round(o.predicted)}%</div>
            <div className="mt-1 text-[10.5px] uppercase tracking-[0.08em] text-ink-muted">predicted</div>
          </div>
        </Ring>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[26px] leading-[1.08]">{o.headline}</h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-muted">Target {o.target}% · grade {o.predictedGrade} forecast</p>
        </div>
      </div>
      <div className="relative mt-5 grid grid-cols-3 gap-2">
        <HeroStat label="Now" value={`${Math.round(o.current)}%`} />
        <HeroStat label="Pace" value={`${signed(o.velocityPerWeek)}/wk`} />
        <HeroStat label="Boards in" value={`${Math.floor(o.weeksLeft)} wks`} />
      </div>
      <div className="relative mt-3 flex items-start gap-2 rounded-2xl bg-white/[0.07] px-3.5 py-3 text-[12.5px] leading-relaxed ring-1 ring-inset ring-white/10">
        {o.effortEnough ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-strong" /> : <TriangleAlert className="mt-0.5 size-4 shrink-0 text-average" />}
        <span>
          <span className="font-semibold">{o.effortEnough ? "Your current effort is enough." : "Current effort isn't enough yet."}</span>{" "}
          <span className="text-ink-muted">{o.explanation}</span>
        </span>
      </div>
    </section>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/[0.07] px-3 py-2.5 ring-1 ring-inset ring-white/10">
      <div className="text-[10.5px] uppercase tracking-[0.08em] text-ink-muted">{label}</div>
      <div className="mt-0.5 text-[15px] font-semibold tabular">{value}</div>
    </div>
  );
}

/* ── Subject chips row (home) ───────────────────────────────────── */
export function SubjectStrip({ subjects }: { subjects: SubjectInsight[] }) {
  return (
    <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-1 no-scrollbar">
      {subjects.map((s) => (
        <div key={s.subjectId} className="w-[150px] shrink-0 snap-start rounded-[22px] border border-border bg-card p-3.5 shadow-card">
          <div className="flex items-center justify-between">
            <SubjectIcon code={s.code} slot={s.colorSlot} size={30} />
            <BandPill band={s.band} />
          </div>
          <div className="mt-3 text-[13px] font-medium text-muted-foreground">{s.shortName}</div>
          <div className="flex items-end justify-between">
            <span className="text-[24px] font-semibold leading-tight tracking-[-0.03em] tabular">{s.score != null ? Math.round(s.score) : "–"}%</span>
            <Sparkline values={s.history.map((h) => h.pct)} width={56} height={24} color={subjectColor(s.colorSlot)} />
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground">target {s.target}%</div>
        </div>
      ))}
    </div>
  );
}

/* ── Reasons ────────────────────────────────────────────────────── */
export function ReasonList({ reasons, limit = 4, dense }: { reasons: Reason[]; limit?: number; dense?: boolean }) {
  if (!reasons.length) return <p className="text-[13px] text-muted-foreground">Not enough evidence yet. A test in this subject will tell us more.</p>;
  return (
    <ul className={cn("space-y-2", dense && "space-y-1.5")}>
      {reasons.slice(0, limit).map((r, i) => (
        <li key={i} className={cn("flex gap-2.5 rounded-xl px-3 py-2.5", r.tone === "negative" ? "bg-weak-soft/60" : "bg-strong-soft/60")}>
          {r.tone === "negative" ? <CircleAlert className="mt-0.5 size-4 shrink-0 text-weak-ink" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-strong-ink" />}
          <div className="min-w-0">
            <div className="text-[13.5px] font-medium">{r.title}</div>
            <div className="text-[12.5px] leading-relaxed text-muted-foreground">{r.evidence}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function SubjectInsightCard({ s, chapters }: { s: SubjectInsight; chapters: ChapterInsight[] }) {
  const mine = chapters.filter((c) => c.subjectId === s.subjectId).sort((a, b) => a.mastery - b.mastery);
  const negatives = s.reasons.filter((r) => r.tone === "negative");
  const positives = s.reasons.filter((r) => r.tone === "positive");
  return (
    <article className="rounded-[22px] border border-border bg-card p-4 shadow-card">
      <header className="flex items-center gap-3">
        <SubjectIcon code={s.code} slot={s.colorSlot} size={40} />
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold">{s.shortName}</h3>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
            <BandPill band={s.band} />
            {s.trendPerExam !== 0 && (
              <span className={cn("flex items-center gap-0.5", s.trendPerExam > 0 ? "text-strong-ink" : "text-weak-ink")}>
                {s.trendPerExam > 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                {signed(s.trendPerExam)} per exam
              </span>
            )}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[22px] font-semibold leading-none tracking-[-0.03em] tabular">{s.score != null ? Math.round(s.score) : "–"}%</div>
          <div className="mt-1 text-[11px] text-muted-foreground">target {s.target}%</div>
        </div>
      </header>
      <ProgressBar value={s.score ?? 0} marker={s.target} tone={s.band ?? "neutral"} className="mt-4" height={7} label={`${s.shortName} score`} />

      {s.selfAwareness && s.selfAwareness !== "accurate" && (
        <p className="mt-3 rounded-xl border border-dashed border-border px-3 py-2 text-[12.5px] text-muted-foreground">
          {s.selfAwareness === "overconfident" ? "You feel stronger here than your results show." : "You're better at this than you think. Trust it."}
        </p>
      )}

      {negatives.length > 0 && (
        <div className="mt-4">
          <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-faint-foreground">Why it's {s.band === "weak" ? "weak" : "held back"}</h4>
          <ReasonList reasons={negatives} limit={3} />
        </div>
      )}
      {positives.length > 0 && (
        <div className="mt-4">
          <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-faint-foreground">What's working</h4>
          <ReasonList reasons={positives} limit={2} />
        </div>
      )}

      <div className="mt-4 border-t border-border pt-3">
        <h4 className="mb-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-faint-foreground">Weakest chapters</h4>
        <ul className="space-y-2">
          {mine.slice(0, 3).map((c) => (
            <li key={c.chapterId} className="flex items-center gap-3 text-[13px]">
              <span className="min-w-0 flex-1 truncate">{c.name}</span>
              <span className="w-20">
                <ProgressBar value={c.mastery} tone={c.band} height={5} />
              </span>
              <span className="w-10 text-right text-xs font-medium tabular text-muted-foreground">{Math.round(c.mastery)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

/* ── Board intelligence ─────────────────────────────────────────── */
export function MarksAtRisk({ items, limit = 5 }: { items: ChapterInsight[]; limit?: number }) {
  const max = Math.max(...items.map((c) => c.marksAtRisk), 1);
  return (
    <ol className="space-y-3">
      {items.slice(0, limit).map((c, i) => (
        <li key={c.chapterId} className="flex items-center gap-3">
          <span className="w-4 text-xs tabular text-faint-foreground">{i + 1}</span>
          <SubjectIcon code={c.subjectCode} slot={c.colorSlot} size={28} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-[13.5px] font-medium">{c.name}</span>
              <span className="shrink-0 text-[13px] font-semibold tabular text-weak-ink">−{round(c.marksAtRisk, 1)}</span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1.5 flex-1 rounded-full bg-muted">
                <div className="h-full rounded-full bg-weak/80" style={{ width: `${(c.marksAtRisk / max) * 100}%` }} />
              </div>
              <span className="text-[11px] text-muted-foreground tabular">
                {Math.round(c.mastery)}% of {c.weightage}m
              </span>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function PriorityMatrix({ priority, perQuadrant = 4 }: { priority: AnalysisReport["priority"]; perQuadrant?: number }) {
  const order = ["fix_first", "protect", "quick_wins", "maintain"] as const;
  const ring = { fix_first: "border-weak/35 bg-weak-soft/50", protect: "border-strong/30 bg-strong-soft/40", quick_wins: "border-average/40 bg-average-soft/50", maintain: "border-border bg-muted/40" };
  return (
    <div>
      <div className="mb-2 flex justify-between px-1 text-[10.5px] font-medium uppercase tracking-[0.08em] text-faint-foreground">
        <span>Low mastery</span>
        <span>High mastery</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {order.map((q) => {
          const meta = QUADRANT_META[q];
          const items = priority[q];
          return (
            <div key={q} className={cn("min-h-36 rounded-2xl border p-3", ring[q])}>
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold">{meta.label}</span>
                <span className="text-[11px] font-medium tabular text-muted-foreground">{items.length}</span>
              </div>
              <div className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{meta.hint}</div>
              <ul className="mt-2.5 space-y-1">
                {items.slice(0, perQuadrant).map((c) => (
                  <li key={c.chapterId} className="flex items-center gap-1.5 text-[12px]">
                    <span className="size-1.5 shrink-0 rounded-full" style={{ background: subjectColor(c.colorSlot) }} />
                    <span className="truncate">{c.name}</span>
                  </li>
                ))}
                {items.length > perQuadrant && <li className="text-[11px] text-muted-foreground">+{items.length - perQuadrant} more</li>}
              </ul>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between px-1 text-[10.5px] text-faint-foreground">
        <span>↑ Heavy chapters (top row)</span>
        <span>Lighter chapters (bottom row) ↓</span>
      </div>
    </div>
  );
}

/* ── SWOT ───────────────────────────────────────────────────────── */
export function SwotGrid({ swot, columns = 1 }: { swot: AnalysisReport["swot"]; columns?: 1 | 2 }) {
  const blocks = [
    { key: "strengths", title: "Strengths", sub: "What's working now", icon: TrendingUp, cls: "text-strong-ink bg-strong-soft" },
    { key: "weaknesses", title: "Weaknesses", sub: "Current problems", icon: CircleAlert, cls: "text-weak-ink bg-weak-soft" },
    { key: "opportunities", title: "Opportunities", sub: "Cheap marks available", icon: Target, cls: "text-info-ink bg-info-soft" },
    { key: "threats", title: "Threats", sub: "Problems likely later", icon: ShieldAlert, cls: "text-average-ink bg-average-soft" },
  ] as const;
  return (
    <div className={cn("grid gap-3", columns === 2 && "md:grid-cols-2")}>
      {blocks.map((b) => (
        <section key={b.key} className="rounded-[22px] border border-border bg-card p-4 shadow-card">
          <header className="mb-3 flex items-center gap-2.5">
            <span className={cn("grid size-8 place-items-center rounded-xl", b.cls)}>
              <b.icon className="size-4" />
            </span>
            <div>
              <h3 className="text-[14px] font-semibold">{b.title}</h3>
              <p className="text-[11.5px] text-muted-foreground">{b.sub}</p>
            </div>
          </header>
          {swot[b.key].length ? (
            <ul className="space-y-2.5">
              {swot[b.key].map((it, i) => (
                <li key={i} className="border-l-2 border-border pl-3">
                  <div className="text-[13.5px] font-medium">{it.title}</div>
                  <div className="text-[12.5px] leading-relaxed text-muted-foreground">{it.detail}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[12.5px] text-muted-foreground">Nothing notable yet.</p>
          )}
        </section>
      ))}
    </div>
  );
}

/* ── Effort check ───────────────────────────────────────────────── */
export function EffortCheck({ report }: { report: AnalysisReport }) {
  const o = report.overall;
  const need = Math.max(0, o.requiredPerWeek);
  const have = Math.max(0, o.velocityPerWeek);
  const max = Math.max(need, have, 0.5) * 1.15;
  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1.5 flex justify-between text-[12.5px]">
          <span className="text-muted-foreground">Pace needed for {o.target}%</span>
          <span className="font-semibold tabular">+{round(need, 1)} pts/wk</span>
        </div>
        <div className="h-2.5 rounded-full bg-muted">
          <div className="h-full rounded-full bg-foreground/70" style={{ width: `${(need / max) * 100}%` }} />
        </div>
      </div>
      <div>
        <div className="mb-1.5 flex justify-between text-[12.5px]">
          <span className="text-muted-foreground">Your current pace</span>
          <span className={cn("font-semibold tabular", o.effortEnough ? "text-strong-ink" : "text-weak-ink")}>{signed(o.velocityPerWeek)} pts/wk</span>
        </div>
        <div className="h-2.5 rounded-full bg-muted">
          <div className={cn("h-full rounded-full", o.effortEnough ? "bg-strong" : "bg-weak")} style={{ width: `${(have / max) * 100}%` }} />
        </div>
      </div>
      <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-muted-foreground">
        <Gauge className="mt-0.5 size-3.5 shrink-0" />
        {o.effortEnough
          ? "Keep this rhythm. Your weekly plan protects it."
          : `Close the gap by fixing high-weight chapters first: each one is worth ${round(report.priority.fix_first[0]?.marksAtRisk ?? 2, 1)}+ marks.`}
      </p>
    </div>
  );
}
