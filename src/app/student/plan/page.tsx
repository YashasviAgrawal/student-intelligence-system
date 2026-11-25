import type { Metadata } from "next";
import { CalendarCheck2, Flame, Target } from "lucide-react";
import { EmptyState, ProgressBar, SectionTitle } from "@/components/ui/primitives";
import { requireStudent } from "@/features/students/current";
import { getLatestSnapshot } from "@/features/diagnostics/queries";
import { getCurrentPlan, getPlanHistory, weekStreak } from "@/features/planner/queries";
import { PlanWeek, RefreshPlanButton } from "@/features/planner/components/plan-week";
import { MentorNoteCard, Recommendations, TargetList } from "@/features/planner/components/plan-blocks";
import { StartSelfTestButton } from "@/features/tests/components/start-buttons";
import { subjectColor } from "@/features/curriculum/subject-meta";
import { addDays, now } from "@/lib/time";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "This week" };

export default async function PlanPage() {
  const { student } = await requireStudent();
  const [plan, snap, history] = await Promise.all([getCurrentPlan(student.id), getLatestSnapshot(student.id), getPlanHistory(student.id)]);

  if (!plan) {
    return (
      <div className="px-5 pt-8">
        <h1 className="font-display text-[34px] leading-none">This week</h1>
        <EmptyState
          icon={<CalendarCheck2 />}
          title="Your plan is built from your diagnostic"
          description="Take the diagnostic and we'll set this week's targets and tasks for you."
          action={<StartSelfTestButton kind="diagnostic" size="lg" />}
        />
      </div>
    );
  }

  const monday = new Date(`${plan.weekStart}T00:00:00`);
  const dates = Array.from({ length: 7 }, (_, i) => addDays(monday, i).getDate());
  const today = Math.min(6, Math.max(0, Math.floor((now().getTime() - monday.getTime()) / 86_400_000)));
  const done = plan.tasks.filter((t) => t.doneAt).length;
  const minutesDone = plan.tasks.filter((t) => t.doneAt).reduce((s, t) => s + t.minutes, 0);
  const minutesTotal = plan.tasks.reduce((s, t) => s + t.minutes, 0);
  const streak = weekStreak(history);
  const subj = new Map(student.subjects.map((s) => [s.subjectId, s]));

  return (
    <div className="space-y-6 px-5 pb-8 pt-6">
      <header>
        <p className="text-[13px] text-muted-foreground">
          {formatDate(monday, true)} – {formatDate(addDays(monday, 6), true)}
        </p>
        <div className="flex items-end justify-between">
          <h1 className="font-display text-[34px] leading-none">This week</h1>
          {streak > 0 && (
            <span className="flex items-center gap-1 rounded-full bg-average-soft px-2.5 py-1 text-[12px] font-semibold text-average-ink">
              <Flame className="size-3.5" /> {streak}-week streak
            </span>
          )}
        </div>
      </header>

      <section className="surface-aurora rounded-[26px] p-5 shadow-pop">
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.1em] text-ink-muted">
          <Target className="size-3.5" /> This week's focus
        </div>
        <p className="mt-2 font-display text-[24px] leading-[1.15]">{plan.focus}</p>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-[12px] text-ink-muted">
            <span>
              {done} of {plan.tasks.length} tasks
            </span>
            <span className="tabular">
              {Math.round(minutesDone / 60 * 10) / 10} / {Math.round(minutesTotal / 60 * 10) / 10} h
            </span>
          </div>
          <ProgressBar value={done} max={plan.tasks.length} tone="ink" height={7} />
        </div>
      </section>

      {plan.mentorNote && <MentorNoteCard note={plan.mentorNote} mentorName={student.mentor?.name.split(" ")[0]} at={plan.mentorReviewedAt} />}

      <section>
        <SectionTitle title="Weekly targets" description="Progress updates after every test" />
        <TargetList targets={plan.targets} report={snap?.report} />
      </section>

      <section>
        <SectionTitle title="Tasks" description="Tap the circle when you finish a task" />
        <PlanWeek
          today={today}
          dates={dates}
          tasks={plan.tasks.map((t) => {
            const s = t.subjectId ? subj.get(t.subjectId) : null;
            return { ...t, subjectName: s?.shortName, subjectColor: s ? subjectColor(s.colorSlot) : null, byMentor: t.reason.startsWith("Added by") };
          })}
        />
      </section>

      <section>
        <SectionTitle title="How to improve" description="Study habits · Resources · Strategy" />
        <Recommendations recs={plan.recommendations} />
      </section>

      <div className="flex justify-center">
        <RefreshPlanButton />
      </div>
    </div>
  );
}
