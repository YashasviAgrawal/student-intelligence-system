import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { PageHeader } from "@/components/shells/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar, EmptyState, Stat } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth/dal";
import { listAllTests } from "@/features/tests/queries";
import { listStudents } from "@/features/students/queries";
import { getSubjects } from "@/features/curriculum/queries";
import { AssignTestButton } from "@/features/tests/components/assign-test-dialog";
import { formatDate, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Tests" };

const STATUS = {
  assigned: { label: "Assigned", tone: "info" },
  in_progress: { label: "In progress", tone: "average" },
  submitted: { label: "Completed", tone: "strong" },
} as const;

export default async function AdminTestsPage() {
  await requireUser("admin");
  const [tests, students, subjects] = await Promise.all([listAllTests(80), listStudents({ status: "onboarded" }), getSubjects()]);
  const done = tests.filter((t) => t.status === "submitted");
  const avg = done.length ? done.reduce((s, t) => s + (t.maxScore ? (t.score ?? 0) / t.maxScore : 0), 0) / done.length : 0;

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Tests"
        description="Every test is generated per student: questions are allocated by board weightage, weakness and uncertainty, with difficulty matched to their level."
        actions={<AssignTestButton students={students.map((s) => ({ id: s.id, name: s.name, hint: s.mentorName ?? undefined }))} subjects={subjects} label="Generate tests" />}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <Stat label="Tests generated" value={tests.length} sub="Most recent 80 shown" />
        </Card>
        <Card className="p-5">
          <Stat label="Completed" value={done.length} sub={`${tests.filter((t) => t.status !== "submitted").length} waiting on students`} />
        </Card>
        <Card className="p-5">
          <Stat label="Average score" value={`${Math.round(avg * 100)}%`} sub="Across completed tests" />
        </Card>
      </div>
      <Card className="overflow-hidden">
        {tests.length === 0 ? (
          <EmptyState icon={<ClipboardList />} title="No tests yet" description="Generate a diagnostic for your students to get started." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-left text-xs text-muted-foreground">
                  <th className="px-5 py-3 font-medium">Student</th>
                  <th className="px-3 py-3 font-medium">Test</th>
                  <th className="px-3 py-3 font-medium">Questions</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 text-right font-medium">Score</th>
                  <th className="px-5 py-3 font-medium">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {tests.map((t) => (
                  <tr key={t.id} className="transition hover:bg-muted/40">
                    <td className="px-5 py-3">
                      <Link href={`/admin/students/${t.studentId}`} className="flex items-center gap-2.5 font-medium hover:underline">
                        <Avatar name={t.studentName} size={28} /> {t.studentName}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-medium">{t.title}</div>
                      <div className="text-xs capitalize text-muted-foreground">{t.kind}</div>
                    </td>
                    <td className="px-3 py-3 tabular text-muted-foreground">
                      {Number(t.questionCount)} · {t.durationMin} min
                    </td>
                    <td className="px-3 py-3">
                      <Badge tone={STATUS[t.status].tone} size="sm" dot>
                        {STATUS[t.status].label}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 text-right font-semibold tabular">{t.maxScore ? `${Math.round(((t.score ?? 0) / t.maxScore) * 100)}%` : "–"}</td>
                    <td className="px-5 py-3 text-[13px] text-muted-foreground">{t.submittedAt ? `Done ${timeAgo(t.submittedAt)}` : `Set ${formatDate(t.createdAt, true)}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
