import * as React from "react";
import { cn } from "@/lib/utils";

const toneStroke = {
  primary: "var(--primary)",
  strong: "var(--strong)",
  average: "var(--average)",
  weak: "var(--weak)",
  info: "var(--info)",
  white: "#ffffff",
} as const;

/**
 * Progress ring. `value` is 0–100. Optional `target` draws a tick on the ring
 * so the reader sees "where I am" against "where I'm going" in one glance.
 */
export function Ring({
  value,
  target,
  size = 120,
  stroke = 10,
  tone = "primary",
  track = "var(--muted)",
  targetColor = "var(--foreground)",
  className,
  children,
  label,
}: {
  value: number;
  target?: number | null;
  size?: number;
  stroke?: number;
  tone?: keyof typeof toneStroke;
  track?: string;
  targetColor?: string;
  className?: string;
  children?: React.ReactNode;
  label?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  const offset = c * (1 - v / 100);
  const tAngle = target != null ? (Math.max(0, Math.min(100, target)) / 100) * 360 - 90 : null;
  const cx = size / 2;

  return (
    <div className={cn("relative inline-grid place-items-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? `${Math.round(v)}%`}>
        <circle cx={cx} cy={cx} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={cx}
          cy={cx}
          r={r}
          fill="none"
          stroke={toneStroke[tone]}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${cx} ${cx})`}
          style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.22,1,0.36,1)" }}
        />
        {tAngle != null && (
          <line
            x1={cx + (r - stroke / 2 - 3) * Math.cos((tAngle * Math.PI) / 180)}
            y1={cx + (r - stroke / 2 - 3) * Math.sin((tAngle * Math.PI) / 180)}
            x2={cx + (r + stroke / 2 + 3) * Math.cos((tAngle * Math.PI) / 180)}
            y2={cx + (r + stroke / 2 + 3) * Math.sin((tAngle * Math.PI) / 180)}
            stroke={targetColor}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}
