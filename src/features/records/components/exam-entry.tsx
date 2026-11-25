"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger, Sheet, SheetContent, SheetTrigger } from "@/components/ui/dialog";
import { Field, FormError, Input, Select } from "@/components/ui/form";
import { useFormAction } from "@/components/ui/use-form-action";
import { SubjectIcon } from "@/features/curriculum/subject-meta";
import { cn } from "@/lib/utils";
import { addExamAction } from "../actions";

type Subj = { id: string; code: string; shortName: string; colorSlot: number };

const TYPES = [
  ["unit_test", "Unit test", 40],
  ["half_yearly", "Half-yearly", 80],
  ["pre_board", "Pre-board", 80],
  ["mock", "Mock test", 80],
  ["class9_final", "Class 9 final", 100],
  ["other", "Other", 100],
] as const;

function ExamForm({ studentId, subjects, onDone, compact }: { studentId: string; subjects: Subj[]; onDone: () => void; compact?: boolean }) {
  const [type, setType] = useState<(typeof TYPES)[number][0]>("unit_test");
  const [state, action, pending] = useFormAction(addExamAction, { onSuccess: onDone });
  const defaultMax = TYPES.find((t) => t[0] === type)?.[2] ?? 80;
  const fe = state?.fieldErrors ?? {};
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="studentId" value={studentId} />
      <div className={cn("grid gap-3", compact ? "grid-cols-2" : "grid-cols-3")}>
        <Field label="Exam type" className={compact ? "col-span-2" : ""} error={fe.type}>
          <Select name="type" value={type} onChange={(e) => setType(e.target.value as typeof type)}>
            {TYPES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Name" error={fe.name}>
          <Input key={type} name="name" defaultValue={TYPES.find((t) => t[0] === type)?.[1]} required />
        </Field>
        <Field label="Date" error={fe.heldOn}>
          <Input name="heldOn" type="date" defaultValue={today} max={today} required />
        </Field>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between text-[13px] font-medium">
          Marks
          <span className="text-xs font-normal text-muted-foreground">Leave blank for subjects not in this exam</span>
        </div>
        <div className="divide-y divide-border rounded-xl border border-border">
          {subjects.map((s) => (
            <div key={`${s.id}-${defaultMax}`} className="flex items-center gap-3 px-3 py-2">
              <SubjectIcon code={s.code} slot={s.colorSlot} size={28} />
              <span className="flex-1 text-sm font-medium">{s.shortName}</span>
              <Input
                name={`marks:${s.id}`}
                type="number"
                inputMode="decimal"
                step="0.5"
                min={0}
                placeholder="–"
                aria-label={`${s.shortName} marks obtained`}
                aria-invalid={!!fe[`marks:${s.id}`]}
                className="h-9 w-20 text-right tabular"
              />
              <span className="text-sm text-muted-foreground">/</span>
              <Input
                name={`max:${s.id}`}
                type="number"
                inputMode="decimal"
                min={1}
                defaultValue={defaultMax}
                aria-label={`${s.shortName} maximum marks`}
                className="h-9 w-20 text-right tabular"
              />
            </div>
          ))}
        </div>
      </div>
      <FormError message={fe._?.[0] ?? (state?.fieldErrors && state.error) ?? null} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          Save exam
        </Button>
      </div>
    </form>
  );
}

export function AddExamDialog({ studentId, subjects, label = "Record exam" }: { studentId: string; subjects: Subj[]; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm">
          <Plus /> {label}
        </Button>
      </DialogTrigger>
      <DialogContent title="Record exam marks" description="Saved marks immediately update the student's analysis." className="max-w-xl">
        <ExamForm studentId={studentId} subjects={subjects} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

export function AddExamSheet({ studentId, subjects, trigger }: { studentId: string; subjects: Subj[]; trigger: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent title="Add exam marks" description="Updates the analysis straight away.">
        <ExamForm studentId={studentId} subjects={subjects} onDone={() => setOpen(false)} compact />
      </SheetContent>
    </Sheet>
  );
}
