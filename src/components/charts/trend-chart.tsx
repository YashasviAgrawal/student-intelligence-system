"use client";

import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type TrendSeries = { key: string; label: string; color: string; dashed?: boolean };

/**
 * Line chart with crosshair tooltip listing every series at that x.
 * Thin 2px lines, end dots with a surface ring, recessive grid, one y-axis.
 */
export function TrendChart({
  data,
  series,
  target,
  targetLabel = "Target",
  height = 220,
  yDomain = [40, 100],
  showLegend = true,
}: {
  data: Record<string, string | number | null>[];
  series: TrendSeries[];
  target?: number | null;
  targetLabel?: string;
  height?: number;
  yDomain?: [number, number];
  showLegend?: boolean;
}) {
  return (
    <div>
      {showLegend && series.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-muted-foreground">
          {series.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <svg width="14" height="6" aria-hidden>
                <line x1="1" y1="3" x2="13" y2="3" stroke={s.color} strokeWidth="2.5" strokeLinecap="round" strokeDasharray={s.dashed ? "3 3" : undefined} />
              </svg>
              {s.label}
            </li>
          ))}
          {target != null && (
            <li className="flex items-center gap-1.5">
              <svg width="14" height="6" aria-hidden>
                <line x1="1" y1="3" x2="13" y2="3" stroke="var(--foreground)" strokeOpacity="0.5" strokeWidth="1.5" strokeDasharray="2 2" />
              </svg>
              {targetLabel} {target}%
            </li>
          )}
        </ul>
      )}
      <div style={{ height }} className="w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
            <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "var(--chart-axis)" }} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} interval="preserveStartEnd" minTickGap={16} />
            <YAxis domain={yDomain} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickCount={5} width={44} />
            {target != null && <ReferenceLine y={target} stroke="var(--foreground)" strokeOpacity={0.45} strokeDasharray="3 3" />}
            <Tooltip
              cursor={{ stroke: "var(--border-strong)", strokeWidth: 1 }}
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="min-w-36 rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-pop">
                    <div className="mb-1.5 font-medium text-muted-foreground">{label}</div>
                    {series.map((s) => {
                      const p = payload.find((x) => x.dataKey === s.key);
                      if (p?.value == null) return null;
                      return (
                        <div key={s.key} className="flex items-center justify-between gap-3 py-0.5">
                          <span className="flex items-center gap-1.5 text-muted-foreground">
                            <span className="h-0.5 w-3 rounded-full" style={{ background: s.color }} />
                            {s.label}
                          </span>
                          <span className="font-semibold tabular text-foreground">{Math.round(Number(p.value))}%</span>
                        </div>
                      );
                    })}
                  </div>
                );
              }}
            />
            {series.map((s) => (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.dashed ? "4 4" : undefined}
                dot={false}
                activeDot={{ r: 4.5, stroke: "var(--card)", strokeWidth: 2 }}
                connectNulls
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
