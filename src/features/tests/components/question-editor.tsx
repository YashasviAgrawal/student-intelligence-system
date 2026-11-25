"use client";

import { useMemo, useState, useTransition } from "react";
import { CheckCircle2, Circle, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { saveQuestionAction, setQuestionStatusAction, type QuestionInput } from "../actions";

type Opt = { id: string; text: string; misconception?: string | null; errorType?: "concept" | "calculation" | "misread" | null };
export type EditableQuestion = {
  id: string;
  subjectId: string;
  chapterId: string;
  kind: "mcq" | "assertion_reason" | "case_based";
  stem: string;
  options: Opt[];
  correctOptionId: string;
  explanation: string;
  difficulty: "easy" | "medium" | "hard";
  skill: "remember" | "understand" | "apply" | "analyse";
  expectedTimeSec: number;
  pyqYears: number[];
  status: "active" | "draft";
};
type Curr = { id: string; shortName: string; chapters: { id: string; name: string }[] }[];

const EMPTY_OPTS: Opt[] = ["a", "b", "c", "d"].map((id) => ({ id, text: "", misconception: "", errorType: "concept" }));

export function QuestionEditorButton({ curriculum, question }: { curriculum: Curr; question?: EditableQuestion }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {question ? (
          <Button variant="ghost" size="icon-sm" aria-label="Edit question">
            <Pencil />
          </Button>
        ) : (
          <Button>
            <Plus /> Add question
          </Button>
        )}
      </DialogTrigger>
      <DialogContent title={question ? "Edit question" : "Add a question"} description="Tag each wrong option with the misconception it reveals: that's what powers the “why” analysis." className="max-w-2xl">
        {open && <Editor curriculum={curriculum} question={question} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function Editor({ curriculum, question, onDone }: { curriculum: Curr; question?: EditableQuestion; onDone: () => void }) {
  const [subjectId, setSubjectId] = useState(question?.subjectId ?? curriculum[0]?.id ?? "");
  const chapters = useMemo(() => curriculum.find((s) => s.id === subjectId)?.chapters ?? [], [curriculum, subjectId]);
  const [chapterId, setChapterId] = useState(question?.chapterId ?? chapters[0]?.id ?? "");
  const [kind, setKind] = useState<EditableQuestion["kind"]>(question?.kind ?? "mcq");
  const [stem, setStem] = useState(question?.stem ?? "");
  const [options, setOptions] = useState<Opt[]>(question?.options.map((o) => ({ misconception: "", errorType: "concept", ...o })) ?? EMPTY_OPTS);
  const [correct, setCorrect] = useState(question?.correctOptionId ?? "a");
  const [explanation, setExplanation] = useState(question?.explanation ?? "");
  const [difficulty, setDifficulty] = useState<EditableQuestion["difficulty"]>(question?.difficulty ?? "medium");
  const [skill, setSkill] = useState<EditableQuestion["skill"]>(question?.skill ?? "understand");
  const [time, setTime] = useState(question?.expectedTimeSec ?? 75);
  const [years, setYears] = useState(question?.pyqYears.join(", ") ?? "");
  const [pending, start] = useTransition();

  const setOpt = (i: number, patch: Partial<Opt>) => setOptions((o) => o.map((x, k) => (k === i ? { ...x, ...patch } : x)));

  function save() {
    const payload: QuestionInput = {
      id: question?.id,
      subjectId,
      chapterId,
      kind,
      stem,
      options: options.map((o) => ({ id: o.id, text: o.text, misconception: o.misconception || null, errorType: o.errorType || null })),
      correctOptionId: correct,
      explanation,
      difficulty,
      skill,
      expectedTimeSec: time,
      pyqYears: years.split(/[,\s]+/).filter(Boolean).map(Number),
      status: question?.status ?? "active",
    };
    start(async () => {
      const res = await saveQuestionAction(payload);
      if (res?.ok) {
        toast.success(res.message);
        onDone();
      } else toast.error(res?.error ?? "Couldn't save");
    });
  }

  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-3 gap-3">
        <Field label="Subject">
          <Select
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              setChapterId(curriculum.find((s) => s.id === e.target.value)?.chapters[0]?.id ?? "");
            }}
          >
            {curriculum.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Chapter" className="col-span-2">
          <Select value={chapterId} onChange={(e) => setChapterId(e.target.value)}>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Question">
        <Textarea value={stem} onChange={(e) => setStem(e.target.value)} placeholder="Type the question. For assertion–reason, put A and R on separate lines." />
      </Field>
      <div>
        <div className="mb-2 text-[13px] font-medium">Options <span className="font-normal text-muted-foreground">· tap the circle to mark the correct one</span></div>
        <div className="space-y-2">
          {options.map((o, i) => {
            const isCorrect = correct === o.id;
            return (
              <div key={o.id} className={cn("rounded-xl border p-2.5", isCorrect ? "border-strong/50 bg-strong-soft/40" : "border-border")}>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setCorrect(o.id)} aria-label={`Mark option ${o.id.toUpperCase()} correct`} className={isCorrect ? "text-strong-ink" : "text-faint-foreground hover:text-foreground"}>
                    {isCorrect ? <CheckCircle2 className="size-5" /> : <Circle className="size-5" />}
                  </button>
                  <span className="w-4 text-xs font-semibold text-muted-foreground">{o.id.toUpperCase()}</span>
                  <Input value={o.text} onChange={(e) => setOpt(i, { text: e.target.value })} placeholder={`Option ${o.id.toUpperCase()}`} className="h-9" />
                </div>
                {!isCorrect && (
                  <div className="mt-2 grid grid-cols-[1fr_140px] gap-2 pl-[50px]">
                    <Input value={o.misconception ?? ""} onChange={(e) => setOpt(i, { misconception: e.target.value })} placeholder="Misconception it reveals (e.g. used cm instead of m)" className="h-8 text-[13px]" />
                    <Select value={o.errorType ?? "concept"} onChange={(e) => setOpt(i, { errorType: e.target.value as Opt["errorType"] })} className="h-8 text-[13px]">
                      <option value="concept">Concept error</option>
                      <option value="calculation">Calculation slip</option>
                      <option value="misread">Misread</option>
                    </Select>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <Field label="Explanation" optional>
        <Textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} className="min-h-16" />
      </Field>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Field label="Type">
          <Select value={kind} onChange={(e) => setKind(e.target.value as EditableQuestion["kind"])}>
            <option value="mcq">MCQ</option>
            <option value="assertion_reason">Assertion–reason</option>
            <option value="case_based">Case-based</option>
          </Select>
        </Field>
        <Field label="Difficulty">
          <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value as EditableQuestion["difficulty"])}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </Select>
        </Field>
        <Field label="Skill">
          <Select value={skill} onChange={(e) => setSkill(e.target.value as EditableQuestion["skill"])}>
            <option value="remember">Remember</option>
            <option value="understand">Understand</option>
            <option value="apply">Apply</option>
            <option value="analyse">Analyse</option>
          </Select>
        </Field>
        <Field label="Time (s)">
          <Input type="number" min={15} max={600} value={time} onChange={(e) => setTime(Number(e.target.value))} />
        </Field>
        <Field label="Board years">
          <Input value={years} onChange={(e) => setYears(e.target.value)} placeholder="2024, 2022" />
        </Field>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button onClick={save} loading={pending}>
          {question ? "Save question" : "Add to bank"}
        </Button>
      </div>
    </div>
  );
}

export function QuestionStatusToggle({ id, status }: { id: string; status: "active" | "draft" }) {
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => start(() => setQuestionStatusAction(id, status === "active" ? "draft" : "active"))}
      className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium transition", status === "active" ? "bg-strong-soft text-strong-ink" : "bg-muted text-muted-foreground")}
      title="Toggle whether this question can appear in generated tests"
    >
      {status === "active" ? "Active" : "Draft"}
    </button>
  );
}
