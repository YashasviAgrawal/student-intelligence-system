import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Tip } from "@/components/ui/menu";
import { SubjectIcon, subjectColor } from "@/features/curriculum/subject-meta";
import type { AnalysisReport } from "@/lib/engine/types";
import { cn, formatDate, round, signed } from "@/lib/utils";
import type { compareReports } from "../compare";

export function DeltaChip({ value, suffix = " pts" }: { value: number; suffix?: string }) {
  const v = round(value, 1);
  const Icon = v > 0 ? ArrowUpRight : v < 0 ? ArrowDownRight : Minus;
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-[12px] font-semibold tabular", v > 0 ? "text-strong-ink" : v < 0 ? "text-weak-ink" : "text-muted-foreground")}>
      <Icon className="size-3.5" />
      {signed(v)}
      {suffix}
    </span>
  );
}

export function ChangesCard({ diff, since }: { diff: NonNullable<ReturnType<typeof compareReports>>; since: Date }) {
  return (
    <div>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl bg-muted/60 p-3">
          <div className="text-[11.5px] text-muted-foreground">Current level</div>
          <DeltaChip value={diff.overallDelta} />
        </div>
        <div className="rounded-2xl bg-muted/60 p-3">
          <div className="text-[11.5px] text-muted-foreground">Predicted board %</div>
          <DeltaChip value={diff.predictedDelta} />
        </div>
      </div>
      <ul className="mt-3 divide-y divide-border">
        {diff.subjects.map((s) => (
          <li key={s.subjectId} className="flex items-center gap-3 py-2.5">
            <SubjectIcon code={s.code} slot={s.colorSlot} size={26} />
            <span className="flex-1 text-[13.5px] font-medium">{s.shortName}</span>
            <span className="text-[12px] tabular text-muted-foreground">
              {s.from != null ? Math.round(s.from) : "–"} → {s.to != null ? Math.round(s.to) : "–"}%
            </span>
            <span className="w-16 text-right">
              <DeltaChip value={s.delta} suffix="" />
            </span>
          </li>
        ))}
      </ul>
      {(diff.improved.length > 0 || diff.declined.length > 0) && (
        <div className="mt-3 grid gap-2.5">
          {diff.improved.length > 0 && (
            <div className="rounded-2xl bg-strong-soft/60 p-3 text-[12.5px]">
              <div className="mb-1 font-semibold text-strong-ink">Chapters that improved</div>
              {diff.improved.map((c) => (
                <div key={c.chapterId} className="flex justify-between gap-2">
                  <span className="truncate">{c.name}</span>
                  <span className="tabular text-strong-ink">{signed(round(c.delta))}</span>
                </div>
              ))}
            </div>
          )}
          {diff.declined.length > 0 && (
            <div className="rounded-2xl bg-weak-soft/60 p-3 text-[12.5px]">
              <div className="mb-1 font-semibold text-weak-ink">Chapters that slipped</div>
              {diff.declined.map((c) => (
                <div key={c.chapterId} className="flex justify-between gap-2">
                  <span className="truncate">{c.name}</span>
                  <span className="tabular text-weak-ink">{signed(round(c.delta))}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <p className="mt-3 text-[11.5px] text-muted-foreground">Compared with your analysis on {formatDate(since, true)}.</p>
    </div>
  );
}

/** Chapter mastery map: one row per subject, one cell per chapter (status colours + legend). */
export function MasteryMap({ report }: { report: AnalysisReport }) {
  return (
    <div>
      <div className="space-y-3">
        {report.subjects.map((s) => {
          const chs = report.chapters.filter((c) => c.subjectId === s.subjectId);
          return (
            <div key={s.subjectId} className="flex items-center gap-3">
              <span className="flex w-16 shrink-0 items-center gap-1.5 text-[12px] font-medium">
                <span className="size-1.5 rounded-full" style={{ background: subjectColor(s.colorSlot) }} />
                {s.shortName}
              </span>
              <div className="flex flex-1 flex-wrap gap-[3px]">
                {chs.map((c) => (
                  <Tip key={c.chapterId} content={`${c.name}: ${Math.round(c.mastery)}%${c.estimated ? " (estimated)" : ""} · ${c.weightage} marks`}>
                    <span
                      tabIndex={0}
                      className={cn(
                        "h-5 min-w-5 flex-1 rounded-[5px] transition hover:scale-110",
                        c.band === "strong" ? "bg-strong" : c.band === "average" ? "bg-average" : "bg-weak",
                        c.estimated && "opacity-35",
                      )}
                      style={{ flexGrow: Math.max(1, c.weightage / 4) }}
                      aria-label={`${c.name} ${Math.round(c.mastery)}%`}
                    />
                  </Tip>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-strong" /> Strong</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-average" /> Average</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-weak" /> Weak</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-border-strong opacity-50" /> Not tested yet</span>
        <span>Wider cell = more board marks</span>
      </div>
    </div>
  );
}

export function ConsistencyBars({ weeks }: { weeks: { weekStart: string; total: number; done: number; rate: number }[] }) {
  return (
    <div>
      <div className="flex h-28 items-end gap-2">
        {weeks.map((w, i) => (
          <Tip key={w.weekStart} content={`Week of ${formatDate(w.weekStart, true)}: ${w.done}/${w.total} tasks`}>
            <div className="flex h-full flex-1 flex-col items-center justify-end gap-1.5" tabIndex={0}>
              <span className="text-[11px] font-medium tabular text-muted-foreground">{Math.round(w.rate * 100)}%</span>
              <div
                className={cn("w-full max-w-6 rounded-t-[4px]", i === weeks.length - 1 ? "bg-primary/45" : w.rate >= 0.6 ? "bg-primary" : "bg-border-strong")}
                style={{ height: `${Math.max(4, w.rate * 100)}%` }}
              />
            </div>
          </Tip>
        ))}
      </div>
      <div className="mt-1.5 flex gap-2 text-center text-[10.5px] text-muted-foreground">
        {weeks.map((w, i) => (
          <span key={w.weekStart} className="flex-1">
            {i === weeks.length - 1 ? "Now" : formatDate(w.weekStart, true)}
          </span>
        ))}
      </div>
    </div>
  );
}
