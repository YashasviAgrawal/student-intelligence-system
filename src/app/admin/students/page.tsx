import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, UsersRound } from "lucide-react";
import { PageHeader } from "@/components/shells/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar, EmptyState } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth/dal";
import { listMentors, listStudents } from "@/features/students/queries";
import { AddStudentButton, StudentFilters } from "@/features/students/components/admin-student-tools";
import { getStudentInsightsMap } from "@/features/diagnostics/queries";
import { VerdictPill } from "@/features/diagnostics/components/verdict-pill";
import { Sparkline } from "@/components/charts/sparkline";
import { pct, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Students" };

export default async function StudentsPage({ searchParams }: PageProps<"/admin/students">) {
  await requireUser("admin");
  const sp = await searchParams;
  const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const status = str(sp.status);
  const [rows, mentors] = await Promise.all([
    listStudents({
      q: str(sp.q),
      mentorId: str(sp.mentor),
      status: status === "onboarded" || status === "pending" ? status : undefined,
    }),
    listMentors(),
  ]);
  const insights = await getStudentInsightsMap(rows.map((r) => r.id));
  const mentorOpts = mentors.map((m) => ({ id: m.id, name: m.name }));

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Students"
        description="Everyone being diagnosed and coached. Open a student for their full 360° view."
        actions={<AddStudentButton mentors={mentorOpts} />}
      />
      <div className="mb-4">
        <Suspense>
          <StudentFilters mentors={mentorOpts} />
        </Suspense>
      </div>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState icon={<UsersRound />} title="No students match" description="Try a different search or clear the filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Student</th>
                  <th className="px-3 py-3 font-medium">Mentor</th>
                  <th className="px-3 py-3 text-right font-medium">Target</th>
                  <th className="px-3 py-3 text-right font-medium">Predicted</th>
                  <th className="px-3 py-3 font-medium">Trend</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Last active</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => {
                  const ins = insights.get(r.id);
                  return (
                    <tr key={r.id} className="group relative transition hover:bg-muted/40">
                      <td className="px-5 py-3">
                        <Link href={`/admin/students/${r.id}`} className="flex items-center gap-3 after:absolute after:inset-0">
                          <Avatar name={r.name} size={34} />
                          <div className="min-w-0">
                            <div className="truncate font-medium">{r.name}</div>
                            <div className="truncate text-xs text-muted-foreground">
                              {[r.school, r.section].filter(Boolean).join(" · ") || r.email}
                            </div>
                          </div>
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-[13px] text-muted-foreground">{r.mentorName ?? "–"}</td>
                      <td className="px-3 py-3 text-right font-medium tabular">{pct(r.targetPercentage)}</td>
                      <td className="px-3 py-3 text-right font-semibold tabular">{ins ? pct(ins.predicted) : "–"}</td>
                      <td className="px-3 py-3">
                        {ins && ins.history.length > 1 ? (
                          <Sparkline values={ins.history} width={72} height={24} />
                        ) : (
                          <span className="text-xs text-faint-foreground">–</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {!r.onboardedAt ? (
                          <Badge tone="neutral" size="sm" dot>
                            Invited
                          </Badge>
                        ) : ins ? (
                          <VerdictPill status={ins.status} size="sm" />
                        ) : (
                          <Badge tone="info" size="sm" dot>
                            Awaiting diagnostic
                          </Badge>
                        )}
                      </td>
                      <td className="px-3 py-3 text-[13px] text-muted-foreground">{r.lastLoginAt ? timeAgo(r.lastLoginAt) : "Never"}</td>
                      <td className="pr-4">
                        <ChevronRight className="size-4 text-faint-foreground transition group-hover:translate-x-0.5 group-hover:text-foreground" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <p className="mt-3 text-xs text-muted-foreground">
        {rows.length} {rows.length === 1 ? "student" : "students"}
      </p>
    </div>
  );
}
