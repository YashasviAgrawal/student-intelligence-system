import type { Metadata } from "next";
import Link from "next/link";
import { FileText } from "lucide-react";
import { PageHeader } from "@/components/shells/page-header";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth/dal";
import { getCohortOverview } from "@/features/progress/cohort";
import { VerdictPill } from "@/features/diagnostics/components/verdict-pill";
import { PrintButton } from "@/features/progress/components/print-button";
import { formatDate, pct, timeAgo } from "@/lib/utils";
import { now } from "@/lib/time";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage() {
  await requireUser("admin");
  const c = await getCohortOverview();
  const rows = [...c.roster].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Reports"
        description="Cohort summary for staff meetings, and a parent-ready progress report for every student."
        actions={<span className="no-print"><PrintButton /></span>}
      />
      <Card className="overflow-hidden print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold">Cohort summary</h2>
            <p className="text-[13px] text-muted-foreground">
              {formatDate(now())} · {c.totals.analysed} analysed · {c.totals.onTrack} on track · {c.totals.atRisk} at risk · {c.totals.offTrack} off track
            </p>
          </div>
          <div className="text-right text-[13px] text-muted-foreground">
            Avg. predicted <span className="font-semibold text-foreground">{pct(c.totals.avgPredicted, 1)}</span> vs target {pct(c.totals.avgTarget, 1)}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                <th className="px-5 py-3 font-medium">Student</th>
                <th className="px-3 py-3 font-medium">Mentor</th>
                <th className="px-3 py-3 text-right font-medium">Now</th>
                <th className="px-3 py-3 text-right font-medium">Predicted</th>
                <th className="px-3 py-3 text-right font-medium">Target</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 font-medium">Focus subjects</th>
                <th className="px-3 py-3 font-medium">This week</th>
                <th className="px-3 py-3 font-medium">Last test</th>
                <th className="no-print px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.studentId} className="print-avoid-break">
                  <td className="px-5 py-3">
                    <span className="flex items-center gap-2.5 font-medium">
                      <Avatar name={r.name} size={26} /> {r.name}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-[13px] text-muted-foreground">{c.mentorOf.get(r.studentId) ?? "–"}</td>
                  <td className="px-3 py-3 text-right tabular">{pct(r.current)}</td>
                  <td className="px-3 py-3 text-right font-semibold tabular">{pct(r.predicted)}</td>
                  <td className="px-3 py-3 text-right tabular text-muted-foreground">{pct(r.target)}</td>
                  <td className="px-3 py-3">{r.status ? <VerdictPill status={r.status} size="sm" /> : <span className="text-xs text-muted-foreground">{r.onboarded ? "No analysis" : "Invited"}</span>}</td>
                  <td className="px-3 py-3 text-[13px]">{r.focus.join(", ") || "–"}</td>
                  <td className="px-3 py-3 text-[13px] tabular text-muted-foreground">{r.weekTotal ? `${r.weekDone}/${r.weekTotal}` : "–"}</td>
                  <td className="px-3 py-3 text-[13px] text-muted-foreground">{r.lastTestAt ? timeAgo(r.lastTestAt) : "–"}</td>
                  <td className="no-print px-5 py-3 text-right">
                    {r.onboarded && (
                      <Link href={`/report/${r.studentId}`} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
                        <FileText className="size-3.5" /> Report
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
