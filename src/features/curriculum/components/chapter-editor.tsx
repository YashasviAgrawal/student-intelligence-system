"use client";

import { useState, useTransition } from "react";
import { ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { Tip } from "@/components/ui/menu";
import { useFormAction } from "@/components/ui/use-form-action";
import type { Chapter, Topic } from "@/lib/db/schema";
import { cn } from "@/lib/utils";
import { deleteTopicAction, saveTopicAction, updateChapterAction } from "../actions";

const diffTone = { easy: "strong", medium: "average", hard: "weak" } as const;
const impTone = { core: "primary", important: "info", supplementary: "neutral" } as const;

export function ChapterRow({
  chapter,
  maxWeight,
  color,
}: {
  chapter: Chapter & { topics: Topic[] };
  maxWeight: number;
  color: string;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [topicEdit, setTopicEdit] = useState<Topic | "new" | null>(null);
  const avgPyq = chapter.topics.length
    ? chapter.topics.reduce((s, t) => s + t.pyqFrequency, 0) / chapter.topics.length
    : 0;

  return (
    <div className="group/row">
      <div className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-muted/40">
        <button
          onClick={() => setOpen((o) => !o)}
          className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted"
          aria-expanded={open}
          aria-label={open ? "Collapse topics" : "Expand topics"}
        >
          <ChevronRight className={cn("size-4 transition-transform", open && "rotate-90")} />
        </button>
        <button onClick={() => setOpen((o) => !o)} className="min-w-0 flex-1 text-left">
          <div className="truncate text-sm font-medium">{chapter.name}</div>
          <div className="mt-0.5 text-xs text-muted-foreground">
            {chapter.topics.length} topics · ~{chapter.expectedHours}h study · PYQ {Math.round(avgPyq * 100)}%
          </div>
        </button>
        <Badge tone={diffTone[chapter.difficulty]} size="sm" className="hidden capitalize sm:inline-flex">
          {chapter.difficulty}
        </Badge>
        <div className="hidden w-40 items-center gap-3 md:flex">
          <div className="h-1.5 flex-1 rounded-full bg-muted">
            <div
              className="h-full rounded-full"
              style={{ width: `${(chapter.boardWeightage / Math.max(maxWeight, 1)) * 100}%`, background: color }}
            />
          </div>
        </div>
        <span className="w-20 text-right text-sm font-semibold tabular">
          {chapter.boardWeightage} <span className="text-xs font-normal text-muted-foreground">marks</span>
        </span>
        <Tip content="Edit chapter">
          <Button variant="ghost" size="icon-sm" onClick={() => setEditing(true)} aria-label={`Edit ${chapter.name}`}>
            <Pencil />
          </Button>
        </Tip>
      </div>

      {open && (
        <div className="animate-fade-in border-t border-dashed border-border bg-muted/30 px-5 py-3 pl-[60px]">
          <ul className="divide-y divide-border/70">
            {chapter.topics.map((t) => (
              <li key={t.id} className="group/topic flex items-center gap-3 py-2">
                <span className="min-w-0 flex-1 truncate text-[13px]">{t.name}</span>
                <Badge tone={impTone[t.importance]} size="sm" className="capitalize">
                  {t.importance}
                </Badge>
                <Tip content="Share of recent board papers that examined this topic">
                  <span className="flex w-28 items-center gap-2">
                    <span className="h-1 flex-1 rounded-full bg-border">
                      <span className="block h-full rounded-full bg-foreground/60" style={{ width: `${t.pyqFrequency * 100}%` }} />
                    </span>
                    <span className="w-8 text-right text-xs tabular text-muted-foreground">
                      {Math.round(t.pyqFrequency * 100)}%
                    </span>
                  </span>
                </Tip>
                <button
                  onClick={() => setTopicEdit(t)}
                  className="grid size-7 place-items-center rounded-md text-faint-foreground opacity-0 transition hover:bg-card hover:text-foreground group-hover/topic:opacity-100 focus:opacity-100"
                  aria-label={`Edit topic ${t.name}`}
                >
                  <Pencil className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
          <Button variant="ghost" size="sm" className="mt-1 -ml-2" onClick={() => setTopicEdit("new")}>
            <Plus /> Add topic
          </Button>
        </div>
      )}

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent title="Edit chapter" description="Weightage feeds marks-at-risk and the board priority matrix.">
          <ChapterForm chapter={chapter} onDone={() => setEditing(false)} />
        </DialogContent>
      </Dialog>

      <Dialog open={topicEdit !== null} onOpenChange={(o) => !o && setTopicEdit(null)}>
        <DialogContent title={topicEdit === "new" ? "Add topic" : "Edit topic"} description={chapter.name}>
          {topicEdit !== null && (
            <TopicForm
              chapterId={chapter.id}
              topic={topicEdit === "new" ? null : topicEdit}
              onDone={() => setTopicEdit(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ChapterForm({ chapter, onDone }: { chapter: Chapter; onDone: () => void }) {
  const [state, action, pending] = useFormAction(updateChapterAction, { onSuccess: onDone });
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="id" value={chapter.id} />
      <Field label="Chapter name" error={fe.name}>
        <Input name="name" defaultValue={chapter.name} required />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Unit" error={fe.unit}>
          <Input name="unit" defaultValue={chapter.unit} required />
        </Field>
        <Field label="Board weightage (marks)" error={fe.boardWeightage}>
          <Input name="boardWeightage" type="number" step="0.5" min={0} defaultValue={chapter.boardWeightage} required />
        </Field>
        <Field label="Difficulty" error={fe.difficulty}>
          <Select name="difficulty" defaultValue={chapter.difficulty}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </Select>
        </Field>
        <Field label="Expected study hours" error={fe.expectedHours}>
          <Input name="expectedHours" type="number" step="0.5" min={0.5} defaultValue={chapter.expectedHours} required />
        </Field>
      </div>
      <div className="mt-2 flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={pending}>
          Save chapter
        </Button>
      </div>
    </form>
  );
}

function TopicForm({ chapterId, topic, onDone }: { chapterId: string; topic: Topic | null; onDone: () => void }) {
  const [state, action, pending] = useFormAction(saveTopicAction, { onSuccess: onDone });
  const [deleting, startDelete] = useTransition();
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="chapterId" value={chapterId} />
      {topic && <input type="hidden" name="id" value={topic.id} />}
      <Field label="Topic name" error={fe.name}>
        <Input name="name" defaultValue={topic?.name} placeholder="e.g. Lens formula & power" required autoFocus />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Importance" error={fe.importance}>
          <Select name="importance" defaultValue={topic?.importance ?? "important"}>
            <option value="core">Core</option>
            <option value="important">Important</option>
            <option value="supplementary">Supplementary</option>
          </Select>
        </Field>
        <Field label="Board paper frequency (%)" hint="Share of recent papers that asked it" error={fe.pyqFrequency}>
          <Input
            name="pyqFrequency"
            type="number"
            min={0}
            max={100}
            defaultValue={Math.round((topic?.pyqFrequency ?? 0.5) * 100)}
            required
          />
        </Field>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        {topic ? (
          <Button
            type="button"
            variant="ghost"
            className="text-weak-ink hover:bg-weak-soft hover:text-weak-ink"
            loading={deleting}
            onClick={() =>
              startDelete(async () => {
                await deleteTopicAction(topic.id);
                onDone();
              })
            }
          >
            <Trash2 /> Delete
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button type="button" variant="secondary" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" loading={pending}>
            {topic ? "Save topic" : "Add topic"}
          </Button>
        </div>
      </div>
    </form>
  );
}
