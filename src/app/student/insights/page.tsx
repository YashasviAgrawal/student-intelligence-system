import type { Metadata } from "next";
import { Brain, Info } from "lucide-react";
import { CapabilityRadar } from "@/components/charts/capability-radar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/menu";
import { EmptyState, SectionTitle } from "@/components/ui/primitives";
import { requireStudent } from "@/features/students/current";
import { getLatestSnapshot } from "@/features/diagnostics/queries";
import { EffortCheck, MarksAtRisk, PriorityMatrix, ReasonList, SubjectInsightCard, SwotGrid, VerdictHero } from "@/features/diagnostics/components/insight-blocks";
import { ERROR_META } from "@/features/diagnostics/labels";
import { StartSelfTestButton } from "@/features/tests/components/start-buttons";
import { cn, formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Insights" };

const TABS = ["overview", "subjects", "board", "swot"] as const;

export default async function InsightsPage({ searchParams }: PageProps<"/student/insights">) {
  const { student } = await requireStudent();
  const sp = await searchParams;
  const tab = TABS.includes(sp.tab as (typeof TABS)[number]) ? (sp.tab as string) : "overview";
  const snap = await getLatestSnapshot(student.id);

  if (!snap) {
    return (
      <div className="px-5 pt-8">
        <h1 className="font-display text-[34px] leading-none">Insights</h1>
        <EmptyState
          icon={<Brain />}
          title="Your analysis appears after the diagnostic"
          description="We'll show where you stand, why each subject is strong or weak, and where marks are at risk."
          action={<StartSelfTestButton kind="diagnostic" size="lg" />}
        />
      </div>
    );
  }
  const r = snap.report;
  const ordered = [...r.subjects].sort((a, b) => (a.isFocus === b.isFocus ? (a.score ?? 0) - (b.score ?? 0) : a.isFocus ? -1 : 1));
  const totalErrors = Object.values(r.errorProfile).reduce((a, b) => a + b, 0);

  return (
    <div className="pb-8 pt-6">
      <div className="px-5">
        <h1 className="font-display text-[34px] leading-none">Insights</h1>
        <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
          <Info className="size-3.5" />
          Updated {formatDate(snap.createdAt)} · based on {r.coverage.exams} exams and {r.coverage.answered} test answers
          {r.coverage.confidence === "low" && " (early estimate)"}
        </p>
      </div>

      <Tabs defaultValue={tab} className="mt-5">
        <div className="sticky top-0 z-20 bg-canvas/85 px-5 pb-3 pt-1 backdrop-blur-xl">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="subjects">Subjects</TabsTrigger>
            <TabsTrigger value="board">Board</TabsTrigger>
            <TabsTrigger value="swot">SWOT</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="space-y-5 px-5 pt-2 animate-fade-in">
          <VerdictHero report={r} />
          <section className="rounded-[22px] border border-border bg-card p-4 shadow-card">
            <SectionTitle title="Is your effort enough?" description={`${Math.floor(r.overall.weeksLeft)} weeks until the boards`} />
            <EffortCheck report={r} />
          </section>
          <section className="rounded-[22px] border border-border bg-card p-4 shadow-card">
            <SectionTitle title="Learning capability" description="How you learn, not just what you score" action={<span className="text-[26px] font-semibold tracking-[-0.03em] tabular">{r.capability.index}</span>} />
            <CapabilityRadar data={r.capability.dimensions.map((d) => ({ label: d.label, score: d.score, note: d.note }))} />
            <ul className="mt-2 grid grid-cols-2 gap-2">
              {r.capability.dimensions.map((d) => (
                <li key={d.key} className="rounded-xl bg-muted/60 px-3 py-2">
                  <div className="flex justify-between text-[12.5px]">
                    <span className="font-medium">{d.label}</span>
                    <span className={cn("font-semibold tabular", d.score >= 75 ? "text-strong-ink" : d.score >= 55 ? "text-average-ink" : "text-weak-ink")}>{d.score}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{d.note}</div>
                </li>
              ))}
            </ul>
          </section>
          {totalErrors > 0 && (
            <section className="rounded-[22px] border border-border bg-card p-4 shadow-card">
              <SectionTitle title="How you lose marks" description="Every wrong answer, classified by confidence and timing" />
              <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full">
                {(Object.keys(ERROR_META) as (keyof typeof ERROR_META)[]).map((k) =>
                  r.errorProfile[k] ? (
                    <div
                      key={k}
                      className={cn("h-full first:rounded-l-full last:rounded-r-full", k === "misconception" ? "bg-weak" : k === "knowledge_gap" ? "bg-average" : k === "careless" ? "bg-info" : "bg-border-strong")}
                      style={{ width: `${(r.errorProfile[k] / totalErrors) * 100}%` }}
                    />
                  ) : null,
                )}
              </div>
              <ul className="mt-4 space-y-3">
                {(Object.keys(ERROR_META) as (keyof typeof ERROR_META)[])
                  .filter((k) => r.errorProfile[k])
                  .map((k) => {
                    const m = ERROR_META[k];
                    return (
                      <li key={k} className="flex items-start gap-3">
                        <span className={cn("grid size-8 shrink-0 place-items-center rounded-xl", m.chip)}>
                          <m.icon className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex justify-between text-[13.5px] font-medium">
                            {m.label}
                            <span className="tabular text-muted-foreground">{r.errorProfile[k]}</span>
                          </div>
                          <div className="text-[12px] leading-relaxed text-muted-foreground">Fix: {m.fix}</div>
                        </div>
                      </li>
                    );
                  })}
              </ul>
            </section>
          )}
          {r.habitFlags.length > 0 && (
            <section className="rounded-[22px] border border-border bg-card p-4 shadow-card">
              <SectionTitle title="Habits holding you back" description="From your study-habits answers" />
              <ReasonList reasons={r.habitFlags} />
            </section>
          )}
        </TabsContent>

        <TabsContent value="subjects" className="space-y-3 px-5 pt-2 animate-fade-in">
          <p className="text-[13px] leading-relaxed text-muted-foreground">Focus subjects first. Each one shows why it's strong or weak, with the evidence.</p>
          {ordered.map((s) => (
            <SubjectInsightCard key={s.subjectId} s={s} chapters={r.chapters} />
          ))}
        </TabsContent>

        <TabsContent value="board" className="space-y-5 px-5 pt-2 animate-fade-in">
          <section className="rounded-[22px] border border-border bg-card p-4 shadow-card">
            <SectionTitle title="Marks at risk" description="Board weightage × what you haven't mastered yet" />
            <MarksAtRisk items={r.marksAtRisk} limit={8} />
          </section>
          <section className="rounded-[22px] border border-border bg-card p-4 shadow-card">
            <SectionTitle title="Priority matrix" description="Where an hour of study is worth the most" />
            <PriorityMatrix priority={r.priority} />
          </section>
        </TabsContent>

        <TabsContent value="swot" className="space-y-3 px-5 pt-2 animate-fade-in">
          <p className="text-[13px] leading-relaxed text-muted-foreground">Weaknesses are today&apos;s problems. Threats are the ones likely to show up on exam day if nothing changes.</p>
          <SwotGrid swot={r.swot} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
