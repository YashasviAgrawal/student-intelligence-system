"use client";

import { useState, useTransition } from "react";
import { RefreshCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { regeneratePlanAction } from "../actions";
import { TaskItem, type TaskView } from "./task-item";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function PlanWeek({
  tasks,
  today,
  dates,
  removable,
  readOnly,
}: {
  tasks: (TaskView & { day: number })[];
  today: number;
  dates: number[];
  removable?: boolean;
  readOnly?: boolean;
}) {
  const [day, setDay] = useState(today);
  const list = tasks.filter((t) => t.day === day);
  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5" role="tablist" aria-label="Days of the week">
        {DAYS.map((d, i) => {
          const mine = tasks.filter((t) => t.day === i);
          const done = mine.filter((t) => t.doneAt).length;
          const complete = mine.length > 0 && done === mine.length;
          return (
            <button
              key={d}
              role="tab"
              aria-selected={day === i}
              onClick={() => setDay(i)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-2xl py-2.5 transition-all active:scale-95",
                day === i ? "bg-foreground text-canvas shadow-card" : "bg-card text-foreground ring-1 ring-border",
              )}
            >
              <span className={cn("text-[10.5px] font-medium uppercase tracking-[0.06em]", day === i ? "opacity-70" : "text-muted-foreground")}>{d}</span>
              <span className="text-[15px] font-semibold tabular">{dates[i]}</span>
              <span className="flex h-1.5 gap-0.5">
                {mine.length === 0 ? (
                  <span className={cn("size-1.5 rounded-full", day === i ? "bg-canvas/30" : "bg-border")} />
                ) : complete ? (
                  <span className="h-1.5 w-4 rounded-full bg-strong" />
                ) : (
                  mine.slice(0, 4).map((t, k) => <span key={k} className={cn("size-1.5 rounded-full", t.doneAt ? "bg-strong" : day === i ? "bg-canvas/40" : "bg-border-strong")} />)
                )}
              </span>
              {i === today && <span className="sr-only">(today)</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-4 space-y-2.5" key={day}>
        {list.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-border px-4 py-8 text-center text-[13px] text-muted-foreground">
            {day === 6 ? "Rest day. Light revision only if you feel like it." : "Nothing planned. Pull a task forward from another day if you have time."}
          </div>
        ) : (
          list.map((t) => (
            <div key={t.id} className="animate-fade-up">
              <TaskItem task={t} removable={removable} readOnly={readOnly} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function RefreshPlanButton({ studentId }: { studentId?: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="secondary"
      size="sm"
      loading={pending}
      onClick={() =>
        start(async () => {
          await regeneratePlanAction(studentId);
          toast.success("Plan rebuilt from the latest analysis");
        })
      }
    >
      <RefreshCcw /> Rebuild from latest analysis
    </Button>
  );
}
