import * as React from "react";
import { cn, hashString, initials } from "@/lib/utils";

/* ── Avatar: deterministic soft gradient from the name ───────────── */
export function Avatar({
  name,
  size = 36,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const hue = hashString(name) % 360;
  return (
    <span
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full font-semibold text-white ring-2 ring-card",
        className,
      )}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.36)),
        backgroundImage: `linear-gradient(140deg, oklch(0.68 0.13 ${hue}) 0%, oklch(0.5 0.16 ${(hue + 40) % 360}) 100%)`,
      }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

/* ── Progress bar ───────────────────────────────────────────────── */
const barTone = {
  primary: "bg-primary",
  strong: "bg-strong",
  average: "bg-average",
  weak: "bg-weak",
  info: "bg-info",
  ink: "bg-white",
  neutral: "bg-foreground/70",
} as const;
const trackTone = {
  primary: "bg-primary-soft",
  strong: "bg-strong-soft",
  average: "bg-average-soft",
  weak: "bg-weak-soft",
  info: "bg-info-soft",
  ink: "bg-white/15",
  neutral: "bg-muted",
} as const;

export type Tone = keyof typeof barTone;

export function ProgressBar({
  value,
  max = 100,
  tone = "primary",
  marker,
  className,
  height = 6,
  label,
}: {
  value: number;
  max?: number;
  tone?: Tone;
  marker?: number;
  className?: string;
  height?: number;
  label?: string;
}) {
  const w = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div
      className={cn("relative w-full overflow-visible rounded-full", trackTone[tone], className)}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-700 ease-out", barTone[tone])}
        style={{ width: `${w}%` }}
      />
      {marker != null && (
        <div
          className="absolute top-1/2 h-[calc(100%+6px)] w-0.5 -translate-y-1/2 rounded-full bg-foreground"
          style={{ left: `calc(${Math.max(0, Math.min(100, (marker / max) * 100))}% - 1px)` }}
          aria-hidden
        />
      )}
    </div>
  );
}

/* ── Skeleton ───────────────────────────────────────────────────── */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("skeleton rounded-lg", className)} {...props} />;
}

/* ── Empty state ────────────────────────────────────────────────── */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-12 text-center", className)}>
      {icon && (
        <div className="relative mb-4 grid size-14 place-items-center rounded-2xl border border-border bg-card text-muted-foreground shadow-card [&_svg]:size-6">
          {icon}
        </div>
      )}
      <h3 className="text-[15px] font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-balance text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* ── Stat tile ──────────────────────────────────────────────────── */
export function Stat({
  label,
  value,
  sub,
  delta,
  icon,
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  sub?: React.ReactNode;
  delta?: { value: string; good: boolean | null };
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground [&_svg]:size-3.5">
        {icon}
        {label}
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-[26px] font-semibold leading-none tracking-[-0.03em]">{value}</span>
        {delta && (
          <span
            className={cn(
              "text-xs font-medium",
              delta.good === null ? "text-muted-foreground" : delta.good ? "text-strong-ink" : "text-weak-ink",
            )}
          >
            {delta.value}
          </span>
        )}
      </div>
      {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

/* ── Section heading ────────────────────────────────────────────── */
export function SectionTitle({
  title,
  description,
  action,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-3 flex items-end justify-between gap-3", className)}>
      <div>
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-muted px-1 font-mono text-[10px] text-muted-foreground">
      {children}
    </kbd>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn("h-px w-full bg-border", className)} />;
}
