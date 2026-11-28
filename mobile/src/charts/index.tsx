import { useMemo, useState, type ReactNode } from "react";
import { View, type GestureResponderEvent, type LayoutChangeEvent } from "react-native";
import Svg, { Circle, G, Line, Path, Polygon, Text as SvgText } from "react-native-svg";
import { font, useTheme } from "@/theme";
import { T } from "@/ui/Text";

/* ── Ring: value 0–100 with an optional target tick ─────────────── */
export function Ring({
  value,
  target,
  size = 120,
  stroke = 10,
  color,
  track,
  targetColor = "#fbb315",
  children,
  label,
}: {
  value: number;
  target?: number | null;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  targetColor?: string;
  children?: ReactNode;
  label?: string;
}) {
  const { c } = useTheme();
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  const cx = size / 2;
  const ang = target != null ? ((Math.max(0, Math.min(100, target)) / 100) * 360 - 90) * (Math.PI / 180) : null;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessibilityRole="image" accessibilityLabel={label ?? `${Math.round(v)} percent`}>
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <Circle cx={cx} cy={cx} r={r} stroke={track ?? c.muted} strokeWidth={stroke} fill="none" />
        <Circle
          cx={cx}
          cy={cx}
          r={r}
          stroke={color ?? c.primary}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={circ * (1 - v / 100)}
          transform={`rotate(-90 ${cx} ${cx})`}
        />
        {ang != null ? (
          <Line
            x1={cx + (r - stroke / 2 - 3) * Math.cos(ang)}
            y1={cx + (r - stroke / 2 - 3) * Math.sin(ang)}
            x2={cx + (r + stroke / 2 + 3) * Math.cos(ang)}
            y2={cx + (r + stroke / 2 + 3) * Math.sin(ang)}
            stroke={targetColor}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}

/* ── Sparkline ──────────────────────────────────────────────────── */
export function Sparkline({ values, width = 80, height = 26, color }: { values: number[]; width?: number; height?: number; color?: string }) {
  const { c } = useTheme();
  if (values.length < 2) return <View style={{ width, height }} />;
  const col = color ?? c.primary;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const pad = 4;
  const pts = values.map((v, i) => [pad + (i / (values.length - 1)) * (width - pad * 2), pad + (1 - (v - lo) / span) * (height - pad * 2)] as const);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const [lx, ly] = pts[pts.length - 1];
  return (
    <Svg width={width} height={height}>
      <Path d={`${d} L${lx},${height} L${pts[0][0]},${height} Z`} fill={col} opacity={0.1} />
      <Path d={d} stroke={col} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={lx} cy={ly} r={3.5} fill={col} stroke={c.card} strokeWidth={2} />
    </Svg>
  );
}

/* ── Line chart with a touch crosshair + tooltip listing every series ─ */
export type Series = { key: string; label: string; color: string; dashed?: boolean };

function smoothPath(points: [number, number][]) {
  if (points.length < 2) return "";
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[Math.max(0, i - 1)];
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const [x3, y3] = points[Math.min(points.length - 1, i + 2)];
    const c1x = x1 + (x2 - x0) / 6;
    const c1y = y1 + (y2 - y0) / 6;
    const c2x = x2 - (x3 - x1) / 6;
    const c2y = y2 - (y3 - y1) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
  }
  return d;
}

export function LineChart({
  data,
  series,
  target,
  targetLabel = "Target",
  height = 200,
  yDomain,
}: {
  data: Record<string, string | number | null>[];
  series: Series[];
  target?: number | null;
  targetLabel?: string;
  height?: number;
  yDomain?: [number, number];
}) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const padL = 30;
  const padR = 8;
  const padT = 10;
  const padB = 22;

  const [lo, hi] = useMemo(() => {
    if (yDomain) return yDomain;
    const vals = data.flatMap((d) => series.map((s) => d[s.key]).filter((v): v is number => typeof v === "number"));
    if (target != null) vals.push(target);
    const min = Math.max(0, Math.floor((Math.min(...vals) - 6) / 10) * 10);
    const max = Math.min(100, Math.ceil((Math.max(...vals) + 4) / 10) * 10);
    return [min, Math.max(max, min + 10)] as [number, number];
  }, [data, series, target, yDomain]);

  const iw = Math.max(1, w - padL - padR);
  const ih = height - padT - padB;
  const x = (i: number) => padL + (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v: number) => padT + (1 - (v - lo) / (hi - lo)) * ih;
  const ticks = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) / 4) * i);
  const labelEvery = Math.max(1, Math.ceil(data.length / 4));

  const pick = (e: GestureResponderEvent) => {
    const px = e.nativeEvent.locationX;
    const i = Math.round(((px - padL) / iw) * (data.length - 1));
    setActive(Math.max(0, Math.min(data.length - 1, i)));
  };

  return (
    <View>
      {series.length > 1 || target != null ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14, marginBottom: 10 }}>
          {series.map((s) => (
            <View key={s.key} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={{ width: 14, height: 3, borderRadius: 2, backgroundColor: s.color }} />
              <T variant="caption" tone="muted">
                {s.label}
              </T>
            </View>
          ))}
          {target != null ? (
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={{ width: 14, height: 0, borderTopWidth: 1.5, borderStyle: "dashed", borderColor: c.mutedText }} />
              <T variant="caption" tone="muted">
                {targetLabel} {target}%
              </T>
            </View>
          ) : null}
        </View>
      ) : null}
      <View
        onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
        style={{ height }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={pick}
        onResponderMove={pick}
        onResponderRelease={() => setTimeout(() => setActive(null), 1600)}
        accessibilityRole="image"
        accessibilityLabel={`Chart: ${series.map((s) => s.label).join(", ")}`}
      >
        {w > 0 ? (
          <Svg width={w} height={height}>
            {ticks.map((t) => (
              <Line key={t} x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} stroke={c.chartGrid} strokeWidth={1} />
            ))}
            {ticks.map((t) => (
              <SvgText key={`l${t}`} x={padL - 6} y={y(t) + 3.5} fontSize={10} fill={c.faintText} textAnchor="end" fontFamily={font.regular}>
                {Math.round(t)}
              </SvgText>
            ))}
            {data.map((d, i) =>
              i % labelEvery === 0 || i === data.length - 1 ? (
                <SvgText key={`x${i}`} x={x(i)} y={height - 6} fontSize={10} fill={c.faintText} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fontFamily={font.regular}>
                  {String(d.label)}
                </SvgText>
              ) : null,
            )}
            {target != null ? <Line x1={padL} x2={w - padR} y1={y(target)} y2={y(target)} stroke={c.mutedText} strokeOpacity={0.6} strokeDasharray="3 3" strokeWidth={1.2} /> : null}
            {series.map((s) => {
              const pts = data.map((d, i) => (typeof d[s.key] === "number" ? ([x(i), y(d[s.key] as number)] as [number, number]) : null)).filter((p): p is [number, number] => !!p);
              const last = pts[pts.length - 1];
              return (
                <G key={s.key}>
                  <Path d={smoothPath(pts)} stroke={s.color} strokeWidth={2} fill="none" strokeDasharray={s.dashed ? "4 4" : undefined} strokeLinecap="round" />
                  {last ? <Circle cx={last[0]} cy={last[1]} r={4} fill={s.color} stroke={c.card} strokeWidth={2} /> : null}
                </G>
              );
            })}
            {active != null ? <Line x1={x(active)} x2={x(active)} y1={padT} y2={padT + ih} stroke={c.borderStrong} strokeWidth={1} /> : null}
            {active != null
              ? series.map((s) =>
                  typeof data[active][s.key] === "number" ? <Circle key={`a${s.key}`} cx={x(active)} cy={y(data[active][s.key] as number)} r={4.5} fill={s.color} stroke={c.card} strokeWidth={2} /> : null,
                )
              : null}
          </Svg>
        ) : null}
        {active != null && w > 0 ? (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              top: 0,
              left: Math.min(Math.max(0, x(active) - 70), w - 140),
              width: 140,
              backgroundColor: c.cardRaised,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: c.border,
              paddingHorizontal: 10,
              paddingVertical: 8,
              gap: 3,
              boxShadow: "0px 8px 24px -8px rgba(0,0,0,0.25)",
            }}
          >
            <T variant="caption" tone="muted" weight="medium">
              {String(data[active].label)}
            </T>
            {series.map((s) =>
              typeof data[active][s.key] === "number" ? (
                <View key={s.key} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <View style={{ width: 10, height: 2.5, borderRadius: 2, backgroundColor: s.color }} />
                  <T variant="caption" tone="muted" style={{ flex: 1 }} numberOfLines={1}>
                    {s.label}
                  </T>
                  <T variant="caption" weight="semibold" tabular>
                    {Math.round(data[active][s.key] as number)}%
                  </T>
                </View>
              ) : null,
            )}
          </View>
        ) : null}
      </View>
    </View>
  );
}

/* ── Radar (single series: the card title names it, so no legend) ─ */
export function Radar({ data, size = 240 }: { data: { label: string; score: number }[]; size?: number }) {
  const { c } = useTheme();
  const cx = size / 2;
  const R = size / 2 - 34;
  const n = data.length;
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [cx + Math.cos(a) * R * (v / 100), cx + Math.sin(a) * R * (v / 100)] as const;
  };
  const rings = [25, 50, 75, 100];
  const poly = data.map((d, i) => pt(i, d.score).join(",")).join(" ");
  return (
    <View style={{ alignItems: "center" }} accessibilityRole="image" accessibilityLabel={data.map((d) => `${d.label} ${d.score}`).join(", ")}>
      <Svg width={size} height={size}>
        {rings.map((r) => (
          <Polygon key={r} points={data.map((_, i) => pt(i, r).join(",")).join(" ")} fill="none" stroke={c.chartGrid} strokeWidth={1} />
        ))}
        {data.map((_, i) => {
          const [x2, y2] = pt(i, 100);
          return <Line key={i} x1={cx} y1={cx} x2={x2} y2={y2} stroke={c.chartGrid} strokeWidth={1} />;
        })}
        <Polygon points={poly} fill={c.primary} fillOpacity={0.14} stroke={c.primary} strokeWidth={2} strokeLinejoin="round" />
        {data.map((d, i) => {
          const [px, py] = pt(i, d.score);
          return <Circle key={`p${i}`} cx={px} cy={py} r={3.5} fill={c.primary} stroke={c.card} strokeWidth={2} />;
        })}
        {data.map((d, i) => {
          const [lx, ly] = pt(i, 122);
          return (
            <SvgText key={`t${i}`} x={lx} y={ly + 4} fontSize={11} fill={c.mutedText} textAnchor="middle" fontFamily={font.medium}>
              {d.label}
            </SvgText>
          );
        })}
      </Svg>
    </View>
  );
}
