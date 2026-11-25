import { BookMarked, Compass, Lightbulb, MessageSquareQuote } from "lucide-react";
import { Ring } from "@/components/charts/ring";
import type { AnalysisReport } from "@/lib/engine/types";
import type { PlanTarget, Recommendation } from "@/lib/engine/plan-generator";
import { cn, formatDate } from "@/lib/utils";

/** Live progress toward each weekly target, using the latest analysis. */
export function targetProgress(t: PlanTarget, report: AnalysisReport | null | undefined) {
  if (!report) return { now: t.from, pct: 0 };
  const now = t.chapterId
    ? (report.chapters.find((c) => c.chapterId === t.chapterId)?.mastery ?? t.from)
    : (report.subjects.find((s) => s.subjectId === t.subjectId)?.score ?? t.from);
  const rounded = Math.round(now);
  const pct = t.to === t.from ? 1 : Math.max(0, Math.min(1, (rounded - t.from) / (t.to - t.from)));
  return { now: rounded, pct };
}

export function TargetList({ targets, report }: { targets: PlanTarget[]; report: AnalysisReport | null | undefined }) {
  return (
    <ul className="space-y-2.5">
      {targets.map((t) => {
        const p = targetProgress(t, report);
        const hit = p.pct >= 1;
        return (
          <li key={t.id} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-xs">
            <Ring value={p.pct * 100} size={42} stroke={5} tone={hit ? "strong" : "primary"}>
              <span className="text-[10.5px] font-semibold tabular">{Math.round(p.pct * 100)}%</span>
            </Ring>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13.5px] font-medium">{t.label}</div>
              <div className="text-[12px] text-muted-foreground tabular">
                {t.from}% → <span className="font-semibold text-foreground">{t.to}%</span> · now {p.now}%
              </div>
            </div>
            {hit && <span className="rounded-full bg-strong-soft px-2 py-0.5 text-[11px] font-medium text-strong-ink">Hit</span>}
          </li>
        );
      })}
    </ul>
  );
}

export function Recommendations({ recs, columns = 1 }: { recs: { habits: Recommendation[]; resources: Recommendation[]; strategy: Recommendation[] }; columns?: 1 | 3 }) {
  const blocks = [
    { key: "habits", title: "Study habits", icon: Lightbulb, cls: "bg-average-soft text-average-ink" },
    { key: "resources", title: "Resources", icon: BookMarked, cls: "bg-info-soft text-info-ink" },
    { key: "strategy", title: "Strategy", icon: Compass, cls: "bg-primary-soft text-primary-soft-foreground" },
  ] as const;
  return (
    <div className={cn("grid gap-3", columns === 3 && "lg:grid-cols-3")}>
      {blocks.map((b) => (
        <section key={b.key} className="rounded-[22px] border border-border bg-card p-4 shadow-card">
          <header className="mb-3 flex items-center gap-2.5">
            <span className={cn("grid size-8 place-items-center rounded-xl", b.cls)}>
              <b.icon className="size-4" />
            </span>
            <h3 className="text-[14px] font-semibold">{b.title}</h3>
          </header>
          <ul className="space-y-3">
            {recs[b.key].map((r, i) => (
              <li key={i}>
                <div className="text-[13.5px] font-medium">{r.title}</div>
                <div className="text-[12.5px] leading-relaxed text-muted-foreground">{r.detail}</div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function MentorNoteCard({ note, mentorName, at }: { note: string; mentorName?: string | null; at?: Date | null }) {
  return (
    <section className="rounded-[22px] border border-primary/20 bg-primary-soft/60 p-4">
      <div className="flex items-center gap-2 text-[12.5px] font-semibold text-primary-soft-foreground">
        <MessageSquareQuote className="size-4" /> {mentorName ? `${mentorName} reviewed your plan` : "Mentor note"}
        {at && <span className="font-normal opacity-70">· {formatDate(at, true)}</span>}
      </div>
      <p className="mt-1.5 text-[13.5px] leading-relaxed">{note}</p>
    </section>
  );
}
