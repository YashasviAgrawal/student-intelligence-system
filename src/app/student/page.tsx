import Link from "next/link";
import { ArrowRight, Bell, ChevronRight, ClipboardList, Sparkles } from "lucide-react";
import { and, count, eq, isNull } from "drizzle-orm";
import { Badge } from "@/components/ui/badge";
import { Avatar, ProgressBar, SectionTitle } from "@/components/ui/primitives";
import { db } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { requireStudent } from "@/features/students/current";
import { getLatestSnapshot } from "@/features/diagnostics/queries";
import { MarksAtRisk, SubjectStrip, VerdictHero } from "@/features/diagnostics/components/insight-blocks";
import { getCurrentPlan } from "@/features/planner/queries";
import { TaskItem } from "@/features/planner/components/task-item";
import { listTestsForStudent } from "@/features/tests/queries";
import { StartSelfTestButton } from "@/features/tests/components/start-buttons";
import { subjectColor } from "@/features/curriculum/subject-meta";
import { firstName } from "@/lib/utils";

function greeting() {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(new Date()));
  return h < 5 ? "Burning the midnight oil" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function todayIndex() {
  const d = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  return (d.getDay() + 6) % 7;
}

export default async function StudentHome({ searchParams }: PageProps<"/student">) {
  const { user, student } = await requireStudent();
  const sp = await searchParams;
  const [snapshot, plan, tests, [{ unread }]] = await Promise.all([
    getLatestSnapshot(student.id),
    getCurrentPlan(student.id),
    listTestsForStudent(student.id),
    db.select({ unread: count() }).from(notifications).where(and(eq(notifications.userId, user.id), isNull(notifications.readAt))),
  ]);
  const report = snapshot?.report;
  const day = todayIndex();
  const today = plan?.tasks.filter((t) => t.day === day) ?? [];
  const todayDone = today.filter((t) => t.doneAt).length;
  const weekDone = plan?.tasks.filter((t) => t.doneAt).length ?? 0;
  const nextTest = tests.find((t) => t.status !== "submitted");
  const subj = new Map(student.subjects.map((s) => [s.subjectId, s]));
  const hasDiagnostic = tests.some((t) => t.kind === "diagnostic" && t.status === "submitted");

  return (
    <div className="space-y-7 px-5 pb-8 pt-6">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-[13px] text-muted-foreground">{greeting()},</p>
          <h1 className="font-display text-[34px] leading-none">{firstName(user.name)}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/student/notifications" className="relative grid size-10 place-items-center rounded-full border border-border bg-card shadow-xs" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
            <Bell className="size-[18px]" />
            {unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-weak ring-2 ring-card" />}
          </Link>
          <Link href="/student/profile" aria-label="Profile">
            <Avatar name={user.name} size={40} />
          </Link>
        </div>
      </header>

      {sp.welcome && (
        <div className="animate-fade-up rounded-[22px] border border-primary/20 bg-primary-soft p-4 text-primary-soft-foreground">
          <div className="text-[14px] font-semibold">Your profile is ready</div>
          <p className="mt-0.5 text-[13px] opacity-80">Next: take the diagnostic so we can see exactly where you stand.</p>
        </div>
      )}

      {report && hasDiagnostic ? (
        <VerdictHero report={report} />
      ) : (
        <section className="surface-aurora relative overflow-hidden rounded-[28px] p-6 shadow-pop">
          <Badge tone="ink" size="sm">
            <Sparkles /> Step 2 of 2
          </Badge>
          <h2 className="mt-4 font-display text-[30px] leading-[1.05]">Take your diagnostic test</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-ink-muted">
            25 questions across your subjects, built from the board pattern. About 35 minutes. Then you'll see where you stand, why, and your plan for this week.
          </p>
          <StartSelfTestButton kind="diagnostic" variant="light" size="lg" className="mt-5" />
        </section>
      )}

      {plan && (
        <section>
          <SectionTitle
            title="Today"
            description={today.length ? `${todayDone} of ${today.length} done · ${weekDone}/${plan.tasks.length} this week` : "Nothing scheduled today. Get ahead or rest up."}
            action={
              <Link href="/student/plan" className="flex items-center gap-0.5 text-[13px] font-medium text-primary">
                Week <ChevronRight className="size-4" />
              </Link>
            }
          />
          {today.length > 0 && <ProgressBar value={todayDone} max={today.length} tone="strong" className="mb-3" />}
          <div className="space-y-2.5">
            {today.slice(0, 4).map((t) => {
              const s = t.subjectId ? subj.get(t.subjectId) : null;
              return (
                <TaskItem
                  key={t.id}
                  task={{ ...t, kind: t.kind, subjectName: s?.shortName, subjectColor: s ? subjectColor(s.colorSlot) : null, byMentor: !!t.addedBy && t.reason.startsWith("Added by") }}
                  showReason={false}
                />
              );
            })}
          </div>
        </section>
      )}

      {report && (
        <section>
          <SectionTitle
            title="Your subjects"
            action={
              <Link href="/student/insights" className="flex items-center gap-0.5 text-[13px] font-medium text-primary">
                Why <ChevronRight className="size-4" />
              </Link>
            }
          />
          <SubjectStrip subjects={report.subjects} />
        </section>
      )}

      {report && report.marksAtRisk.length > 0 && (
        <section className="rounded-[24px] border border-border bg-card p-4 shadow-card">
          <SectionTitle title="Where you'll lose marks" description="Board marks at risk at your current mastery" />
          <MarksAtRisk items={report.marksAtRisk} limit={3} />
          <Link href="/student/insights?tab=board" className="mt-4 flex items-center justify-center gap-1 rounded-xl bg-muted py-2.5 text-[13px] font-medium transition hover:bg-muted/70">
            Board intelligence <ArrowRight className="size-4" />
          </Link>
        </section>
      )}

      {nextTest && (
        <Link href={`/student/tests/${nextTest.id}`} className="flex items-center gap-4 rounded-[24px] border border-border bg-card p-4 shadow-card active:scale-[0.99]">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-glow">
            <ClipboardList className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[12px] font-medium text-primary">{nextTest.status === "in_progress" ? "Resume" : "Up next"}</div>
            <div className="truncate text-[15px] font-semibold">{nextTest.title}</div>
            <div className="text-xs text-muted-foreground">
              {Number(nextTest.questionCount)} questions · {nextTest.durationMin} min
            </div>
          </div>
          <ChevronRight className="size-5 text-faint-foreground" />
        </Link>
      )}
    </div>
  );
}
