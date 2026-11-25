import { cn } from "@/lib/utils";

/** Tiny trend line. De-emphasised stroke with the latest point accented. */
export function Sparkline({
  values,
  width = 88,
  height = 28,
  color = "var(--primary)",
  className,
  min,
  max,
}: {
  values: number[];
  width?: number;
  height?: number;
  color?: string;
  className?: string;
  min?: number;
  max?: number;
}) {
  if (values.length < 2) {
    return <div className={cn("text-xs text-faint-foreground", className)} style={{ width, height }} />;
  }
  const lo = min ?? Math.min(...values);
  const hi = max ?? Math.max(...values);
  const span = hi - lo || 1;
  const pad = 4;
  const pts = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (width - pad * 2);
    const y = pad + (1 - (v - lo) / span) * (height - pad * 2);
    return [x, y] as const;
  });
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const area = `${d} L${pts[pts.length - 1][0].toFixed(1)},${height} L${pts[0][0].toFixed(1)},${height} Z`;
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden>
      <path d={area} fill={color} opacity={0.1} />
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r={3.5} fill={color} stroke="var(--card)" strokeWidth={2} />
    </svg>
  );
}
