"use client";

import { useState } from "react";
import { ClipboardPlus, FilePlus2, MessageCircleHeart, NotebookPen, Plus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { useFormAction } from "@/components/ui/use-form-action";
import { AddExamSheet } from "@/features/records/components/exam-entry";
import { Chips } from "@/features/students/components/stepper";
import { generateTestsAction } from "@/features/tests/actions";
import { addTaskAction, savePlanNoteAction } from "@/features/planner/actions";
import { cn } from "@/lib/utils";
import { addNoteAction, nudgeAction } from "../actions";

type Subj = { id: string; code: string; shortName: string; colorSlot: number };

function ActionTile({ icon: Icon, label, className, ...props }: { icon: typeof Send; label: string; className?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={cn("flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card px-1 py-3 text-[12px] font-medium shadow-xs transition active:scale-95", className)}
    >
      <span className="grid size-9 place-items-center rounded-xl bg-primary-soft text-primary-soft-foreground">
        <Icon className="size-[18px]" />
      </span>
      {label}
    </button>
  );
}

export function StudentActions({ studentId, firstName, subjects }: { studentId: string; firstName: string; subjects: Subj[] }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      <NudgeSheet studentId={studentId} firstName={firstName} />
      <NoteSheet studentId={studentId} />
      <AddExamSheet studentId={studentId} subjects={subjects} trigger={<ActionTile icon={FilePlus2} label="Exam" />} />
      <AssignTestSheet studentId={studentId} subjects={subjects} />
    </div>
  );
}

const TEMPLATES = [
  "Great progress this week. Keep it going!",
  "Let's finish today's tasks before 9 pm.",
  "Your Science practice test is waiting for you.",
  "Can we talk tomorrow for 10 minutes?",
];

function NudgeSheet({ studentId, firstName }: { studentId: string; firstName: string }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");
  const [state, action, pending] = useFormAction(nudgeAction, { onSuccess: () => { setOpen(false); setMsg(""); } });
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <ActionTile icon={MessageCircleHeart} label="Nudge" />
      </SheetTrigger>
      <SheetContent title={`Message ${firstName}`} description="Shows up in their app inbox.">
        <form action={action} className="grid gap-3 pt-2">
          <input type="hidden" name="studentId" value={studentId} />
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATES.map((t) => (
              <button key={t} type="button" onClick={() => setMsg(t)} className="rounded-full border border-border bg-canvas px-3 py-1.5 text-left text-[12px] transition hover:border-border-strong">
                {t}
              </button>
            ))}
          </div>
          <Textarea name="message" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Write a short, encouraging message…" required />
          {state?.error && <p className="text-xs text-weak-ink">{state.error}</p>}
          <Button size="lg" block loading={pending}>
            <Send /> Send
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function NoteSheet({ studentId }: { studentId: string }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"session" | "observation" | "parent_call">("session");
  const [state, action, pending] = useFormAction(addNoteAction, { onSuccess: () => setOpen(false) });
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <ActionTile icon={NotebookPen} label="Note" />
      </SheetTrigger>
      <SheetContent title="Add a note" description="Private to mentors and admins.">
        <form action={action} className="grid gap-4 pt-2">
          <input type="hidden" name="studentId" value={studentId} />
          <input type="hidden" name="kind" value={kind} />
          <Chips
            options={[
              { value: "session", label: "1:1 session" },
              { value: "observation", label: "Observation" },
              { value: "parent_call", label: "Parent call" },
            ]}
            value={kind}
            onChange={setKind}
          />
          <Textarea name="body" placeholder="What did you discuss? What's the next step?" required />
          <Field label="Follow up on" optional>
            <Input name="followUpOn" type="date" />
          </Field>
          {state?.error && <p className="text-xs text-weak-ink">{state.error}</p>}
          <Button size="lg" block loading={pending}>
            Save note
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function AssignTestSheet({ studentId, subjects }: { studentId: string; subjects: Subj[] }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"practice" | "diagnostic">("practice");
  const [subs, setSubs] = useState<string[]>([]);
  const [state, action, pending] = useFormAction(generateTestsAction, { onSuccess: () => setOpen(false) });
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <ActionTile icon={ClipboardPlus} label="Test" />
      </SheetTrigger>
      <SheetContent title="Assign a personalised test" description="Built from this student's weak areas and the board pattern.">
        <form action={action} className="grid gap-4 pt-2">
          <input type="hidden" name="studentIds" value={studentId} />
          <input type="hidden" name="kind" value={kind} />
          {subs.map((s) => (
            <input key={s} type="hidden" name="subjectIds" value={s} />
          ))}
          <Field label="Type">
            <Chips
              options={[
                { value: "practice", label: "Weak-area practice" },
                { value: "diagnostic", label: "Full diagnostic" },
              ]}
              value={kind}
              onChange={setKind}
            />
          </Field>
          <Field label="Subjects" hint="Leave empty for all subjects">
            <Chips
              multiple
              options={subjects.map((s) => ({ value: s.id, label: s.shortName }))}
              value={subs}
              onChange={(v) => setSubs((x) => (x.includes(v) ? x.filter((y) => y !== v) : [...x, v]))}
            />
          </Field>
          <Field label="Questions">
            <Select name="questionCount" defaultValue={kind === "diagnostic" ? "25" : "12"} key={kind}>
              {[8, 10, 12, 15, 20, 25, 30].map((n) => (
                <option key={n} value={n}>
                  {n} questions
                </option>
              ))}
            </Select>
          </Field>
          {state?.error && <p className="text-xs text-weak-ink">{state.error}</p>}
          <Button size="lg" block loading={pending}>
            Assign test
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function AddTaskSheet({ planId }: { planId: string }) {
  const [open, setOpen] = useState(false);
  const [today] = useState(() => String((new Date().getDay() + 6) % 7));
  const [state, action, pending] = useFormAction(addTaskAction, { onSuccess: () => setOpen(false) });
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="secondary" size="sm">
          <Plus /> Add task
        </Button>
      </SheetTrigger>
      <SheetContent title="Add a task to this week" description="The student sees it marked “From mentor”.">
        <form action={action} className="grid gap-4 pt-2">
          <input type="hidden" name="planId" value={planId} />
          <Field label="Task">
            <Input name="title" placeholder="e.g. Redo NCERT Ex 10.2 (Light)" required />
          </Field>
          <Field label="Details" optional>
            <Textarea name="detail" className="min-h-16" />
          </Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Type">
              <Select name="kind" defaultValue="practice">
                <option value="learn">Learn</option>
                <option value="practice">Practice</option>
                <option value="revise">Revise</option>
                <option value="test">Test</option>
                <option value="habit">Habit</option>
              </Select>
            </Field>
            <Field label="Day">
              <Select name="day" defaultValue={today}>
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
                  <option key={d} value={i}>
                    {d}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Minutes">
              <Input name="minutes" type="number" defaultValue={30} min={0} max={240} />
            </Field>
          </div>
          {state?.error && <p className="text-xs text-weak-ink">{state.error}</p>}
          <Button size="lg" block loading={pending}>
            Add task
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function PlanReviewSheet({ planId, note }: { planId: string; note: string | null }) {
  const [open, setOpen] = useState(false);
  const [, action, pending] = useFormAction(savePlanNoteAction, { onSuccess: () => setOpen(false) });
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="soft" size="sm">
          <NotebookPen /> {note ? "Edit review" : "Review plan"}
        </Button>
      </SheetTrigger>
      <SheetContent title="Review this week's plan" description="Your note appears at the top of the student's plan.">
        <form action={action} className="grid gap-4 pt-2">
          <input type="hidden" name="planId" value={planId} />
          <Textarea name="note" defaultValue={note ?? ""} placeholder="Looks good. Do the Light re-learn task before Thursday's practice test." className="min-h-28" />
          <Button size="lg" block loading={pending}>
            Save review
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}
