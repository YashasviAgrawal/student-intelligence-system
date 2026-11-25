import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Sparkline } from "@/components/charts/sparkline";
import { Avatar } from "@/components/ui/primitives";
import { VerdictPill } from "@/features/diagnostics/components/verdict-pill";
import { cn } from "@/lib/utils";
import type { RosterRow } from "../queries";

export function RosterCard({ r, href, showAlert = true }: { r: RosterRow; href: string; showAlert?: boolean }) {
  const top = r.alerts[0];
  return (
    <Link href={href} className="block rounded-[22px] border border-border bg-card p-4 shadow-card transition active:scale-[0.99]">
      <div className="flex items-center gap-3">
        <Avatar name={r.name} size={42} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-semibold">{r.name}</div>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
            {r.status ? <VerdictPill status={r.status} size="sm" /> : <span>{r.onboarded ? "Awaiting diagnostic" : "Invited"}</span>}
            {r.focus.length > 0 && <span className="truncate">Focus: {r.focus.slice(0, 2).join(", ")}</span>}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[17px] font-semibold tabular">{r.predicted != null ? `${Math.round(r.predicted)}%` : "–"}</div>
          <div className="text-[11px] text-muted-foreground">of {r.target ?? "–"}%</div>
        </div>
        <ChevronRight className="size-4 shrink-0 text-faint-foreground" />
      </div>
      {(showAlert && top) || r.history.length > 1 ? (
        <div className="mt-3 flex items-center gap-3 border-t border-border pt-3">
          {showAlert && top ? (
            <span className={cn("min-w-0 flex-1 truncate text-[12.5px]", top.severity === "high" ? "text-weak-ink" : top.severity === "medium" ? "text-average-ink" : "text-muted-foreground")}>
              <span className="font-semibold">{top.title}.</span> {top.detail}
            </span>
          ) : (
            <span className="flex-1 text-[12.5px] text-muted-foreground">
              {r.weekTotal ? `${r.weekDone}/${r.weekTotal} tasks this week` : "No plan yet"}
            </span>
          )}
          {r.history.length > 1 && <Sparkline values={r.history} width={64} height={22} />}
        </div>
      ) : null}
    </Link>
  );
}
