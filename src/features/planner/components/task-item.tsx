"use client";

import { useOptimistic, useTransition } from "react";
import { BookOpen, Check, ClipboardCheck, Dumbbell, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { deleteTaskAction, toggleTaskAction } from "../actions";

const KIND = {
  learn: { icon: BookOpen, label: "Learn" },
  practice: { icon: Dumbbell, label: "Practice" },
  revise: { icon: RotateCcw, label: "Revise" },
  test: { icon: ClipboardCheck, label: "Test" },
  habit: { icon: Sparkles, label: "Habit" },
} as const;

export type TaskView = {
  id: string;
  kind: keyof typeof KIND;
  title: string;
  detail: string;
  reason: string;
  minutes: number;
  doneAt: Date | null;
  subjectColor?: string | null;
  subjectName?: string | null;
  byMentor?: boolean;
};

export function TaskItem({ task, showReason = true, removable, readOnly }: { task: TaskView; showReason?: boolean; removable?: boolean; readOnly?: boolean }) {
  const [done, setDone] = useOptimistic(!!task.doneAt);
  const [pending, start] = useTransition();
  const K = KIND[task.kind];
  const toggle = () =>
    start(async () => {
      setDone(!done);
      try {
        await toggleTaskAction(task.id, !done);
        if (!done) toast.success("Nice. One step closer.", { duration: 1600 });
      } catch {
        toast.error("Couldn't update the task");
      }
    });
  return (
    <div className={cn("group flex gap-3 rounded-[20px] border border-border bg-card p-3.5 shadow-xs transition", done && "bg-muted/40")}>
      <button
        onClick={toggle}
        disabled={pending || readOnly}
        className={cn(
          "mt-0.5 grid size-7 shrink-0 place-items-center rounded-full border-2 transition-all duration-200 active:scale-90 disabled:cursor-default",
          done ? "border-strong bg-strong text-white" : "border-border-strong hover:border-primary",
        )}
        aria-pressed={done}
        aria-label={done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
      >
        {done && <Check className="size-4 animate-pop" strokeWidth={3} />}
      </button>
      <div className="min-w-0 flex-1">
        <div className={cn("text-[14px] font-medium leading-snug transition-colors", done && "text-muted-foreground line-through decoration-border-strong")}>{task.title}</div>
        {task.detail && !done && <div className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">{task.detail}</div>}
        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <K.icon className="size-3.5" /> {K.label}
          </span>
          {task.minutes > 0 && <span>{task.minutes} min</span>}
          {task.subjectName && (
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-full" style={{ background: task.subjectColor ?? undefined }} /> {task.subjectName}
            </span>
          )}
          {task.byMentor && <span className="rounded-full bg-primary-soft px-1.5 py-0.5 text-[10.5px] font-medium text-primary-soft-foreground">From mentor</span>}
        </div>
        {showReason && task.reason && !done && (
          <div className="mt-2 rounded-lg bg-muted/70 px-2.5 py-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">Why: </span>
            {task.reason}
          </div>
        )}
      </div>
      {removable && (
        <button
          onClick={() => start(() => deleteTaskAction(task.id))}
          className="grid size-8 shrink-0 place-items-center rounded-lg text-faint-foreground opacity-0 transition hover:bg-weak-soft hover:text-weak-ink group-hover:opacity-100"
          aria-label={`Remove ${task.title}`}
        >
          <Trash2 className="size-4" />
        </button>
      )}
    </div>
  );
}
