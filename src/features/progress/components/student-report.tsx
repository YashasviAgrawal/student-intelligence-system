import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { Ring } from "@/components/charts/ring";
import { TrendChart } from "@/components/charts/trend-chart";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/primitives";
import { BandPill, VerdictPill } from "@/features/diagnostics/components/verdict-pill";
import { MarksAtRisk, SwotGrid } from "@/features/diagnostics/components/insight-blocks";
import { Recommendations } from "@/features/planner/components/plan-blocks";
import type { PlanWithTasks } from "@/features/planner/build";
import type { StudentCore } from "@/features/students/queries";
import { SubjectIcon } from "@/features/curriculum/subject-meta";
import { APP_NAME, formatDate, round, signed } from "@/lib/utils";
import { now } from "@/lib/time";
import type { getProgressData } from "../queries";
import { compareReports } from "../compare";
import { PrintButton } from "./print-button";

export function StudentReport({
  student,
  progress,
  plan,
  backHref,
}: {
  student: StudentCore;
  progress: Awaited<ReturnType<typeof getProgressData>>;
  plan: PlanWithTasks | null;
  backHref: string;
}) {
  const r = progress.latest?.report;
  const diff = r ? compareReports(progress.previous?.report, r) : null;
  return (
    <div className="min-h-dvh bg-muted/50 py-8 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-5 flex max-w-[860px] items-center justify-between px-4">
        <Button asChild variant="ghost" size="sm">
          <Link href={backHref}>
            <ArrowLeft /> Back
          </Link>
        </Button>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-[860px] rounded-2xl border border-border bg-card p-8 shadow-card print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <header className="flex items-start justify-between border-b border-border pb-6">
          <div className="flex items-center gap-3">
            <LogoMark size={36} />
            <div>
              <div className="text-xs font-medium uppercase tracking-[0.1em] text-muted-foreground">{APP_NAME} · Progress report</div>
              <h1 className="text-[26px] font-semibold tracking-[-0.03em]">{student.user.name}</h1>
              <div className="text-[13px] text-muted-foreground">
                {[student.school, student.section && `Class ${student.section}`].filter(Boolean).join(" · ")}
              </div>
            </div>
          </div>
          <div className="text-right text-[13px] text-muted-foreground">
            <div>Generated {formatDate(now())}</div>
            {student.mentor && <div>Mentor: {student.mentor.name}</div>}
            {student.guardianName && <div>Parent/guardian: {student.guardianName}</div>}
          </div>
        </header>

        {!r ? (
          <p className="py-12 text-center text-muted-foreground">No analysis yet: the report fills in after the first diagnostic test.</p>
        ) : (
          <>
            <section className="grid gap-6 py-6 md:grid-cols-[auto_1fr] print:grid-cols-[auto_1fr]">
              <Ring value={r.overall.predicted} target={r.overall.target} size={140} stroke={12} tone={r.overall.status === "on_track" ? "strong" : r.overall.status === "at_risk" ? "average" : "weak"}>
                <div>
                  <div className="text-[30px] font-semibold leading-none tracking-[-0.04em] tabular">{Math.round(r.overall.predicted)}%</div>
                  <div className="mt-1 text-[11px] text-muted-foreground">predicted</div>
                </div>
              </Ring>
              <div>
                <div className="flex items-center gap-2">
                  <VerdictPill status={r.overall.status} />
                  <span className="text-[13px] text-muted-foreground">
                    Level: {r.overall.level} · Target {r.overall.target}% ({r.overall.predictedGrade} forecast)
                  </span>
                </div>
                <h2 className="mt-2 font-display text-[30px] leading-tight">{r.overall.headline}</h2>
                <p className="mt-1 max-w-xl text-[14px] leading-relaxed text-muted-foreground">{r.overall.explanation}</p>
                <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                  {[
                    ["Current", `${Math.round(r.overall.current)}%`],
                    ["Pace", `${signed(r.overall.velocityPerWeek)}/wk`],
                    ["Needed", `+${round(Math.max(0, r.overall.requiredPerWeek), 1)}/wk`],
                    ["Capability", `${r.capability.index}/100`],
                  ].map(([l, v]) => (
                    <div key={l} className="rounded-xl bg-muted/60 px-2 py-2">
                      <div className="text-[11px] text-muted-foreground">{l}</div>
                      <div className="text-[15px] font-semibold tabular">{v}</div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="print-avoid-break border-t border-border py-6">
              <h3 className="mb-3 text-[15px] font-semibold">Subjects: where they stand and why</h3>
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-border text-left text-xs text-muted-foreground">
                    <th className="py-2 font-medium">Subject</th>
                    <th className="py-2 font-medium">Score</th>
                    <th className="py-2 font-medium">Target</th>
                    <th className="py-2 font-medium">Band</th>
                    <th className="py-2 font-medium">Change</th>
                    <th className="py-2 font-medium">Main reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {r.subjects.map((s) => {
                    const d = diff?.subjects.find((x) => x.subjectId === s.subjectId)?.delta ?? 0;
                    const reason = s.reasons[0];
                    return (
                      <tr key={s.subjectId} className="align-top">
                        <td className="py-2.5">
                          <span className="flex items-center gap-2 font-medium">
                            <SubjectIcon code={s.code} slot={s.colorSlot} size={24} /> {s.shortName}
                          </span>
                        </td>
                        <td className="py-2.5 font-semibold tabular">{s.score != null ? `${Math.round(s.score)}%` : "–"}</td>
                        <td className="py-2.5 tabular text-muted-foreground">{s.target}%</td>
                        <td className="py-2.5">
                          <BandPill band={s.band} />
                        </td>
                        <td className="py-2.5 tabular">{signed(round(d, 1))}</td>
                        <td className="max-w-72 py-2.5 text-muted-foreground">{reason ? `${reason.title}. ${reason.evidence}` : "–"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>

            {progress.timeline.length > 1 && (
              <section className="print-avoid-break border-t border-border py-6">
                <h3 className="mb-3 text-[15px] font-semibold">Progress over time</h3>
                <TrendChart
                  data={progress.timeline}
                  series={[
                    { key: "predicted", label: "Predicted board %", color: "var(--primary)" },
                    { key: "current", label: "Current level", color: "var(--subject-3)" },
                  ]}
                  target={r.overall.target}
                  height={200}
                />
              </section>
            )}

            <section className="print-avoid-break grid gap-6 border-t border-border py-6 md:grid-cols-2 print:grid-cols-2">
              <div>
                <h3 className="mb-3 text-[15px] font-semibold">Where marks are at risk</h3>
                <MarksAtRisk items={r.marksAtRisk} limit={6} />
              </div>
              <div>
                <h3 className="mb-3 text-[15px] font-semibold">Learning capability</h3>
                <ul className="space-y-2.5">
                  {r.capability.dimensions.map((d) => (
                    <li key={d.key}>
                      <div className="mb-1 flex justify-between text-[12.5px]">
                        <span className="font-medium">{d.label}</span>
                        <span className="tabular text-muted-foreground">{d.score}</span>
                      </div>
                      <ProgressBar value={d.score} tone={d.score >= 75 ? "strong" : d.score >= 55 ? "average" : "weak"} height={5} />
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="print-avoid-break border-t border-border py-6">
              <h3 className="mb-3 text-[15px] font-semibold">SWOT</h3>
              <SwotGrid swot={r.swot} columns={2} />
            </section>

            {plan && (
              <section className="print-avoid-break border-t border-border py-6">
                <h3 className="text-[15px] font-semibold">This week's plan</h3>
                <p className="mb-3 text-[13px] text-muted-foreground">
                  Week of {formatDate(plan.weekStart)} · {plan.tasks.filter((t) => t.doneAt).length}/{plan.tasks.length} tasks done · Focus: {plan.focus}
                </p>
                <Recommendations recs={plan.recommendations} columns={3} />
              </section>
            )}
          </>
        )}
        <footer className="border-t border-border pt-4 text-[11px] text-muted-foreground">
          Predictions use school exam trends and diagnostic test behaviour (accuracy, confidence and timing). They are guidance, not a guarantee.
        </footer>
      </article>
    </div>
  );
}
