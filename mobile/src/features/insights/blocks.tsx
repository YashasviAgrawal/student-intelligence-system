import { ScrollView, View } from "react-native";
import { ArrowDownRight, ArrowUpRight, CheckCircle2, CircleAlert, Gauge, ShieldAlert, Sparkle, Target, TrendingUp, TriangleAlert } from "lucide-react-native";
import type { AnalysisReport, Band, ChapterInsight, Reason, SubjectInsight, VerdictStatus } from "@contracts";
import { subjectColor, toneColors, useTheme } from "@/theme";
import { Ring, Sparkline } from "@/charts";
import { Badge, Card, ProgressBar, Row, type Tone } from "@/ui/core";
import { Aurora, GlassTile, SubjectIcon } from "@/ui/surfaces";
import { T } from "@/ui/Text";
import { round, signed } from "@/lib/format";
import { BAND, QUADRANT_META, VERDICT } from "./labels";

export function VerdictPill({ status, size = "md" }: { status: VerdictStatus; size?: "sm" | "md" }) {
  const v = VERDICT[status];
  return <Badge label={v.label} tone={v.tone} icon={v.icon} size={size} />;
}

export function BandPill({ band }: { band: Band | null }) {
  if (!band) return <Badge label="No data" size="sm" />;
  return <Badge label={BAND[band].label} tone={BAND[band].tone} dot size="sm" />;
}

/* ── Verdict hero: where am I, am I on track, is my effort enough? ── */
export function VerdictHero({ report }: { report: AnalysisReport }) {
  const { c } = useTheme();
  const o = report.overall;
  const v = VERDICT[o.status];
  const dot = toneColors(c, v.tone).solid;
  return (
    <Aurora style={{ padding: 20 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <Badge tone="ink" size="sm" icon={Sparkle} label={`${o.level} · ${o.grade}`} />
        <Row gap={6} style={{ backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 999, paddingHorizontal: 10, height: 26 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: dot }} />
          <T variant="caption" tone="onInk" weight="medium">
            {v.label}
          </T>
        </Row>
      </Row>
      <Row gap={18} style={{ marginTop: 16 }}>
        <Ring value={o.predicted} target={o.target} size={118} stroke={10} color="#ffffff" track="rgba(255,255,255,0.15)" label={`Predicted ${o.predicted}%, target ${o.target}%`}>
          <T variant="stat" tone="onInk" style={{ fontSize: 28 }}>
            {Math.round(o.predicted)}%
          </T>
          <T variant="micro" tone="inkMuted" style={{ fontSize: 9.5, marginTop: 2 }}>
            predicted
          </T>
        </Ring>
        <View style={{ flex: 1 }}>
          <T variant="display" tone="onInk" style={{ fontSize: 26, lineHeight: 29 }}>
            {o.headline}
          </T>
          <T variant="caption" tone="inkMuted" style={{ marginTop: 6 }}>
            Target {o.target}% · grade {o.predictedGrade} forecast
          </T>
        </View>
      </Row>
      <Row gap={8} style={{ marginTop: 18 }}>
        {[
          ["Now", `${Math.round(o.current)}%`],
          ["Pace", `${signed(o.velocityPerWeek)}/wk`],
          ["Boards in", `${Math.floor(o.weeksLeft)} wks`],
        ].map(([l, val]) => (
          <GlassTile key={l} style={{ flex: 1, paddingVertical: 10 }}>
            <T variant="micro" tone="inkMuted" style={{ fontSize: 9.5 }}>
              {l}
            </T>
            <T variant="headline" tone="onInk" tabular style={{ marginTop: 2 }}>
              {val}
            </T>
          </GlassTile>
        ))}
      </Row>
      <GlassTile style={{ marginTop: 10, flexDirection: "row", gap: 8 }}>
        {o.effortEnough ? <CheckCircle2 size={16} color={c.strong} style={{ marginTop: 2 }} /> : <TriangleAlert size={16} color={c.average} style={{ marginTop: 2 }} />}
        <T variant="caption" tone="inkMuted" style={{ flex: 1, lineHeight: 18 }}>
          <T variant="caption" tone="onInk" weight="semibold">
            {o.effortEnough ? "Your current effort is enough. " : "Current effort isn't enough yet. "}
          </T>
          {o.explanation}
        </T>
      </GlassTile>
    </Aurora>
  );
}

/* ── Subjects strip (Home) ──────────────────────────────────────── */
export function SubjectStrip({ subjects }: { subjects: SubjectInsight[] }) {
  const { c } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
      {subjects.map((s) => (
        <Card key={s.subjectId} style={{ width: 152, padding: 14 }}>
          <Row style={{ justifyContent: "space-between" }}>
            <SubjectIcon code={s.code} slot={s.colorSlot} size={30} />
            <BandPill band={s.band} />
          </Row>
          <T variant="callout" tone="muted" weight="medium" style={{ marginTop: 12 }}>
            {s.shortName}
          </T>
          <Row style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
            <T variant="stat">{s.score != null ? Math.round(s.score) : "–"}%</T>
            <Sparkline values={s.history.map((h) => h.pct)} width={56} height={24} color={subjectColor(c, s.colorSlot)} />
          </Row>
          <T variant="caption" tone="muted" style={{ marginTop: 2, fontSize: 11 }}>
            target {s.target}%
          </T>
        </Card>
      ))}
    </ScrollView>
  );
}

/* ── Reasons (why weak / why strong) ────────────────────────────── */
export function ReasonList({ reasons, limit = 4 }: { reasons: Reason[]; limit?: number }) {
  const { c } = useTheme();
  if (!reasons.length)
    return (
      <T variant="callout" tone="muted">
        Not enough evidence yet. A test in this subject will tell us more.
      </T>
    );
  return (
    <View style={{ gap: 8 }}>
      {reasons.slice(0, limit).map((r, i) => {
        const neg = r.tone === "negative";
        return (
          <Row key={i} gap={10} style={{ alignItems: "flex-start", backgroundColor: neg ? c.weakSoft : c.strongSoft, borderRadius: 14, padding: 12 }}>
            {neg ? <CircleAlert size={16} color={c.weakInk} style={{ marginTop: 2 }} /> : <CheckCircle2 size={16} color={c.strongInk} style={{ marginTop: 2 }} />}
            <View style={{ flex: 1 }}>
              <T variant="callout" weight="semibold">
                {r.title}
              </T>
              <T variant="caption" tone="muted" style={{ marginTop: 2, lineHeight: 18 }}>
                {r.evidence}
              </T>
            </View>
          </Row>
        );
      })}
    </View>
  );
}

export function SubjectInsightCard({ s, chapters }: { s: SubjectInsight; chapters: ChapterInsight[] }) {
  const { c } = useTheme();
  const mine = chapters.filter((x) => x.subjectId === s.subjectId).sort((a, b) => a.mastery - b.mastery);
  const neg = s.reasons.filter((r) => r.tone === "negative");
  const pos = s.reasons.filter((r) => r.tone === "positive");
  return (
    <Card>
      <Row>
        <SubjectIcon code={s.code} slot={s.colorSlot} size={42} />
        <View style={{ flex: 1, gap: 4 }}>
          <T variant="headline">{s.shortName}</T>
          <Row gap={8}>
            <BandPill band={s.band} />
            {s.trendPerExam !== 0 ? (
              <Row gap={2}>
                {s.trendPerExam > 0 ? <ArrowUpRight size={14} color={c.strongInk} /> : <ArrowDownRight size={14} color={c.weakInk} />}
                <T variant="caption" tone={s.trendPerExam > 0 ? "strong" : "weak"}>
                  {signed(s.trendPerExam)} per exam
                </T>
              </Row>
            ) : null}
          </Row>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <T variant="stat">{s.score != null ? Math.round(s.score) : "–"}%</T>
          <T variant="caption" tone="muted" style={{ fontSize: 11 }}>
            target {s.target}%
          </T>
        </View>
      </Row>
      <View style={{ marginTop: 14 }}>
        <ProgressBar value={s.score ?? 0} marker={s.target} tone={(s.band ?? "neutral") as Tone} height={7} />
      </View>
      {s.selfAwareness && s.selfAwareness !== "accurate" ? (
        <View style={{ marginTop: 12, borderWidth: 1, borderStyle: "dashed", borderColor: c.border, borderRadius: 12, padding: 10 }}>
          <T variant="caption" tone="muted">
            {s.selfAwareness === "overconfident" ? "You feel stronger here than your results show." : "You're better at this than you think. Trust it."}
          </T>
        </View>
      ) : null}
      {neg.length ? (
        <View style={{ marginTop: 16, gap: 8 }}>
          <T variant="micro" tone="faint">
            {s.band === "weak" ? "Why it's weak" : "What's holding it back"}
          </T>
          <ReasonList reasons={neg} limit={3} />
        </View>
      ) : null}
      {pos.length ? (
        <View style={{ marginTop: 16, gap: 8 }}>
          <T variant="micro" tone="faint">
            What’s working
          </T>
          <ReasonList reasons={pos} limit={2} />
        </View>
      ) : null}
      <View style={{ marginTop: 16, gap: 10, borderTopWidth: 1, borderTopColor: c.border, paddingTop: 14 }}>
        <T variant="micro" tone="faint">
          Weakest chapters
        </T>
        {mine.slice(0, 3).map((ch) => (
          <Row key={ch.chapterId} gap={10}>
            <T variant="caption" numberOfLines={1} style={{ flex: 1 }}>
              {ch.name}
            </T>
            <View style={{ width: 70 }}>
              <ProgressBar value={ch.mastery} tone={ch.band} height={5} />
            </View>
            <T variant="caption" tone="muted" tabular style={{ width: 34, textAlign: "right" }}>
              {Math.round(ch.mastery)}%
            </T>
          </Row>
        ))}
      </View>
    </Card>
  );
}

/* ── Board intelligence ─────────────────────────────────────────── */
export function MarksAtRisk({ items, limit = 5 }: { items: ChapterInsight[]; limit?: number }) {
  const { c } = useTheme();
  const max = Math.max(...items.map((i) => i.marksAtRisk), 1);
  return (
    <View style={{ gap: 14 }}>
      {items.slice(0, limit).map((ch, i) => (
        <Row key={ch.chapterId} gap={10}>
          <T variant="caption" tone="faint" tabular style={{ width: 14 }}>
            {i + 1}
          </T>
          <SubjectIcon code={ch.subjectCode} slot={ch.colorSlot} size={28} />
          <View style={{ flex: 1, gap: 5 }}>
            <Row style={{ justifyContent: "space-between" }}>
              <T variant="callout" weight="medium" numberOfLines={1} style={{ flex: 1 }}>
                {ch.name}
              </T>
              <T variant="callout" weight="semibold" tone="weak" tabular>
                −{round(ch.marksAtRisk, 1)}
              </T>
            </Row>
            <Row gap={8}>
              <View style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: c.muted }}>
                <View style={{ width: `${(ch.marksAtRisk / max) * 100}%`, height: "100%", borderRadius: 3, backgroundColor: c.weak, opacity: 0.85 }} />
              </View>
              <T variant="caption" tone="muted" tabular style={{ fontSize: 11 }}>
                {Math.round(ch.mastery)}% of {ch.weightage}m
              </T>
            </Row>
          </View>
        </Row>
      ))}
    </View>
  );
}

export function PriorityMatrix({ priority }: { priority: AnalysisReport["priority"] }) {
  const { c } = useTheme();
  const order = ["fix_first", "protect", "quick_wins", "maintain"] as const;
  return (
    <View style={{ gap: 8 }}>
      <Row style={{ justifyContent: "space-between", paddingHorizontal: 2 }}>
        <T variant="micro" tone="faint" style={{ fontSize: 9.5 }}>
          Low mastery
        </T>
        <T variant="micro" tone="faint" style={{ fontSize: 9.5 }}>
          High mastery
        </T>
      </Row>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {order.map((q) => {
          const meta = QUADRANT_META[q];
          const t = toneColors(c, meta.tone);
          const items = priority[q];
          return (
            <View key={q} style={{ width: "48.5%", minHeight: 150, borderRadius: 18, padding: 12, backgroundColor: meta.tone === "neutral" ? c.muted : t.bg, borderWidth: 1, borderColor: meta.tone === "neutral" ? c.border : `${t.solid}40` }}>
              <Row style={{ justifyContent: "space-between" }}>
                <T variant="callout" weight="semibold">
                  {meta.label}
                </T>
                <T variant="caption" tone="muted" tabular>
                  {items.length}
                </T>
              </Row>
              <T variant="caption" tone="muted" style={{ fontSize: 11, marginTop: 2 }}>
                {meta.hint}
              </T>
              <View style={{ marginTop: 8, gap: 4 }}>
                {items.slice(0, 4).map((ch) => (
                  <Row key={ch.chapterId} gap={6}>
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: subjectColor(c, ch.colorSlot) }} />
                    <T variant="caption" numberOfLines={1} style={{ flex: 1, fontSize: 12 }}>
                      {ch.name}
                    </T>
                  </Row>
                ))}
                {items.length > 4 ? (
                  <T variant="caption" tone="muted" style={{ fontSize: 11 }}>
                    +{items.length - 4} more
                  </T>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
      <T variant="caption" tone="faint" style={{ fontSize: 11 }}>
        Top row: heavy chapters · bottom row: lighter chapters
      </T>
    </View>
  );
}

/* ── SWOT ───────────────────────────────────────────────────────── */
export function SwotGrid({ swot }: { swot: AnalysisReport["swot"] }) {
  const blocks = [
    { key: "strengths", title: "Strengths", sub: "What's working now", icon: TrendingUp, tone: "strong" as Tone },
    { key: "weaknesses", title: "Weaknesses", sub: "Current problems", icon: CircleAlert, tone: "weak" as Tone },
    { key: "opportunities", title: "Opportunities", sub: "Cheap marks available", icon: Target, tone: "info" as Tone },
    { key: "threats", title: "Threats", sub: "Problems likely later", icon: ShieldAlert, tone: "average" as Tone },
  ] as const;
  return (
    <View style={{ gap: 12 }}>
      {blocks.map((b) => (
        <SwotCard key={b.key} title={b.title} sub={b.sub} icon={b.icon} tone={b.tone} items={swot[b.key]} />
      ))}
    </View>
  );
}

function SwotCard({ title, sub, icon: Icon, tone, items }: { title: string; sub: string; icon: typeof Target; tone: Tone; items: { title: string; detail: string }[] }) {
  const { c } = useTheme();
  const t = toneColors(c, tone);
  return (
    <Card>
      <Row gap={10} style={{ marginBottom: 12 }}>
        <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: t.bg, alignItems: "center", justifyContent: "center" }}>
          <Icon size={17} color={t.fg} />
        </View>
        <View>
          <T variant="headline" style={{ fontSize: 15 }}>
            {title}
          </T>
          <T variant="caption" tone="muted" style={{ fontSize: 11.5 }}>
            {sub}
          </T>
        </View>
      </Row>
      {items.length ? (
        <View style={{ gap: 10 }}>
          {items.map((it, i) => (
            <View key={i} style={{ borderLeftWidth: 2, borderLeftColor: c.border, paddingLeft: 12 }}>
              <T variant="callout" weight="medium">
                {it.title}
              </T>
              <T variant="caption" tone="muted" style={{ lineHeight: 18 }}>
                {it.detail}
              </T>
            </View>
          ))}
        </View>
      ) : (
        <T variant="caption" tone="muted">
          Nothing notable yet.
        </T>
      )}
    </Card>
  );
}

/* ── Effort check ───────────────────────────────────────────────── */
export function EffortCheck({ report }: { report: AnalysisReport }) {
  const { c } = useTheme();
  const o = report.overall;
  const need = Math.max(0, o.requiredPerWeek);
  const have = Math.max(0, o.velocityPerWeek);
  const max = Math.max(need, have, 0.5) * 1.15;
  const bar = (label: string, value: string, pctW: number, color: string, tone: "default" | "strong" | "weak") => (
    <View style={{ gap: 6 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <T variant="caption" tone="muted">
          {label}
        </T>
        <T variant="caption" weight="semibold" tone={tone} tabular>
          {value}
        </T>
      </Row>
      <View style={{ height: 10, borderRadius: 5, backgroundColor: c.muted }}>
        <View style={{ width: `${pctW}%`, height: "100%", borderRadius: 5, backgroundColor: color }} />
      </View>
    </View>
  );
  return (
    <View style={{ gap: 12 }}>
      {bar(`Pace needed for ${o.target}%`, `+${round(need, 1)} pts/wk`, (need / max) * 100, c.text, "default")}
      {bar("Your current pace", `${signed(o.velocityPerWeek)} pts/wk`, (have / max) * 100, o.effortEnough ? c.strong : c.weak, o.effortEnough ? "strong" : "weak")}
      <Row gap={8} style={{ alignItems: "flex-start" }}>
        <Gauge size={14} color={c.mutedText} style={{ marginTop: 2 }} />
        <T variant="caption" tone="muted" style={{ flex: 1, lineHeight: 18 }}>
          {o.effortEnough
            ? "Keep this rhythm: your weekly plan protects it."
            : `Close the gap by fixing heavy chapters first: each is worth ${round(report.priority.fix_first[0]?.marksAtRisk ?? 2, 1)}+ marks.`}
        </T>
      </Row>
    </View>
  );
}
