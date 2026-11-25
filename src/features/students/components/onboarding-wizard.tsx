"use client";

import { useMemo, useState, useTransition } from "react";
import { ArrowLeft, ArrowRight, Check, Clock3, Compass, Sparkles, Target } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/form";
import { SubjectIcon } from "@/features/curriculum/subject-meta";
import { ASPIRATIONS, gradeFor } from "@/lib/grades";
import { cn } from "@/lib/utils";
import type { Rating } from "@/lib/db/schema";
import { completeOnboardingAction, type OnboardingPayload } from "../actions";
import { DEFAULT_HABITS, LABELS, RESOURCES, weeklyStudyHours, type StudyHabits } from "../habits";
import { Chips, Scale, Stepper } from "./stepper";

type Subj = { subjectId: string; code: string; name: string; shortName: string; colorSlot: number };

export type WizardInitial = {
  firstName: string;
  isEdit: boolean;
  about: OnboardingPayload["about"];
  class9: Record<string, number | null>;
  ratings: Record<string, Rating>;
  target: { overall: number; perSubject: Record<string, number>; aspiration: string; motivation: string };
  habits: StudyHabits | null;
};

const STEPS = ["About you", "Class 9 marks", "How you feel", "Your target", "Study habits"] as const;

export function OnboardingWizard({ subjects, initial }: { subjects: Subj[]; initial: WizardInitial }) {
  const [step, setStep] = useState(initial.isEdit ? 1 : 0); // 0 = welcome
  const [about, setAbout] = useState(initial.about);
  const [class9, setClass9] = useState<Record<string, number | null>>(initial.class9);
  const [ratings, setRatings] = useState<Record<string, Rating>>(initial.ratings);
  const [overall, setOverall] = useState(initial.target.overall);
  const [perSubject, setPerSubject] = useState<Record<string, number>>(initial.target.perSubject);
  const [touchedSubjects, setTouchedSubjects] = useState(initial.isEdit);
  const [aspiration, setAspiration] = useState(initial.target.aspiration);
  const [motivation, setMotivation] = useState(initial.target.motivation);
  const [habits, setHabits] = useState<StudyHabits>(initial.habits ?? DEFAULT_HABITS);
  const [pending, startTransition] = useTransition();

  // Until the student edits subject targets, derive them from the overall target and self-rating.
  const subjectTargets = useMemo(() => {
    if (touchedSubjects) return perSubject;
    const out: Record<string, number> = {};
    for (const s of subjects) {
      const r = ratings[s.subjectId];
      const delta = r === "strong" ? 3 : r === "weak" ? -4 : 0;
      out[s.subjectId] = Math.max(33, Math.min(100, Math.round(overall + delta)));
    }
    return out;
  }, [touchedSubjects, perSubject, subjects, ratings, overall]);

  const canContinue =
    step === 0 ||
    (step === 1 && about.school.trim().length >= 2) ||
    step === 2 ||
    (step === 3 && subjects.every((s) => ratings[s.subjectId])) ||
    step === 4 ||
    step === 5;

  function next() {
    if (step < 5) {
      setStep(step + 1);
      window.scrollTo({ top: 0 });
      return;
    }
    startTransition(async () => {
      const res = await completeOnboardingAction({
        about,
        class9,
        ratings,
        target: { overall, perSubject: subjectTargets, aspiration, motivation },
        habits,
      });
      if (res?.error) toast.error(res.error);
    });
  }

  const setH = <K extends keyof StudyHabits>(k: K, v: StudyHabits[K]) => setHabits((h) => ({ ...h, [k]: v }));

  if (step === 0) return <Welcome name={initial.firstName} onStart={() => setStep(1)} />;

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Progress header */}
      <header className="sticky top-0 z-20 bg-canvas/85 px-5 pb-3 pt-safe backdrop-blur-xl">
        <div className="flex h-12 items-center gap-3">
          <button
            onClick={() => setStep(step - 1)}
            disabled={initial.isEdit && step === 1}
            className="grid size-9 place-items-center rounded-full transition hover:bg-muted disabled:opacity-0"
            aria-label="Back"
          >
            <ArrowLeft className="size-5" />
          </button>
          <div className="flex flex-1 gap-1.5" aria-hidden>
            {STEPS.map((_, i) => (
              <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: i + 1 < step ? "100%" : i + 1 === step ? "50%" : "0%" }}
                />
              </div>
            ))}
          </div>
          <span className="w-9 text-right text-xs font-medium tabular text-muted-foreground">
            {step}/{STEPS.length}
          </span>
        </div>
      </header>

      <main key={step} className="flex-1 animate-fade-up px-5 pb-40 pt-4">
        {step === 1 && (
          <Step eyebrow="Step 1" title="A little about you" sub="So your mentor knows who they're working with.">
            <div className="space-y-4">
              <TextField label="School" value={about.school} onChange={(v) => setAbout({ ...about, school: v })} placeholder="e.g. Delhi Public School, R.K. Puram" />
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Section" value={about.section ?? ""} onChange={(v) => setAbout({ ...about, section: v })} placeholder="10-B" optional />
                <TextField label="City" value={about.city ?? ""} onChange={(v) => setAbout({ ...about, city: v })} placeholder="Bengaluru" optional />
              </div>
              <TextField label="Date of birth" type="date" value={about.dateOfBirth ?? ""} onChange={(v) => setAbout({ ...about, dateOfBirth: v })} optional />
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Parent / guardian" value={about.guardianName ?? ""} onChange={(v) => setAbout({ ...about, guardianName: v })} placeholder="Name" optional />
                <TextField label="Their phone" type="tel" value={about.guardianPhone ?? ""} onChange={(v) => setAbout({ ...about, guardianPhone: v })} placeholder="+91" optional />
              </div>
            </div>
          </Step>
        )}

        {step === 2 && (
          <Step eyebrow="Step 2" title="Your Class 9 marks" sub="Your starting point. Rough percentages are fine; skip any you don't remember.">
            <div className="space-y-2.5">
              {subjects.map((s) => {
                const v = class9[s.subjectId];
                return (
                  <div key={s.subjectId} className="flex items-center gap-3 rounded-[20px] border border-border bg-card p-3 pl-3.5 shadow-xs">
                    <SubjectIcon code={s.code} slot={s.colorSlot} size={38} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px] font-medium">{s.shortName}</div>
                      {v != null && <div className="text-xs text-muted-foreground">Grade {gradeFor(v)}</div>}
                    </div>
                    <div className="relative w-24">
                      <input
                        inputMode="decimal"
                        type="number"
                        min={0}
                        max={100}
                        value={v ?? ""}
                        placeholder="–"
                        onChange={(e) => {
                          const n = e.target.value === "" ? null : Math.min(100, Math.max(0, Number(e.target.value)));
                          setClass9({ ...class9, [s.subjectId]: n });
                        }}
                        className="h-11 w-full rounded-xl border border-input bg-canvas pl-3 pr-7 text-right text-[16px] font-semibold tabular outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/12"
                        aria-label={`${s.name} Class 9 percentage`}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Step>
        )}

        {step === 3 && (
          <Step eyebrow="Step 3" title="How do you feel about each subject?" sub="Be honest. We'll compare this with your diagnostic: the gaps are often the most useful insight.">
            <div className="space-y-2.5">
              {subjects.map((s) => (
                <div key={s.subjectId} className="rounded-[20px] border border-border bg-card p-3.5 shadow-xs">
                  <div className="mb-3 flex items-center gap-3">
                    <SubjectIcon code={s.code} slot={s.colorSlot} size={32} />
                    <span className="text-[14px] font-medium">{s.shortName}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ["weak", "Struggling", "bg-weak-soft text-weak-ink border-weak/50"],
                        ["average", "Okay", "bg-average-soft text-average-ink border-average/60"],
                        ["strong", "Confident", "bg-strong-soft text-strong-ink border-strong/50"],
                      ] as const
                    ).map(([val, label, on]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setRatings({ ...ratings, [s.subjectId]: val })}
                        aria-pressed={ratings[s.subjectId] === val}
                        className={cn(
                          "h-10 rounded-xl border text-[13px] font-medium transition-all active:scale-[0.97]",
                          ratings[s.subjectId] === val ? on : "border-border bg-canvas text-muted-foreground hover:border-border-strong",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Step>
        )}

        {step === 4 && (
          <Step eyebrow="Step 4" title="Set your board target" sub="Ambitious but believable. You can change it any time.">
            <div className="rounded-[26px] surface-aurora p-6 text-center shadow-pop">
              <div className="text-xs font-medium uppercase tracking-[0.1em] text-ink-muted">Overall target</div>
              <div className="mt-2 flex items-baseline justify-center gap-1">
                <span className="text-[64px] font-semibold leading-none tracking-[-0.05em] tabular">{overall}</span>
                <span className="text-2xl text-ink-muted">%</span>
              </div>
              <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-xs font-medium ring-1 ring-inset ring-white/15">
                <Target className="size-3.5" /> CBSE grade {gradeFor(overall)}
              </div>
              <input
                type="range"
                min={40}
                max={100}
                value={overall}
                onChange={(e) => setOverall(Number(e.target.value))}
                className="range mt-6 [--muted:rgb(255_255_255/0.15)] [--primary:#fff]"
                style={{ ["--fill" as string]: `${((overall - 40) / 60) * 100}%` }}
                aria-label="Overall target percentage"
              />
              <div className="mt-2 flex justify-between text-[11px] text-ink-muted">
                <span>40%</span>
                <span>100%</span>
              </div>
            </div>

            <h3 className="mb-2 mt-7 text-[13px] font-semibold text-muted-foreground">Subject targets</h3>
            <div className="divide-y divide-border rounded-[20px] border border-border bg-card shadow-xs">
              {subjects.map((s) => (
                <div key={s.subjectId} className="flex items-center gap-3 px-3.5 py-2.5">
                  <SubjectIcon code={s.code} slot={s.colorSlot} size={30} />
                  <span className="flex-1 text-[14px] font-medium">{s.shortName}</span>
                  <Stepper
                    label={`${s.shortName} target`}
                    value={subjectTargets[s.subjectId] ?? overall}
                    min={33}
                    max={100}
                    suffix="%"
                    onChange={(v) => {
                      setTouchedSubjects(true);
                      setPerSubject({ ...subjectTargets, [s.subjectId]: v });
                    }}
                  />
                </div>
              ))}
            </div>

            <h3 className="mb-2 mt-7 text-[13px] font-semibold text-muted-foreground">After Class 10, I’m aiming for</h3>
            <Chips options={ASPIRATIONS.map((a) => ({ value: a, label: a }))} value={aspiration} onChange={setAspiration} />
            <h3 className="mb-2 mt-7 text-[13px] font-semibold text-muted-foreground">
              Why does this target matter to you? <span className="font-normal text-faint-foreground">Optional</span>
            </h3>
            <Textarea
              value={motivation}
              onChange={(e) => setMotivation(e.target.value)}
              placeholder="I want to get into the science stream at my school…"
              className="rounded-2xl"
            />
          </Step>
        )}

        {step === 5 && (
          <Step eyebrow="Step 5" title="How you study today" sub="This is how we figure out *why* a subject is weak, not just *that* it is.">
            <div className="space-y-4">
              <Group title="Your time" icon={<Clock3 />}>
                <Row label="Self-study on a school day">
                  <Stepper label="weekday hours" value={habits.weekdayHours} onChange={(v) => setH("weekdayHours", v)} min={0} max={12} step={0.5} suffix="h" />
                </Row>
                <Row label="Self-study on a weekend day">
                  <Stepper label="weekend hours" value={habits.weekendHours} onChange={(v) => setH("weekendHours", v)} min={0} max={14} step={0.5} suffix="h" />
                </Row>
                <Row label="Sleep per night">
                  <Stepper label="sleep hours" value={habits.sleepHours} onChange={(v) => setH("sleepHours", v)} min={4} max={11} step={0.5} suffix="h" />
                </Row>
                <p className="rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
                  That’s about <span className="font-semibold text-foreground">{weeklyStudyHours(habits)} hours</span> of self-study a week.
                </p>
              </Group>

              <Group title="When do you focus best?">
                <Chips options={opts(LABELS.bestTime)} value={habits.bestTime} onChange={(v) => setH("bestTime", v)} />
              </Group>
              <Group title="How long can you study before a break?">
                <Chips options={opts(LABELS.focusSpan)} value={habits.focusSpan} onChange={(v) => setH("focusSpan", v)} />
              </Group>
              <Group title="How often do you revise old chapters?">
                <Chips options={opts(LABELS.revision)} value={habits.revision} onChange={(v) => setH("revision", v)} />
              </Group>
              <Group title="Do you practise writing full answers?">
                <Chips options={opts(LABELS.writtenPractice)} value={habits.writtenPractice} onChange={(v) => setH("writtenPractice", v)} />
              </Group>
              <Group title="What do you study from?" hint="Pick all that apply">
                <Chips
                  multiple
                  options={RESOURCES.map((r) => ({ value: r, label: LABELS.resources[r] }))}
                  value={habits.resources}
                  onChange={(r) =>
                    setH("resources", habits.resources.includes(r) ? habits.resources.filter((x) => x !== r) : [...habits.resources, r])
                  }
                />
              </Group>
              <Group title="You learn best by">
                <Chips options={opts(LABELS.learningStyle)} value={habits.learningStyle} onChange={(v) => setH("learningStyle", v)} />
              </Group>
              <Group title="Do you go to tuition or coaching?">
                <Chips
                  options={[
                    { value: "yes", label: "Yes" },
                    { value: "no", label: "No" },
                  ]}
                  value={habits.tuition ? "yes" : "no"}
                  onChange={(v) => setH("tuition", v === "yes")}
                />
                {habits.tuition && (
                  <Chips
                    multiple
                    className="mt-3"
                    options={subjects.map((s) => ({ value: s.code, label: s.shortName }))}
                    value={habits.tuitionSubjects}
                    onChange={(c) =>
                      setH(
                        "tuitionSubjects",
                        habits.tuitionSubjects.includes(c) ? habits.tuitionSubjects.filter((x) => x !== c) : [...habits.tuitionSubjects, c],
                      )
                    }
                  />
                )}
              </Group>
              <Group title="How often does your phone pull you away while studying?">
                <Scale label="Phone distraction" value={habits.phoneDistraction} onChange={(v) => setH("phoneDistraction", v)} low="Never" high="All the time" />
              </Group>
              <Group title="How nervous do you get before or during exams?">
                <Scale label="Exam anxiety" value={habits.examAnxiety} onChange={(v) => setH("examAnxiety", v)} low="Calm" high="Very anxious" />
              </Group>
            </div>
          </Step>
        )}
      </main>

      {/* Sticky CTA */}
      <div className="fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md bg-gradient-to-t from-canvas via-canvas/95 to-transparent px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-6">
        <Button size="xl" block onClick={next} disabled={!canContinue} loading={pending}>
          {step === 5 ? (
            <>
              {initial.isEdit ? "Save changes" : "Build my profile"} <Check />
            </>
          ) : (
            <>
              Continue <ArrowRight />
            </>
          )}
        </Button>
        {step === 3 && !canContinue && (
          <p className="mt-2 text-center text-xs text-muted-foreground">Rate every subject to continue</p>
        )}
      </div>
    </div>
  );
}

function opts<T extends string>(rec: Record<T, string>) {
  return (Object.keys(rec) as T[]).map((k) => ({ value: k, label: rec[k] }));
}

function Step({ eyebrow, title, sub, children }: { eyebrow: string; title: string; sub: string; children: React.ReactNode }) {
  const parts = sub.split("*");
  return (
    <section>
      <div className="mb-1 text-xs font-semibold uppercase tracking-[0.1em] text-primary">{eyebrow}</div>
      <h1 className="font-display text-[34px] leading-[1.08] tracking-[-0.01em]">{title}</h1>
      <p className="mb-6 mt-2 text-[14.5px] leading-relaxed text-muted-foreground">
        {parts.map((p, i) => (i % 2 ? <em key={i} className="text-foreground">{p}</em> : p))}
      </p>
      {children}
    </section>
  );
}

function Group({ title, hint, icon, children }: { title: string; hint?: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-[22px] border border-border bg-card p-4 shadow-xs">
      <div className="mb-3 flex items-center gap-2">
        {icon && <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>}
        <h3 className="text-[14px] font-semibold">{title}</h3>
        {hint && <span className="text-xs text-faint-foreground">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <span className="text-[13.5px]">{label}</span>
      {children}
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  optional,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  optional?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium">
        {label}
        {optional && <span className="text-xs font-normal text-faint-foreground">Optional</span>}
      </span>
      <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="h-12 rounded-xl text-[15px]" />
    </label>
  );
}

function Welcome({ name, onStart }: { name: string; onStart: () => void }) {
  return (
    <div className="surface-aurora relative flex min-h-dvh flex-col overflow-hidden px-6 pb-[max(env(safe-area-inset-bottom),24px)] pt-[max(env(safe-area-inset-top),24px)]">
      <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />
      <div className="relative flex flex-1 flex-col justify-center animate-fade-up">
        <div className="mb-8 grid size-14 place-items-center rounded-2xl bg-white/12 ring-1 ring-inset ring-white/20 backdrop-blur">
          <Sparkles className="size-6" />
        </div>
        <h1 className="font-display text-[44px] leading-[1.02]">
          Hi {name}, let’s build your <em className="text-ink-muted">board game plan.</em>
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-ink-muted">
          Five quick steps. Then a short diagnostic test shows exactly where you stand, why, and what to do each week.
        </p>
        <ul className="mt-8 space-y-3.5 text-[14px]">
          {[
            [Compass, "Tell us where you're starting from"],
            [Target, "Set a target you believe in"],
            [Clock3, "Share how you study today"],
          ].map(([Icon, text], i) => {
            const I = Icon as typeof Compass;
            return (
              <li key={i} className="flex items-center gap-3">
                <span className="grid size-8 place-items-center rounded-full bg-white/10 ring-1 ring-inset ring-white/15">
                  <I className="size-4" />
                </span>
                {text as string}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="relative">
        <Button variant="light" size="xl" block onClick={onStart}>
          Let’s begin <ArrowRight />
        </Button>
        <p className="mt-3 text-center text-xs text-ink-muted">Takes about 3 minutes</p>
      </div>
    </div>
  );
}
