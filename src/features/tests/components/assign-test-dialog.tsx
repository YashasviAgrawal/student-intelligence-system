"use client";

import { useMemo, useState } from "react";
import { ClipboardPlus, Search, Sparkles } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { useFormAction } from "@/components/ui/use-form-action";
import { Avatar } from "@/components/ui/primitives";
import { SubjectIcon } from "@/features/curriculum/subject-meta";
import { cn } from "@/lib/utils";
import { generateTestsAction } from "../actions";

type Subj = { id: string; code: string; shortName: string; colorSlot: number };

export function AssignTestButton({
  students,
  subjects,
  size = "md",
  label = "Assign test",
}: {
  students: { id: string; name: string; hint?: string }[];
  subjects: Subj[];
  size?: ButtonProps["size"];
  label?: string;
}) {
  const single = students.length === 1;
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"diagnostic" | "practice">("practice");
  const [picked, setPicked] = useState<string[]>(single ? [students[0].id] : []);
  const [subs, setSubs] = useState<string[]>([]);
  const [q, setQ] = useState("");
  const [state, action, pending] = useFormAction(generateTestsAction, { onSuccess: () => setOpen(false) });
  const shown = useMemo(() => students.filter((s) => s.name.toLowerCase().includes(q.toLowerCase())), [students, q]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size={size}>
          <ClipboardPlus /> {label}
        </Button>
      </DialogTrigger>
      <DialogContent
        title="Assign personalised tests"
        description="Each student gets their own test, built from their weak areas, board weightage and what we don't know yet."
        className="max-w-xl"
      >
        <form action={action} className="grid gap-5">
          <input type="hidden" name="kind" value={kind} />
          {picked.map((id) => (
            <input key={id} type="hidden" name="studentIds" value={id} />
          ))}
          {subs.map((id) => (
            <input key={id} type="hidden" name="subjectIds" value={id} />
          ))}

          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["practice", "Weak-area practice", "Targets fix-first chapters"],
                ["diagnostic", "Full diagnostic", "Broad, adaptive coverage"],
              ] as const
            ).map(([v, t, d]) => (
              <button
                key={v}
                type="button"
                onClick={() => setKind(v)}
                className={cn("rounded-xl border p-3 text-left transition", kind === v ? "border-primary bg-primary-soft" : "border-border hover:border-border-strong")}
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold">
                  <Sparkles className="size-3.5" /> {t}
                </div>
                <div className="mt-0.5 text-xs text-muted-foreground">{d}</div>
              </button>
            ))}
          </div>

          <Field label="Subjects" hint="None selected = all subjects">
            <div className="flex flex-wrap gap-1.5">
              {subjects.map((s) => {
                const on = subs.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSubs((x) => (on ? x.filter((y) => y !== s.id) : [...x, s.id]))}
                    className={cn("flex h-9 items-center gap-2 rounded-full border pl-1 pr-3 text-[13px] font-medium transition", on ? "border-primary bg-primary-soft text-primary-soft-foreground" : "border-border hover:border-border-strong")}
                  >
                    <SubjectIcon code={s.code} slot={s.colorSlot} size={26} /> {s.shortName}
                  </button>
                );
              })}
            </div>
          </Field>

          <Field label="Questions per test">
            <Select name="questionCount" key={kind} defaultValue={kind === "diagnostic" ? "25" : "12"}>
              {[8, 10, 12, 15, 20, 25, 30].map((n) => (
                <option key={n} value={n}>
                  {n} questions
                </option>
              ))}
            </Select>
          </Field>

          {!single && (
            <Field label={`Students · ${picked.length} selected`}>
              <div className="rounded-xl border border-border">
                <div className="flex items-center gap-2 border-b border-border px-3">
                  <Search className="size-4 text-faint-foreground" />
                  <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter" className="h-9 border-0 px-0 shadow-none focus-visible:ring-0" />
                  <button type="button" className="shrink-0 text-xs font-medium text-primary" onClick={() => setPicked(picked.length === students.length ? [] : students.map((s) => s.id))}>
                    {picked.length === students.length ? "Clear" : "Select all"}
                  </button>
                </div>
                <div className="max-h-56 overflow-y-auto p-1">
                  {shown.map((s) => {
                    const on = picked.includes(s.id);
                    return (
                      <label key={s.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted">
                        <input type="checkbox" checked={on} onChange={() => setPicked((x) => (on ? x.filter((y) => y !== s.id) : [...x, s.id]))} className="size-4 accent-[var(--primary)]" />
                        <Avatar name={s.name} size={26} />
                        <span className="flex-1 text-sm">{s.name}</span>
                        {s.hint && <span className="text-xs text-muted-foreground">{s.hint}</span>}
                      </label>
                    );
                  })}
                </div>
              </div>
            </Field>
          )}
          {state?.error && <p className="text-xs text-weak-ink">{state.error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={pending} disabled={!picked.length}>
              Create {picked.length > 1 ? `${picked.length} tests` : "test"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
