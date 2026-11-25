import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const fieldBase = [
  "w-full min-w-0 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground shadow-xs",
  "placeholder:text-faint-foreground transition-[border-color,box-shadow] duration-150",
  "hover:border-border-strong focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/12",
  "disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-weak aria-[invalid=true]:ring-weak/10",
].join(" ");

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(fieldBase, "h-10", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(fieldBase, "min-h-24 py-2.5 leading-relaxed", className)} {...props} />;
}

export function Select({
  className,
  children,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select className={cn(fieldBase, "h-10 appearance-none pr-9", className)} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("text-[13px] font-medium text-foreground", className)} {...props} />;
}

export function Field({
  label,
  hint,
  error,
  htmlFor,
  className,
  children,
  optional,
}: {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string | string[] | null;
  htmlFor?: string;
  className?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  const message = Array.isArray(error) ? error[0] : error;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <Label htmlFor={htmlFor} className="flex items-center gap-1.5">
          {label}
          {optional && <span className="text-xs font-normal text-faint-foreground">Optional</span>}
        </Label>
      )}
      {children}
      {message ? (
        <p className="text-xs text-weak-ink">{message}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

/** Segmented choice built on native radios so it works inside plain <form action>. */
export function ChoiceGroup<T extends string>({
  name,
  options,
  defaultValue,
  value,
  onValueChange,
  className,
  size = "md",
  columns,
}: {
  name: string;
  options: { value: T; label: React.ReactNode; hint?: React.ReactNode; tone?: "strong" | "average" | "weak" | "primary" }[];
  defaultValue?: T;
  value?: T;
  onValueChange?: (v: T) => void;
  className?: string;
  size?: "sm" | "md" | "lg";
  columns?: number;
}) {
  const toneChecked: Record<string, string> = {
    strong: "has-[:checked]:border-strong has-[:checked]:bg-strong-soft has-[:checked]:text-strong-ink",
    average: "has-[:checked]:border-average has-[:checked]:bg-average-soft has-[:checked]:text-average-ink",
    weak: "has-[:checked]:border-weak has-[:checked]:bg-weak-soft has-[:checked]:text-weak-ink",
    primary:
      "has-[:checked]:border-primary has-[:checked]:bg-primary-soft has-[:checked]:text-primary-soft-foreground",
  };
  return (
    <div
      className={cn("grid gap-2", className)}
      style={{ gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))` }}
      role="radiogroup"
    >
      {options.map((o) => (
        <label
          key={o.value}
          className={cn(
            "relative flex cursor-pointer flex-col items-center justify-center rounded-xl border border-input bg-card text-center font-medium text-muted-foreground shadow-xs transition-all duration-150",
            "hover:border-border-strong has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-primary/15 has-[:checked]:shadow-none",
            toneChecked[o.tone ?? "primary"],
            size === "sm" && "min-h-9 px-2 text-[13px]",
            size === "md" && "min-h-11 px-3 text-sm",
            size === "lg" && "min-h-16 px-3 py-2.5 text-sm",
          )}
        >
          <input
            type="radio"
            name={name}
            value={o.value}
            className="sr-only"
            defaultChecked={value === undefined ? defaultValue === o.value : undefined}
            checked={value === undefined ? undefined : value === o.value}
            onChange={() => onValueChange?.(o.value)}
          />
          <span>{o.label}</span>
          {o.hint && <span className="mt-0.5 text-[11px] font-normal opacity-75">{o.hint}</span>}
        </label>
      ))}
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div className="rounded-xl border border-weak/25 bg-weak-soft px-3.5 py-2.5 text-[13px] text-weak-ink" role="alert">
      {message}
    </div>
  );
}
