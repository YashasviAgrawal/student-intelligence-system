import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, Check, Clock3, Lightbulb, Minus, Sparkles, X } from "lucide-react";
import { AppBar } from "@/components/shells/mobile-shell";
import { Ring } from "@/components/charts/ring";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/primitives";
import { requireStudent } from "@/features/students/current";
import { getTestBundle } from "@/features/tests/queries";
import { SubjectIcon } from "@/features/curriculum/subject-meta";
import { classifyAnswer } from "@/lib/engine/analyze";
import { ERROR_META } from "@/features/diagnostics/labels";
import { cn, formatDuration } from "@/lib/utils";

export default async function TestResultPage({ params }: PageProps<"/student/tests/[id]/result">) {
  const { student } = await requireStudent();
  const { id } = await params;
  const bundle = await getTestBundle(id, student.id, true);
  if (!bundle) notFound();
  const { test, attempt, answers, questions } = bundle;
  if (!attempt?.submittedAt) redirect(`/student/tests/${id}`);

  const byQ = new Map(answers.map((a) => [a.questionId, a]));
  const windowSec = (attempt.deadlineAt.getTime() - attempt.startedAt.getTime()) / 1000;
  const rows = questions.map((q) => {
    const a = byQ.get(q.id);
    const answered = !!a?.selectedOptionId;
    const isCorrect = answered ? a!.selectedOptionId === q.correctOptionId : null;
    const chosen = q.options.find((o) => o.id === a?.selectedOptionId);
    const kind = classifyAnswer({
      questionId: q.id,
      attemptId: attempt.id,
      attemptAt: attempt.submittedAt!.toISOString(),
      subjectId: q.subjectId,
      chapterId: q.chapterId,
      difficulty: q.difficulty,
      skill: q.skill,
      expectedTimeSec: q.expectedTimeSec,
      timeSpentSec: a?.timeSpentSec ?? 0,
      isCorrect,
      confidence: a?.confidence ?? null,
      optionErrorType: chosen && !isCorrect ? (chosen.errorType ?? null) : null,
      misconception: chosen && !isCorrect ? (chosen.misconception ?? null) : null,
      lateInTest: a?.answeredAtSec != null ? a.answeredAtSec > windowSec * 0.9 : !answered,
    });
    return { q, a, isCorrect, chosen, kind };
  });

  const pct = attempt.maxScore ? Math.round(((attempt.score ?? 0) / attempt.maxScore) * 100) : 0;
  const correct = rows.filter((r) => r.isCorrect).length;
  const wrong = rows.filter((r) => r.isCorrect === false).length;
  const skipped = rows.filter((r) => r.isCorrect === null).length;
  const timeUsed = (attempt.submittedAt!.getTime() - attempt.startedAt.getTime()) / 1000;
  const mix = rows.reduce<Record<string, number>>((m, r) => (r.kind ? { ...m, [r.kind]: (m[r.kind] ?? 0) + 1 } : m), {});

  const bySubject = new Map<string, { code: string; short: string; slot: number; total: number; correct: number }>();
  for (const r of rows) {
    const s = bySubject.get(r.q.subjectId) ?? { code: r.q.subjectCode, short: r.q.subjectShort, slot: r.q.colorSlot, total: 0, correct: 0 };
    s.total++;
    if (r.isCorrect) s.correct++;
    bySubject.set(r.q.subjectId, s);
  }

  return (
    <div>
      <AppBar back="/student/tests" title="Result" />
      <div className="space-y-6 px-5 pb-10 pt-5">
        <section className="surface-aurora relative overflow-hidden rounded-[26px] p-6 text-center shadow-pop">
          <div className="text-xs font-medium uppercase tracking-[0.1em] text-ink-muted">{test.title}</div>
          <div className="mt-4 flex justify-center">
            <Ring value={pct} size={150} stroke={12} tone="white" track="rgb(255 255 255 / 0.14)">
              <div>
                <div className="text-[40px] font-semibold leading-none tracking-[-0.04em] tabular">{pct}%</div>
                <div className="mt-1 text-xs text-ink-muted">
                  {attempt.score}/{attempt.maxScore} marks
                </div>
              </div>
            </Ring>
          </div>
          <div className="mt-5 grid grid-cols-4 gap-2 text-center">
            {[
              [Check, correct, "correct"],
              [X, wrong, "wrong"],
              [Minus, skipped, "skipped"],
              [Clock3, formatDuration(timeUsed), "time"],
            ].map(([Icon, v, l], i) => {
              const I = Icon as typeof Check;
              return (
                <div key={i} className="rounded-2xl bg-white/[0.07] px-1 py-2.5 ring-1 ring-inset ring-white/10">
                  <I className="mx-auto size-4 text-ink-muted" />
                  <div className="mt-1 text-[15px] font-semibold tabular">{v as string}</div>
                  <div className="text-[10.5px] text-ink-muted">{l as string}</div>
                </div>
              );
            })}
          </div>
        </section>

        {Object.keys(mix).length > 0 && (
          <section className="rounded-[22px] border border-border bg-card p-4 shadow-card">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold">
              <Sparkles className="size-4 text-primary" /> Why marks were lost
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">Based on your answers, confidence and timing.</p>
            <div className="mt-4 space-y-2.5">
              {(Object.keys(ERROR_META) as (keyof typeof ERROR_META)[])
                .filter((k) => mix[k])
                .map((k) => {
                  const m = ERROR_META[k];
                  return (
                    <div key={k} className="flex items-start gap-3 rounded-2xl bg-muted/60 p-3">
                      <span className={cn("grid size-8 shrink-0 place-items-center rounded-xl", m.chip)}>
                        <m.icon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex justify-between text-[14px] font-medium">
                          {m.label}
                          <span className="tabular">{mix[k]}</span>
                        </div>
                        <div className="text-[12.5px] leading-relaxed text-muted-foreground">{m.meaning}</div>
                      </div>
                    </div>
                  );
                })}
            </div>
            <Button asChild variant="soft" block className="mt-4">
              <Link href="/student/insights">
                See your full analysis <ArrowRight />
              </Link>
            </Button>
          </section>
        )}

        <section className="rounded-[22px] border border-border bg-card p-4 shadow-card">
          <h2 className="text-[15px] font-semibold">By subject</h2>
          <div className="mt-3 space-y-3.5">
            {[...bySubject.values()].map((s) => {
              const p = Math.round((s.correct / s.total) * 100);
              return (
                <div key={s.code} className="flex items-center gap-3">
                  <SubjectIcon code={s.code} slot={s.slot} size={30} />
                  <div className="flex-1">
                    <div className="mb-1.5 flex justify-between text-[13px]">
                      <span className="font-medium">{s.short}</span>
                      <span className="tabular text-muted-foreground">
                        {s.correct}/{s.total}
                      </span>
                    </div>
                    <ProgressBar value={p} tone={p >= 80 ? "strong" : p >= 60 ? "average" : "weak"} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-[15px] font-semibold">Review answers</h2>
          <ol className="space-y-3">
            {rows.map(({ q, a, isCorrect, chosen, kind }, i) => (
              <li key={q.id} className="rounded-[22px] border border-border bg-card p-4 shadow-xs">
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full text-white",
                      isCorrect ? "bg-strong" : isCorrect === false ? "bg-weak" : "bg-faint-foreground",
                    )}
                  >
                    {isCorrect ? <Check className="size-4" /> : isCorrect === false ? <X className="size-4" /> : <Minus className="size-4" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11.5px] text-muted-foreground">
                      Q{i + 1} · {q.subjectShort} · {q.chapterName}
                    </div>
                    <p className="mt-1 whitespace-pre-line text-[14px] leading-relaxed">{q.stem}</p>
                  </div>
                </div>
                <div className="mt-3 space-y-1.5 pl-10 text-[13px]">
                  {chosen && !isCorrect && (
                    <div className="rounded-xl bg-weak-soft px-3 py-2 text-weak-ink">
                      Your answer: {chosen.text}
                      {a?.confidence && <span className="opacity-70"> · marked “{a.confidence === "sure" ? "Sure" : a.confidence === "unsure" ? "Not sure" : "Guessing"}”</span>}
                    </div>
                  )}
                  <div className="rounded-xl bg-strong-soft px-3 py-2 text-strong-ink">
                    Correct: {q.options.find((o) => o.id === q.correctOptionId)?.text}
                  </div>
                  {chosen?.misconception && !isCorrect && (
                    <div className="flex gap-2 rounded-xl border border-dashed border-border px-3 py-2 text-muted-foreground">
                      <Lightbulb className="mt-0.5 size-3.5 shrink-0 text-average-ink" />
                      <span>
                        <span className="font-medium text-foreground">Likely misconception:</span> {chosen.misconception}
                      </span>
                    </div>
                  )}
                  {q.explanation && <p className="px-1 pt-1 leading-relaxed text-muted-foreground">{q.explanation}</p>}
                  {kind && (
                    <Badge size="sm" tone={ERROR_META[kind].tone} className="mt-1">
                      {ERROR_META[kind].label}
                    </Badge>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
