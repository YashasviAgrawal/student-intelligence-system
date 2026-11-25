import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowUpRight, ClipboardCheck, GaugeCircle, ListChecks, UsersRound } from "lucide-react";
import { PageHeader } from "@/components/shells/page-header";
import { Card, CardHeader } from "@/components/ui/card";
import { Avatar, ProgressBar, Stat } from "@/components/ui/primitives";
import { TrendChart } from "@/components/charts/trend-chart";
import { Sparkline } from "@/components/charts/sparkline";
import { Tip } from "@/components/ui/menu";
import { requireUser } from "@/lib/auth/dal";
import { getCohortOverview } from "@/features/progress/cohort";
import { VerdictPill } from "@/features/diagnostics/components/verdict-pill";
import { SubjectIcon } from "@/features/curriculum/subject-meta";
import { firstName, round } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard" };

export default async function AdminDashboard() {
  const user = await requireUser("admin");
  const c = await getCohortOverview();
  const t = c.totals;
  const attention = c.roster.filter((r) => r.alerts.some((a) => a.severity === "high")).slice(0, 6);
  const maxRisk = Math.max(...c.chapters.map((x) => x.avgRisk), 1);

  return (
    <div className="animate-fade-up">
      <PageHeader eyebrow={`Welcome back, ${firstName(user.name)}`} title="Cohort overview" description="Where your Class 10 students stand, who needs help, and which chapters are costing the most marks." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 stagger">
        <Card className="p-5">
          <Stat icon={<UsersRound />} label="Students" value={t.students} sub={`${t.onboarded} onboarded · ${t.analysed} analysed`} />
        </Card>
        <Card className="p-5">
          <Stat icon={<GaugeCircle />} label="Avg. predicted board %" value={`${round(t.avgPredicted, 1)}%`} delta={{ value: `${round(t.avgPredicted - t.avgTarget, 1)} vs target`, good: t.avgPredicted >= t.avgTarget }} sub={`Average target ${round(t.avgTarget, 1)}%`} />
        </Card>
        <Card className="p-5">
          <Stat icon={<ClipboardCheck />} label="Tests in the last 7 days" value={t.testsThisWeek} sub="Diagnostics and practice" />
        </Card>
        <Card className="p-5">
          <Stat icon={<ListChecks />} label="Plan completion this week" value={`${Math.round(t.planCompletion * 100)}%`} sub="Of all weekly tasks so far" />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader icon={<Activity />} title="Cohort progress" description="Average current level across students, by week" />
          <div className="p-5 pt-3">
            <TrendChart data={c.trend} series={[{ key: "current", label: "Average current level", color: "var(--primary)" }]} target={round(t.avgTarget)} targetLabel="Avg. target" height={250} yDomain={[50, 100]} />
          </div>
        </Card>
        <Card>
          <CardHeader title="On-track status" description={`${t.analysed} students with an analysis`} />
          <div className="p-5 pt-4">
            <div className="flex h-3 gap-[2px] overflow-hidden rounded-full">
              {[
                [t.onTrack, "bg-strong"],
                [t.atRisk, "bg-average"],
                [t.offTrack, "bg-weak"],
              ].map(([n, cls], i) => (n ? <div key={i} className={`${cls} h-full first:rounded-l-full last:rounded-r-full`} style={{ width: `${((n as number) / Math.max(1, t.analysed)) * 100}%` }} /> : null))}
            </div>
            <ul className="mt-5 space-y-3">
              {(
                [
                  ["on_track", t.onTrack],
                  ["at_risk", t.atRisk],
                  ["off_track", t.offTrack],
                ] as const
              ).map(([k, n]) => (
                <li key={k} className="flex items-center justify-between">
                  <VerdictPill status={k} size="sm" />
                  <span className="text-sm">
                    <span className="font-semibold tabular">{n}</span> <span className="text-muted-foreground">({Math.round((n / Math.max(1, t.analysed)) * 100)}%)</span>
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/admin/students" className="mt-5 flex items-center gap-1 text-[13px] font-medium text-primary">
              View all students <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Subject strength across the cohort" description="How many students are weak, average or strong in each subject" />
          <div className="space-y-4 p-5">
            {c.subjects.map((s) => {
              const total = Math.max(1, s.weak + s.average + s.strong);
              return (
                <div key={s.code} className="flex items-center gap-3">
                  <SubjectIcon code={s.code} slot={s.colorSlot} size={30} />
                  <div className="w-20 text-[13px] font-medium">{s.shortName}</div>
                  <div className="flex h-6 flex-1 gap-[2px] overflow-hidden rounded-md">
                    {(["weak", "average", "strong"] as const).map((b) =>
                      s[b] ? (
                        <Tip key={b} content={`${s[b]} ${b}`}>
                          <div className={`grid h-full place-items-center text-[11px] font-semibold ${b === "weak" ? "bg-weak text-white" : b === "average" ? "bg-average text-black/80" : "bg-strong text-white"}`} style={{ width: `${(s[b] / total) * 100}%` }}>
                            {s[b] / total > 0.12 ? s[b] : ""}
                          </div>
                        </Tip>
                      ) : null,
                    )}
                  </div>
                  <div className="w-14 text-right text-[13px] font-semibold tabular">{Math.round(s.mean)}%</div>
                </div>
              );
            })}
            <div className="flex gap-4 pt-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-weak" /> Weak</span>
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-average" /> Average</span>
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-strong" /> Strong</span>
              <span className="ml-auto">Right column: cohort mean</span>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Chapters costing the most marks" description="Average board marks at risk per student. Good candidates for group sessions." />
          <ol className="space-y-3 p-5">
            {c.chapters.map((ch, i) => (
              <li key={ch.chapterId} className="flex items-center gap-3">
                <span className="w-4 text-xs tabular text-faint-foreground">{i + 1}</span>
                <SubjectIcon code={ch.subjectCode} slot={ch.colorSlot} size={26} />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2 text-[13px]">
                    <span className="truncate font-medium">{ch.name}</span>
                    <span className="shrink-0 tabular text-muted-foreground">{ch.weak} weak</span>
                  </div>
                  <ProgressBar value={ch.avgRisk} max={maxRisk} tone="weak" height={5} className="mt-1.5" />
                </div>
                <span className="w-12 text-right text-[13px] font-semibold tabular text-weak-ink">−{round(ch.avgRisk, 1)}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <Card className="mt-4 overflow-hidden">
        <CardHeader title="Needs attention now" description="High-severity alerts from the latest analyses" />
        <div className="mt-4 divide-y divide-border">
          {attention.length === 0 && <p className="px-5 pb-5 text-sm text-muted-foreground">No high-severity alerts.</p>}
          {attention.map((r) => (
            <Link key={r.studentId} href={`/admin/students/${r.studentId}`} className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-muted/40">
              <Avatar name={r.name} size={34} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{r.name}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {r.alerts
                    .filter((a) => a.severity === "high")
                    .map((a) => a.detail)
                    .join(" · ")}
                </div>
              </div>
              <span className="hidden text-xs text-muted-foreground md:block">{c.mentorOf.get(r.studentId) ?? "No mentor"}</span>
              <Sparkline values={r.history} width={72} height={24} />
              {r.status && <VerdictPill status={r.status} size="sm" />}
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
