import { FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/primitives";
import { SubjectDot } from "@/features/curriculum/subject-meta";
import { cn, formatDate, round } from "@/lib/utils";
import { EXAM_TYPE_LABEL, type ExamWithResults } from "../queries";

function bandClass(pct: number, weak: number, strong: number) {
  return pct >= strong ? "text-strong-ink" : pct >= weak ? "text-average-ink" : "text-weak-ink";
}

export function ExamHistory({
  exams,
  weakBelow,
  strongFrom,
  dense,
}: {
  exams: ExamWithResults[];
  weakBelow: number;
  strongFrom: number;
  dense?: boolean;
}) {
  if (!exams.length) {
    return (
      <EmptyState
        icon={<FileText />}
        title="No exams recorded yet"
        description="Unit tests, half-yearly and pre-board marks build the progress timeline."
      />
    );
  }
  return (
    <ol className="relative space-y-3">
      {exams.map((e, i) => {
        const prev = exams[i + 1];
        const delta = prev?.average != null && e.average != null ? e.average - prev.average : null;
        return (
          <li key={e.id} className={cn("rounded-2xl border border-border bg-card p-4", dense ? "shadow-xs" : "shadow-card")}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-[14px] font-semibold">{e.name}</div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                  <Badge size="sm" tone="neutral">
                    {EXAM_TYPE_LABEL[e.type] ?? e.type}
                  </Badge>
                  {formatDate(e.heldOn)}
                </div>
              </div>
              {e.average != null && (
                <div className="text-right">
                  <div className={cn("text-lg font-semibold tabular", bandClass(e.average, weakBelow, strongFrom))}>
                    {round(e.average)}%
                  </div>
                  {delta != null && (
                    <div className={cn("text-[11px] font-medium tabular", delta >= 0 ? "text-strong-ink" : "text-weak-ink")}>
                      {delta >= 0 ? "▲" : "▼"} {Math.abs(round(delta, 1))} vs previous
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
              {e.results.map((r) => (
                <div key={r.subjectId} className="flex items-center gap-2 text-[13px]">
                  <SubjectDot slot={r.colorSlot} />
                  <span className="flex-1 truncate text-muted-foreground">{r.shortName}</span>
                  <span className={cn("font-medium tabular", bandClass(r.pct, weakBelow, strongFrom))}>
                    {round(r.marksObtained, 1)}/{round(r.maxMarks)}
                  </span>
                </div>
              ))}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
