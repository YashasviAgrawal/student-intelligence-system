import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Phone, UsersRound } from "lucide-react";
import { PageHeader } from "@/components/shells/page-header";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/primitives";
import { requireUser } from "@/lib/auth/dal";
import { listMentors, listStudents } from "@/features/students/queries";
import { getStudentInsightsMap } from "@/features/diagnostics/queries";
import { AddMentorButton } from "@/features/students/components/admin-student-tools";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Mentors" };

export default async function MentorsPage() {
  await requireUser("admin");
  const [mentors, students] = await Promise.all([listMentors(), listStudents()]);
  const insights = await getStudentInsightsMap(students.map((s) => s.id));

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Mentors"
        description="Each mentor follows a group of students in the mentor app. Balance load and watch who needs support."
        actions={<AddMentorButton />}
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 stagger">
        {mentors.map((m) => {
          const mine = students.filter((s) => s.mentorId === m.id);
          const counts = { on_track: 0, at_risk: 0, off_track: 0, none: 0 };
          for (const s of mine) counts[insights.get(s.id)?.status ?? "none"]++;
          const total = Math.max(mine.length, 1);
          return (
            <Card key={m.id} className="p-5">
              <div className="flex items-center gap-3">
                <Avatar name={m.name} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{m.name}</div>
                  <div className="truncate text-[13px] text-muted-foreground">{m.title ?? "Mentor"}</div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-semibold tabular">{m.studentCount}</div>
                  <div className="text-[11px] text-muted-foreground">students</div>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex h-2 w-full gap-[2px] overflow-hidden rounded-full bg-muted">
                  {(["on_track", "at_risk", "off_track", "none"] as const).map((k) =>
                    counts[k] ? (
                      <div
                        key={k}
                        className={
                          k === "on_track" ? "bg-strong" : k === "at_risk" ? "bg-average" : k === "off_track" ? "bg-weak" : "bg-border-strong"
                        }
                        style={{ width: `${(counts[k] / total) * 100}%` }}
                      />
                    ) : null,
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span><span className="font-medium text-strong-ink">{counts.on_track}</span> on track</span>
                  <span><span className="font-medium text-average-ink">{counts.at_risk}</span> at risk</span>
                  <span><span className="font-medium text-weak-ink">{counts.off_track}</span> off track</span>
                  {counts.none > 0 && <span>{counts.none} awaiting data</span>}
                </div>
              </div>

              <div className="mt-4 flex -space-x-2">
                {mine.slice(0, 6).map((s) => (
                  <Link key={s.id} href={`/admin/students/${s.id}`} title={s.name}>
                    <Avatar name={s.name} size={28} />
                  </Link>
                ))}
                {mine.length > 6 && (
                  <span className="grid size-7 place-items-center rounded-full bg-muted text-[11px] font-medium ring-2 ring-card">+{mine.length - 6}</span>
                )}
                {mine.length === 0 && (
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <UsersRound className="size-3.5" /> No students assigned
                  </span>
                )}
              </div>

              <div className="mt-4 space-y-1 border-t border-border pt-4 text-[13px] text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Mail className="size-3.5" /> {m.email}
                </div>
                {m.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="size-3.5" /> {m.phone}
                  </div>
                )}
                <div className="text-xs text-faint-foreground">Last active {m.lastLoginAt ? timeAgo(m.lastLoginAt) : "never"}</div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
