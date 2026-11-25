import type { Metadata } from "next";
import { LineChart as LineIcon } from "lucide-react";
import { TrendChart } from "@/components/charts/trend-chart";
import { EmptyState, SectionTitle } from "@/components/ui/primitives";
import { requireStudent } from "@/features/students/current";
import { getProgressData } from "@/features/progress/queries";
import { compareReports } from "@/features/progress/compare";
import { ChangesCard, ConsistencyBars, MasteryMap } from "@/features/progress/components/progress-blocks";
import { subjectColor } from "@/features/curriculum/subject-meta";
import { VerdictPill } from "@/features/diagnostics/components/verdict-pill";

export const metadata: Metadata = { title: "Progress" };

export default async function ProgressPage() {
  const { student } = await requireStudent();
  const { latest, previous, timeline, examRows, plans } = await getProgressData(student.id);

  if (!latest) {
    return (
      <div className="px-5 pt-8">
        <h1 className="font-display text-[34px] leading-none">Progress</h1>
        <EmptyState icon={<LineIcon />} title="Progress starts with your first analysis" description="Take the diagnostic or ask your mentor to add exam marks." />
      </div>
    );
  }
  const r = latest.report;
  const diff = compareReports(previous?.report, r);
  const lows = Math.min(...timeline.map((t) => Math.min(t.current, t.predicted)), r.overall.target) - 8;

  return (
    <div className="space-y-6 px-5 pb-8 pt-6">
      <header>
        <h1 className="font-display text-[34px] leading-none">Progress</h1>
        <p className="mt-2 text-[14px] text-muted-foreground">Are you getting closer to {r.overall.target}%? Here's the honest picture.</p>
      </header>

      <section className="rounded-[24px] border border-border bg-card p-4 shadow-card">
        <SectionTitle title="Towards your target" description="Current level and board forecast after each analysis" action={<VerdictPill status={r.overall.status} size="sm" />} />
        <TrendChart
          data={timeline}
          series={[
            { key: "predicted", label: "Predicted board %", color: "var(--primary)" },
            { key: "current", label: "Current level", color: "var(--subject-3)" },
          ]}
          target={r.overall.target}
          yDomain={[Math.max(0, Math.floor(lows / 10) * 10), 100]}
        />
      </section>

      {diff && (
        <section className="rounded-[24px] border border-border bg-card p-4 shadow-card">
          <SectionTitle title="What changed" description="Since your previous analysis" />
          <ChangesCard diff={diff} since={previous!.createdAt} />
        </section>
      )}

      {examRows.length > 1 && (
        <section className="rounded-[24px] border border-border bg-card p-4 shadow-card">
          <SectionTitle title="School exams by subject" description="Percentage in each exam" />
          <TrendChart
            data={examRows}
            series={r.subjects.map((s) => ({ key: s.code, label: s.shortName, color: subjectColor(s.colorSlot) }))}
            yDomain={[30, 100]}
            height={230}
          />
        </section>
      )}

      <section className="rounded-[24px] border border-border bg-card p-4 shadow-card">
        <SectionTitle title="Chapter mastery map" description="Every chapter, coloured by how well you know it" />
        <MasteryMap report={r} />
      </section>

      {plans.length > 0 && (
        <section className="rounded-[24px] border border-border bg-card p-4 shadow-card">
          <SectionTitle title="Plan consistency" description="Share of weekly tasks completed" />
          <ConsistencyBars weeks={plans} />
        </section>
      )}
    </div>
  );
}
