import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ChevronRight, ClipboardList, Clock3, Hourglass, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Ring } from "@/components/charts/ring";
import { EmptyState, SectionTitle } from "@/components/ui/primitives";
import { requireStudent } from "@/features/students/current";
import { listTestsForStudent } from "@/features/tests/queries";
import { StartSelfTestButton } from "@/features/tests/components/start-buttons";
import { SubjectDot } from "@/features/curriculum/subject-meta";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Tests" };

const KIND_LABEL = { diagnostic: "Diagnostic", practice: "Practice", chapter: "Chapter check", mock: "Mock" } as const;

export default async function StudentTestsPage() {
  const { student } = await requireStudent();
  const rows = await listTestsForStudent(student.id);
  const slotBySubject = new Map(student.subjects.map((s) => [s.subjectId, s.colorSlot]));
  const upNext = rows.filter((r) => r.status !== "submitted");
  const done = rows.filter((r) => r.status === "submitted");
  const hasDiagnostic = done.some((r) => r.kind === "diagnostic");

  return (
    <div className="px-5 pb-8 pt-8">
      <h1 className="font-display text-[34px] leading-none">Tests</h1>
      <p className="mt-2 text-[14px] text-muted-foreground">Every test is built for you, from your weak areas and the board pattern.</p>

      <section className="surface-aurora relative mt-6 overflow-hidden rounded-[26px] p-5 shadow-pop">
        <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-white/10 blur-2xl" />
        <div className="relative">
          <Badge tone="ink" size="sm">
            <Sparkles /> {hasDiagnostic ? "Recommended" : "Start here"}
          </Badge>
          <h2 className="mt-3 text-[20px] font-semibold tracking-[-0.02em]">
            {hasDiagnostic ? "Practise your weakest chapters" : "Take your diagnostic test"}
          </h2>
          <p className="mt-1 text-[13.5px] leading-relaxed text-ink-muted">
            {hasDiagnostic
              ? "12 questions chosen from the chapters where you're losing the most marks."
              : "25 questions, about 35 minutes. Shows where you stand and why."}
          </p>
          <StartSelfTestButton kind={hasDiagnostic ? "practice" : "diagnostic"} variant="light" size="lg" className="mt-4" />
        </div>
      </section>

      {upNext.length > 0 && (
        <section className="mt-8">
          <SectionTitle title="Up next" />
          <div className="space-y-3 stagger">
            {upNext.map((t) => (
              <Link
                key={t.id}
                href={`/student/tests/${t.id}`}
                className="flex items-center gap-4 rounded-[22px] border border-border bg-card p-4 shadow-card transition active:scale-[0.99]"
              >
                <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-soft text-primary-soft-foreground">
                  {t.status === "in_progress" ? <Hourglass className="size-5" /> : <ClipboardList className="size-5" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-[15px] font-semibold">{t.title}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{Number(t.questionCount)} questions</span>·
                    <span className="flex items-center gap-1">
                      <Clock3 className="size-3" /> {t.durationMin} min
                    </span>
                    <span className="ml-1 flex gap-1">
                      {t.subjectIds.slice(0, 5).map((id) => (
                        <SubjectDot key={id} slot={slotBySubject.get(id) ?? 1} />
                      ))}
                    </span>
                  </div>
                </div>
                {t.status === "in_progress" ? (
                  <Badge tone="average" size="sm">
                    In progress
                  </Badge>
                ) : (
                  <ChevronRight className="size-5 text-faint-foreground" />
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8">
        <SectionTitle title="Completed" description={done.length ? `${done.length} tests` : undefined} />
        {done.length === 0 ? (
          <EmptyState icon={<CheckCircle2 />} title="Nothing completed yet" description="Your results and answer reviews will appear here." className="rounded-[22px] border border-dashed border-border" />
        ) : (
          <div className="overflow-hidden rounded-[22px] border border-border bg-card shadow-card">
            {done.map((t) => {
              const pct = t.maxScore ? Math.round(((t.score ?? 0) / t.maxScore) * 100) : 0;
              return (
                <Link key={t.id} href={`/student/tests/${t.id}/result`} className="flex items-center gap-3.5 border-b border-border px-4 py-3.5 last:border-0 active:bg-muted/60">
                  <Ring value={pct} size={44} stroke={5} tone={pct >= 80 ? "strong" : pct >= 60 ? "average" : "weak"}>
                    <span className="text-[11px] font-semibold tabular">{pct}</span>
                  </Ring>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] font-medium">{t.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {KIND_LABEL[t.kind]} · {formatDate(t.submittedAt, true)} · {t.score}/{t.maxScore}
                    </div>
                  </div>
                  <ChevronRight className="size-4 text-faint-foreground" />
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
