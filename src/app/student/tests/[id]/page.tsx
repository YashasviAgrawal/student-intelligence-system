import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BadgeCheck, Clock3, Flag, Gauge, ListChecks, Sparkles } from "lucide-react";
import { AppBar } from "@/components/shells/mobile-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireStudent } from "@/features/students/current";
import { getTestBundle } from "@/features/tests/queries";
import { BeginAttemptButton } from "@/features/tests/components/start-buttons";
import { SubjectIcon } from "@/features/curriculum/subject-meta";

export default async function TestIntroPage({ params }: PageProps<"/student/tests/[id]">) {
  const { student } = await requireStudent();
  const { id } = await params;
  const bundle = await getTestBundle(id, student.id);
  if (!bundle) notFound();
  if (bundle.attempt?.submittedAt) redirect(`/student/tests/${id}/result`);
  const { test, questions, attempt } = bundle;
  const subj = new Map(student.subjects.map((s) => [s.subjectId, s]));
  const subjectLines = test.personalisation.lines.filter((l) => !l.chapterId);
  const chapterLines = test.personalisation.lines.filter((l) => l.chapterId).slice(0, 4);

  return (
    <div className="flex min-h-dvh flex-col">
      <AppBar back="/student/tests" title="" transparent />
      <div className="flex-1 px-5 pb-36">
        <Badge tone="primary" size="sm" className="capitalize">
          {test.kind}
        </Badge>
        <h1 className="mt-3 font-display text-[36px] leading-[1.05]">{test.title}</h1>

        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {[
            [ListChecks, `${questions.length}`, "questions"],
            [Clock3, `${test.durationMin}`, "minutes"],
            [Gauge, `${subjectLines.length}`, subjectLines.length === 1 ? "subject" : "subjects"],
          ].map(([Icon, v, l], i) => {
            const I = Icon as typeof Clock3;
            return (
              <div key={i} className="rounded-2xl border border-border bg-card p-3 shadow-xs">
                <I className="size-4 text-muted-foreground" />
                <div className="mt-2 text-xl font-semibold tabular">{v as string}</div>
                <div className="text-xs text-muted-foreground">{l as string}</div>
              </div>
            );
          })}
        </div>

        <section className="mt-6 rounded-[22px] border border-border bg-card p-4 shadow-card">
          <div className="flex items-center gap-2 text-[13px] font-semibold">
            <Sparkles className="size-4 text-primary" /> How this test was made for you
          </div>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{test.personalisation.summary}</p>
          <ul className="mt-4 space-y-3">
            {subjectLines.map((l) => {
              const s = subj.get(l.subjectId);
              return (
                <li key={l.subjectId} className="flex gap-3">
                  {s && <SubjectIcon code={s.code} slot={s.colorSlot} size={30} />}
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between text-[13.5px] font-medium">
                      {l.label}
                      <span className="tabular text-muted-foreground">{l.count} Qs</span>
                    </div>
                    <div className="text-xs leading-relaxed text-muted-foreground">{l.why}</div>
                  </div>
                </li>
              );
            })}
          </ul>
          {chapterLines.length > 0 && (
            <div className="mt-4 border-t border-dashed border-border pt-3">
              <div className="mb-2 text-xs font-medium text-muted-foreground">Extra focus on</div>
              <div className="flex flex-wrap gap-1.5">
                {chapterLines.map((l) => (
                  <Badge key={l.chapterId} tone="neutral" size="sm">
                    {l.label} · {l.count}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="mt-6 space-y-3">
          <h2 className="text-[13px] font-semibold text-muted-foreground">Before you start</h2>
          {[
            [BadgeCheck, "Rate your confidence", "After each answer, tap Sure, Not sure or Guessing. It's how we tell a careless slip from a concept gap."],
            [Flag, "Flag and come back", "Unsure? Flag it and move on. The palette shows what's left."],
            [Clock3, "Your progress saves itself", "You can leave and resume, but the timer keeps running."],
          ].map(([Icon, t, d], i) => {
            const I = Icon as typeof Flag;
            return (
              <div key={i} className="flex gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
                  <I className="size-4" />
                </span>
                <div>
                  <div className="text-[14px] font-medium">{t as string}</div>
                  <div className="text-[13px] leading-relaxed text-muted-foreground">{d as string}</div>
                </div>
              </div>
            );
          })}
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 mx-auto w-full max-w-md bg-gradient-to-t from-canvas via-canvas to-transparent px-5 pb-4 pt-6">
        {attempt ? (
          <Button asChild size="xl" block>
            <Link href={`/student/tests/${test.id}/take`}>Resume test</Link>
          </Button>
        ) : (
          <BeginAttemptButton testId={test.id} size="xl" block />
        )}
      </div>
    </div>
  );
}
