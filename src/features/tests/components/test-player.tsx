"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, CircleCheck, Flag, LayoutGrid, Send, Timer, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/dialog";
import { SubjectIcon } from "@/features/curriculum/subject-meta";
import { cn } from "@/lib/utils";
import { saveAnswerAction, submitAttemptAction } from "../actions";

type Q = {
  id: string;
  stem: string;
  kind: string;
  options: { id: string; text: string }[];
  difficulty: string;
  chapterName: string;
  subjectCode: string;
  subjectShort: string;
  colorSlot: number;
  pyqYears: number[];
};
type Conf = "sure" | "unsure" | "guess";
type A = { selectedOptionId: string | null; confidence: Conf | null; flagged: boolean; timeSpentSec: number; changes: number; answeredAtSec: number | null };

const LETTERS = ["A", "B", "C", "D"];
const CONF: { v: Conf; label: string; hint: string }[] = [
  { v: "sure", label: "Sure", hint: "I know this" },
  { v: "unsure", label: "Not sure", hint: "Half-remembered" },
  { v: "guess", label: "Guessing", hint: "No idea" },
];

export function TestPlayer({
  title,
  attemptId,
  startedAt,
  deadlineAt,
  questions,
  initial,
}: {
  title: string;
  attemptId: string;
  startedAt: number;
  deadlineAt: number;
  questions: Q[];
  initial: Record<string, A>;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(() => {
    const firstOpen = questions.findIndex((q) => !initial[q.id]?.selectedOptionId);
    return firstOpen === -1 ? 0 : firstOpen;
  });
  const [answers, setAnswers] = useState<Record<string, A>>(initial);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(0);
  const [submitting, startSubmit] = useTransition();
  const enteredAt = useRef<number>(0);
  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const q = questions[index];
  const a: A = answers[q.id] ?? { selectedOptionId: null, confidence: null, flagged: false, timeSpentSec: 0, changes: 0, answeredAtSec: null };

  const persist = useCallback(
    (qid: string, ans: A) => {
      setSaving((n) => n + 1);
      saveAnswerAction({ attemptId, questionId: qid, ...ans })
        .catch(() => toast.error("Couldn't save. Check your connection."))
        .finally(() => setSaving((n) => n - 1));
    },
    [attemptId],
  );

  /** Fold the time spent on the current question into its answer, then persist. */
  const commitTime = useCallback(
    (qid: string) => {
      const now = Date.now();
      const spent = enteredAt.current ? (now - enteredAt.current) / 1000 : 0;
      enteredAt.current = now;
      const prev = answersRef.current[qid] ?? { selectedOptionId: null, confidence: null, flagged: false, timeSpentSec: 0, changes: 0, answeredAtSec: null };
      const next = { ...prev, timeSpentSec: Math.round((prev.timeSpentSec + spent) * 10) / 10 };
      setAnswers((s) => ({ ...s, [qid]: next }));
      persist(qid, next);
      return next;
    },
    [persist],
  );

  useEffect(() => {
    enteredAt.current = Date.now();
  }, [index]);

  const doSubmit = useCallback(() => {
    commitTime(questions[index].id);
    startSubmit(async () => {
      await submitAttemptAction(attemptId);
    });
  }, [attemptId, commitTime, index, questions]);

  // Countdown; auto-submit at zero.
  const submittedRef = useRef(false);
  useEffect(() => {
    const tick = () => {
      const left = Math.max(0, Math.round((deadlineAt - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0 && !submittedRef.current) {
        submittedRef.current = true;
        toast("Time's up. Submitting your answers…");
        doSubmit();
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [deadlineAt, doSubmit]);

  // Save time when the tab is hidden (switching apps on a phone).
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && commitTime(questions[index].id);
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [commitTime, index, questions]);

  function update(patch: Partial<A>) {
    const next: A = { ...a, ...patch };
    if (patch.selectedOptionId !== undefined) {
      if (a.selectedOptionId && patch.selectedOptionId !== a.selectedOptionId) next.changes = a.changes + 1;
      next.answeredAtSec = Math.round((Date.now() - startedAt) / 1000);
    }
    setAnswers((s) => ({ ...s, [q.id]: next }));
    persist(q.id, next);
  }

  function go(to: number) {
    if (to < 0 || to >= questions.length) return;
    commitTime(q.id);
    setIndex(to);
    setPaletteOpen(false);
    window.scrollTo({ top: 0 });
  }

  // Keyboard shortcuts on desktop.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) update({ selectedOptionId: q.options[n - 1].id });
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const answeredCount = useMemo(() => questions.filter((x) => answers[x.id]?.selectedOptionId).length, [answers, questions]);
  const flaggedCount = useMemo(() => questions.filter((x) => answers[x.id]?.flagged).length, [answers, questions]);
  const lowTime = remaining != null && remaining < 120;
  const mm = remaining == null ? "--" : String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = remaining == null ? "--" : String(remaining % 60).padStart(2, "0");
  const isLast = index === questions.length - 1;

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-canvas/90 pt-safe backdrop-blur-xl">
        <div className="flex h-14 items-center gap-2 px-3">
          <button
            onClick={() => {
              commitTime(q.id);
              router.push("/student/tests");
            }}
            className="grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-muted"
            aria-label="Leave test (progress is saved)"
          >
            <X className="size-5" />
          </button>
          <div className="min-w-0 flex-1 truncate text-center text-[13px] font-medium text-muted-foreground">{title}</div>
          <div
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold tabular transition-colors",
              lowTime ? "bg-weak-soft text-weak-ink" : "bg-muted text-foreground",
            )}
            aria-live="polite"
            aria-label={`Time remaining ${mm} minutes ${ss} seconds`}
          >
            <Timer className="size-3.5" /> {mm}:{ss}
          </div>
        </div>
        <div className="flex gap-[3px] px-4 pb-2.5" aria-hidden>
          {questions.map((x, i) => (
            <div
              key={x.id}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors",
                i === index ? "bg-foreground" : answers[x.id]?.selectedOptionId ? "bg-primary" : answers[x.id]?.flagged ? "bg-average" : "bg-border",
              )}
            />
          ))}
        </div>
      </header>

      {/* Question */}
      <main key={q.id} className="flex-1 animate-fade-up px-5 pb-48 pt-5">
        <div className="mb-4 flex items-center gap-2.5">
          <SubjectIcon code={q.subjectCode} slot={q.colorSlot} size={30} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12px] font-medium text-muted-foreground">
              {q.subjectShort} · {q.chapterName}
            </div>
            <div className="text-[12px] text-faint-foreground">
              Question {index + 1} of {questions.length}
              {q.pyqYears.length > 0 && ` · Asked in boards ${q.pyqYears[0]}`}
            </div>
          </div>
          <button
            onClick={() => update({ flagged: !a.flagged })}
            className={cn(
              "flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition",
              a.flagged ? "border-average bg-average-soft text-average-ink" : "border-border text-muted-foreground hover:bg-muted",
            )}
            aria-pressed={a.flagged}
          >
            <Flag className="size-3.5" /> {a.flagged ? "Flagged" : "Flag"}
          </button>
        </div>

        <h1 className="whitespace-pre-line text-[18px] font-medium leading-[1.55] tracking-[-0.01em]">{q.stem}</h1>

        <div className="mt-6 space-y-2.5" role="radiogroup" aria-label="Options">
          {q.options.map((o, i) => {
            const on = a.selectedOptionId === o.id;
            return (
              <button
                key={o.id}
                role="radio"
                aria-checked={on}
                onClick={() => update({ selectedOptionId: o.id })}
                className={cn(
                  "flex w-full items-start gap-3.5 rounded-[18px] border p-4 text-left transition-all duration-150 active:scale-[0.99]",
                  on ? "border-primary bg-primary-soft shadow-[0_0_0_3px_oklch(0.51_0.21_277/0.12)]" : "border-border bg-card shadow-xs hover:border-border-strong",
                )}
              >
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-semibold transition",
                    on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                  )}
                >
                  {LETTERS[i]}
                </span>
                <span className={cn("pt-0.5 text-[15px] leading-relaxed", on && "font-medium")}>{o.text}</span>
              </button>
            );
          })}
        </div>

        {a.selectedOptionId && (
          <div className="mt-6 animate-fade-up rounded-[20px] border border-border bg-card p-4 shadow-xs">
            <div className="mb-3 text-[13px] font-medium">How sure are you?</div>
            <div className="grid grid-cols-3 gap-2">
              {CONF.map((c) => (
                <button
                  key={c.v}
                  onClick={() => update({ confidence: c.v })}
                  aria-pressed={a.confidence === c.v}
                  className={cn(
                    "rounded-xl border px-2 py-2.5 text-center transition-all active:scale-[0.97]",
                    a.confidence === c.v ? "border-foreground bg-foreground text-canvas" : "border-border bg-canvas hover:border-border-strong",
                  )}
                >
                  <div className="text-[13.5px] font-semibold">{c.label}</div>
                  <div className={cn("text-[11px]", a.confidence === c.v ? "opacity-70" : "text-muted-foreground")}>{c.hint}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Bottom bar */}
      <footer className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md border-t border-border bg-card/90 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 backdrop-blur-xl">
        <div className="mb-2.5 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>
            {answeredCount}/{questions.length} answered{flaggedCount ? ` · ${flaggedCount} flagged` : ""}
          </span>
          <span className={cn("transition-opacity", saving ? "opacity-100" : "opacity-60")}>{saving ? "Saving…" : "All changes saved"}</span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="icon" className="size-12 rounded-2xl" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous question">
            <ChevronLeft className="size-5" />
          </Button>
          <Button variant="secondary" size="icon" className="size-12 rounded-2xl" onClick={() => setPaletteOpen(true)} aria-label="All questions">
            <LayoutGrid className="size-5" />
          </Button>
          {isLast ? (
            <Button size="xl" className="flex-1" onClick={() => setConfirmOpen(true)}>
              Finish <Send />
            </Button>
          ) : (
            <Button size="xl" className="flex-1" onClick={() => go(index + 1)}>
              {a.selectedOptionId ? "Next" : "Skip for now"} <ChevronRight />
            </Button>
          )}
        </div>
      </footer>

      <Sheet open={paletteOpen} onOpenChange={setPaletteOpen}>
        <SheetContent title="All questions" description={`${answeredCount} answered · ${flaggedCount} flagged · ${questions.length - answeredCount} left`}>
          <div className="grid grid-cols-6 gap-2 pt-2">
            {questions.map((x, i) => {
              const ans = answers[x.id];
              return (
                <button
                  key={x.id}
                  onClick={() => go(i)}
                  className={cn(
                    "relative grid aspect-square place-items-center rounded-xl text-[14px] font-semibold tabular transition active:scale-95",
                    ans?.selectedOptionId ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                    i === index && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
                  )}
                  aria-label={`Question ${i + 1}${ans?.selectedOptionId ? ", answered" : ""}${ans?.flagged ? ", flagged" : ""}`}
                >
                  {i + 1}
                  {ans?.flagged && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-average ring-2 ring-card" />}
                </button>
              );
            })}
          </div>
          <div className="mt-5 flex gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-primary" /> Answered</span>
            <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-muted ring-1 ring-border" /> Not answered</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-average" /> Flagged</span>
          </div>
          <Button block size="lg" className="mt-5" onClick={() => { setPaletteOpen(false); setConfirmOpen(true); }}>
            Finish test
          </Button>
        </SheetContent>
      </Sheet>

      <Sheet open={confirmOpen} onOpenChange={setConfirmOpen}>
        <SheetContent title="Submit your test?" description="You can't change answers after submitting.">
          <div className="grid grid-cols-3 gap-2 pt-2 text-center">
            <div className="rounded-2xl bg-primary-soft p-3">
              <div className="text-xl font-semibold tabular text-primary-soft-foreground">{answeredCount}</div>
              <div className="text-[11px] text-muted-foreground">answered</div>
            </div>
            <div className="rounded-2xl bg-muted p-3">
              <div className="text-xl font-semibold tabular">{questions.length - answeredCount}</div>
              <div className="text-[11px] text-muted-foreground">unanswered</div>
            </div>
            <div className="rounded-2xl bg-average-soft p-3">
              <div className="text-xl font-semibold tabular text-average-ink">{flaggedCount}</div>
              <div className="text-[11px] text-muted-foreground">flagged</div>
            </div>
          </div>
          {questions.length - answeredCount > 0 && (
            <p className="mt-3 text-center text-[13px] text-muted-foreground">Unanswered questions count as not attempted.</p>
          )}
          <div className="mt-5 grid gap-2">
            <Button size="xl" block loading={submitting} onClick={doSubmit}>
              <CircleCheck /> Submit and see my results
            </Button>
            <Button variant="ghost" size="lg" block onClick={() => setConfirmOpen(false)}>
              Keep working
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
