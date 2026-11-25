import Link from "next/link";
import { CalendarClock, ChevronRight, ClipboardCheck } from "lucide-react";
import { Avatar, SectionTitle } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth/dal";
import { getDueFollowUps, getRecentActivity, getRoster } from "@/features/mentor/queries";
import { RosterCard } from "@/features/mentor/components/roster-card";
import { FollowUpDone } from "@/features/mentor/components/follow-up-done";
import { firstName, formatDate, timeAgo } from "@/lib/utils";
import { cn } from "@/lib/utils";

export default async function MentorToday() {
  const user = await requireUser("mentor");
  const [roster, followUps] = await Promise.all([getRoster(user.id), getDueFollowUps(user.id)]);
  const activity = await getRecentActivity(roster.map((r) => r.studentId));
  const counts = {
    off: roster.filter((r) => r.status === "off_track").length,
    risk: roster.filter((r) => r.status === "at_risk").length,
    on: roster.filter((r) => r.status === "on_track").length,
  };
  const attention = roster.filter((r) => r.alerts.some((a) => a.severity !== "low")).slice(0, 4);

  return (
    <div className="space-y-7 px-5 pb-8 pt-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-[13px] text-muted-foreground">{formatDate(new Date())}</p>
          <h1 className="font-display text-[34px] leading-none">Hi, {firstName(user.name)}</h1>
        </div>
        <Link href="/mentor/profile" aria-label="Profile">
          <Avatar name={user.name} size={40} />
        </Link>
      </header>

      <section className="surface-aurora rounded-[26px] p-5 shadow-pop">
        <div className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">Your students</div>
        <div className="mt-1 flex items-end gap-2">
          <span className="text-[44px] font-semibold leading-none tracking-[-0.04em] tabular">{roster.length}</span>
          <span className="pb-1.5 text-[13px] text-ink-muted">{attention.length ? `${attention.length} need you today` : "all steady today"}</span>
        </div>
        <div className="mt-4 flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-white/10">
          {counts.on > 0 && <div className="bg-strong" style={{ width: `${(counts.on / roster.length) * 100}%` }} />}
          {counts.risk > 0 && <div className="bg-average" style={{ width: `${(counts.risk / roster.length) * 100}%` }} />}
          {counts.off > 0 && <div className="bg-weak" style={{ width: `${(counts.off / roster.length) * 100}%` }} />}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            ["On track", counts.on, "bg-strong"],
            ["At risk", counts.risk, "bg-average"],
            ["Off track", counts.off, "bg-weak"],
          ].map(([l, n, c]) => (
            <Link key={l as string} href={`/mentor/students?status=${(l as string).toLowerCase().replace(" ", "_")}`} className="rounded-2xl bg-white/[0.07] px-3 py-2.5 ring-1 ring-inset ring-white/10">
              <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                <span className={cn("size-1.5 rounded-full", c as string)} /> {l as string}
              </div>
              <div className="mt-0.5 text-[20px] font-semibold tabular">{n as number}</div>
            </Link>
          ))}
        </div>
      </section>

      {followUps.length > 0 && (
        <section>
          <SectionTitle title="Follow-ups due" description="From your notes" />
          <div className="space-y-2.5">
            {followUps.map(({ note, studentName, studentId }) => (
              <div key={note.id} className="flex items-start gap-3 rounded-[20px] border border-border bg-card p-3.5 shadow-xs">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-average-soft text-average-ink">
                  <CalendarClock className="size-4" />
                </span>
                <Link href={`/mentor/students/${studentId}`} className="min-w-0 flex-1">
                  <div className="text-[14px] font-medium">{studentName}</div>
                  <div className="line-clamp-2 text-[12.5px] text-muted-foreground">{note.body}</div>
                </Link>
                <FollowUpDone noteId={note.id} />
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionTitle
          title="Needs attention"
          description="Sorted by urgency"
          action={
            <Link href="/mentor/alerts" className="flex items-center gap-0.5 text-[13px] font-medium text-primary">
              All alerts <ChevronRight className="size-4" />
            </Link>
          }
        />
        <div className="space-y-2.5 stagger">
          {attention.length ? (
            attention.map((r) => <RosterCard key={r.studentId} r={r} href={`/mentor/students/${r.studentId}`} />)
          ) : (
            <p className="rounded-[20px] border border-dashed border-border px-4 py-6 text-center text-[13px] text-muted-foreground">Nobody needs urgent attention. Nice work.</p>
          )}
        </div>
      </section>

      {activity.length > 0 && (
        <section>
          <SectionTitle title="Recent tests" description="Last 7 days" />
          <div className="overflow-hidden rounded-[22px] border border-border bg-card shadow-card">
            {activity.map((a) => {
              const pct = a.max ? Math.round(((a.score ?? 0) / a.max) * 100) : 0;
              return (
                <Link key={a.testId} href={`/mentor/students/${a.studentId}`} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-0">
                  <ClipboardCheck className="size-4 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-medium">{a.name}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {a.title} · {a.at ? timeAgo(a.at) : ""}
                    </div>
                  </div>
                  <span className={cn("text-[14px] font-semibold tabular", pct >= 80 ? "text-strong-ink" : pct >= 60 ? "text-average-ink" : "text-weak-ink")}>{pct}%</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
