"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

/** Large, thumb-friendly numeric stepper. */
export function Stepper({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  suffix,
  className,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  className?: string;
  label: string;
}) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 100) / 100)));
  return (
    <div className={cn("flex items-center gap-1 rounded-2xl border border-border bg-card p-1 shadow-xs", className)}>
      <button
        type="button"
        onClick={() => set(value - step)}
        disabled={value <= min}
        className="grid size-9 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted active:scale-95 disabled:opacity-30"
        aria-label={`Decrease ${label}`}
      >
        <Minus className="size-4" />
      </button>
      <div className="min-w-14 text-center text-[15px] font-semibold tabular" aria-live="polite">
        {value}
        {suffix && <span className="ml-0.5 text-xs font-medium text-muted-foreground">{suffix}</span>}
      </div>
      <button
        type="button"
        onClick={() => set(value + step)}
        disabled={value >= max}
        className="grid size-9 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted active:scale-95 disabled:opacity-30"
        aria-label={`Increase ${label}`}
      >
        <Plus className="size-4" />
      </button>
    </div>
  );
}

export function Chips<T extends string>({
  options,
  value,
  onChange,
  multiple,
  className,
}: {
  options: { value: T; label: string }[];
  value: T | T[];
  onChange: (v: T) => void;
  multiple?: boolean;
  className?: string;
}) {
  const selected = (v: T) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <div className={cn("flex flex-wrap gap-2", className)} role={multiple ? "group" : "radiogroup"}>
      {options.map((o) => {
        const on = selected(o.value);
        return (
          <button
            key={o.value}
            type="button"
            role={multiple ? "checkbox" : "radio"}
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn(
              "h-10 rounded-full border px-4 text-[13.5px] font-medium transition-all duration-150 active:scale-[0.97]",
              on
                ? "border-primary bg-primary text-primary-foreground shadow-[0_4px_14px_-6px_var(--primary)]"
                : "border-border bg-card text-foreground hover:border-border-strong",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** 1–5 scale with labelled ends. */
export function Scale({
  value,
  onChange,
  low,
  high,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  low: string;
  high: string;
  label: string;
}) {
  return (
    <div>
      <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            onClick={() => onChange(n)}
            className={cn(
              "h-11 rounded-xl border text-[15px] font-semibold transition-all active:scale-95",
              value === n
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:border-border-strong",
            )}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </div>
  );
}
