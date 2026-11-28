import { View } from "react-native";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react-native";
import type { AnalysisReport, ProgressDTO, WeekCompletionDTO } from "@contracts";
import { subjectColor, useTheme } from "@/theme";
import { LineChart } from "@/charts";
import { Card, Divider, Row } from "@/ui/core";
import { SubjectIcon } from "@/ui/surfaces";
import { T } from "@/ui/Text";
import { formatDate, round, signed } from "@/lib/format";
import { VerdictPill } from "./blocks";

export function Delta({ value, suffix = " pts" }: { value: number; suffix?: string }) {
  const { c } = useTheme();
  const v = round(value, 1);
  const Icon = v > 0 ? ArrowUpRight : v < 0 ? ArrowDownRight : Minus;
  const col = v > 0 ? c.strongInk : v < 0 ? c.weakInk : c.mutedText;
  return (
    <Row gap={2}>
      <Icon size={14} color={col} />
      <T variant="caption" weight="semibold" tabular style={{ color: col }}>
        {signed(v)}
        {suffix}
      </T>
    </Row>
  );
}

/** The full "am I improving?" stack, shared by the student Progress tab and the mentor view. */
export function ProgressSections({ data }: { data: ProgressDTO }) {
  const { c } = useTheme();
  const r = data.report;
  if (!r) return null;
  const lows = Math.min(...data.timeline.map((t) => Math.min(t.current, t.predicted)), r.overall.target) - 8;
  return (
    <>
      <Card>
        <Row style={{ justifyContent: "space-between", marginBottom: 12, alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <T variant="headline">Towards the target</T>
            <T variant="caption" tone="muted">
              Current level and board forecast after each analysis
            </T>
          </View>
          <VerdictPill status={r.overall.status} size="sm" />
        </Row>
        <LineChart
          data={data.timeline}
          series={[
            { key: "predicted", label: "Predicted board %", color: c.primary },
            { key: "current", label: "Current level", color: c.subjects[2] },
          ]}
          target={r.overall.target}
          yDomain={[Math.max(0, Math.floor(lows / 10) * 10), 100]}
        />
      </Card>

      {data.diff ? (
        <Card>
          <T variant="headline">What changed</T>
          <T variant="caption" tone="muted" style={{ marginBottom: 12 }}>
            Since the analysis on {formatDate(data.previousAt, true)}
          </T>
          <Row gap={10}>
            {[
              ["Current level", data.diff.overallDelta],
              ["Predicted board %", data.diff.predictedDelta],
            ].map(([l, v]) => (
              <View key={l as string} style={{ flex: 1, backgroundColor: c.muted, borderRadius: 14, padding: 12 }}>
                <T variant="caption" tone="muted">
                  {l as string}
                </T>
                <Delta value={v as number} />
              </View>
            ))}
          </Row>
          <View style={{ marginTop: 8 }}>
            {data.diff.subjects.map((s, i) => (
              <View key={s.subjectId}>
                {i ? <Divider /> : null}
                <Row style={{ paddingVertical: 10 }}>
                  <SubjectIcon code={s.code} slot={s.colorSlot} size={26} />
                  <T variant="callout" weight="medium" style={{ flex: 1 }}>
                    {s.shortName}
                  </T>
                  <T variant="caption" tone="muted" tabular>
                    {s.from != null ? Math.round(s.from) : "–"} → {s.to != null ? Math.round(s.to) : "–"}%
                  </T>
                  <View style={{ width: 58, alignItems: "flex-end" }}>
                    <Delta value={s.delta} suffix="" />
                  </View>
                </Row>
              </View>
            ))}
          </View>
          {data.diff.improved.length || data.diff.declined.length ? (
            <View style={{ gap: 8, marginTop: 8 }}>
              {data.diff.improved.length ? <ChapterDelta title="Chapters that improved" items={data.diff.improved} good /> : null}
              {data.diff.declined.length ? <ChapterDelta title="Chapters that slipped" items={data.diff.declined} /> : null}
            </View>
          ) : null}
        </Card>
      ) : null}

      {data.examRows.length > 1 ? (
        <Card>
          <T variant="headline">School exams by subject</T>
          <T variant="caption" tone="muted" style={{ marginBottom: 12 }}>
            Percentage in each exam
          </T>
          <LineChart data={data.examRows} series={r.subjects.map((s) => ({ key: s.code, label: s.shortName, color: subjectColor(c, s.colorSlot) }))} yDomain={[30, 100]} height={210} />
        </Card>
      ) : null}

      <Card>
        <T variant="headline">Chapter mastery map</T>
        <T variant="caption" tone="muted" style={{ marginBottom: 14 }}>
          Every chapter, coloured by how well it’s known
        </T>
        <MasteryMap report={r} />
      </Card>

      {data.plans.length ? (
        <Card>
          <T variant="headline">Plan consistency</T>
          <T variant="caption" tone="muted" style={{ marginBottom: 14 }}>
            Share of weekly tasks completed
          </T>
          <Consistency weeks={data.plans} />
        </Card>
      ) : null}
    </>
  );
}

function ChapterDelta({ title, items, good }: { title: string; items: { chapterId: string; name: string; delta: number }[]; good?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ backgroundColor: good ? c.strongSoft : c.weakSoft, borderRadius: 14, padding: 12, gap: 4 }}>
      <T variant="caption" weight="semibold" tone={good ? "strong" : "weak"}>
        {title}
      </T>
      {items.map((ch) => (
        <Row key={ch.chapterId} style={{ justifyContent: "space-between" }}>
          <T variant="caption" numberOfLines={1} style={{ flex: 1 }}>
            {ch.name}
          </T>
          <T variant="caption" tone={good ? "strong" : "weak"} tabular>
            {signed(round(ch.delta), 0)}
          </T>
        </Row>
      ))}
    </View>
  );
}

export function MasteryMap({ report }: { report: AnalysisReport }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 12 }}>
      {report.subjects.map((s) => (
        <Row key={s.subjectId} gap={10} style={{ alignItems: "flex-start" }}>
          <Row gap={6} style={{ width: 64, paddingTop: 3 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: subjectColor(c, s.colorSlot) }} />
            <T variant="caption" weight="medium" style={{ fontSize: 12 }}>
              {s.shortName}
            </T>
          </Row>
          <View style={{ flex: 1, flexDirection: "row", flexWrap: "wrap", gap: 3 }}>
            {report.chapters
              .filter((ch) => ch.subjectId === s.subjectId)
              .map((ch) => (
                <View
                  key={ch.chapterId}
                  accessibilityLabel={`${ch.name} ${Math.round(ch.mastery)}%`}
                  style={{ height: 20, minWidth: 18, flexGrow: Math.max(1, ch.weightage / 4), borderRadius: 5, backgroundColor: ch.band === "strong" ? c.strong : ch.band === "average" ? c.average : c.weak, opacity: ch.estimated ? 0.32 : 1 }}
                />
              ))}
          </View>
        </Row>
      ))}
      <Row gap={12} style={{ flexWrap: "wrap" }}>
        {[
          ["Strong", c.strong, 1],
          ["Average", c.average, 1],
          ["Weak", c.weak, 1],
          ["Not tested yet", c.borderStrong, 0.6],
        ].map(([l, col, o]) => (
          <Row key={l as string} gap={5}>
            <View style={{ width: 10, height: 10, borderRadius: 3, backgroundColor: col as string, opacity: o as number }} />
            <T variant="caption" tone="muted" style={{ fontSize: 11 }}>
              {l as string}
            </T>
          </Row>
        ))}
      </Row>
    </View>
  );
}

function Consistency({ weeks }: { weeks: WeekCompletionDTO[] }) {
  const { c } = useTheme();
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", height: 110, gap: 10 }}>
        {weeks.map((w, i) => (
          <View key={w.weekStart} style={{ flex: 1, alignItems: "center", justifyContent: "flex-end", height: "100%", gap: 6 }} accessibilityLabel={`Week of ${formatDate(w.weekStart, true)}: ${w.done} of ${w.total} tasks`}>
            <T variant="caption" tone="muted" tabular style={{ fontSize: 11 }}>
              {Math.round(w.rate * 100)}%
            </T>
            <View style={{ width: 22, height: `${Math.max(4, w.rate * 78)}%`, borderTopLeftRadius: 4, borderTopRightRadius: 4, backgroundColor: i === weeks.length - 1 ? `${c.primary}66` : w.rate >= 0.6 ? c.primary : c.borderStrong }} />
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 10, marginTop: 6 }}>
        {weeks.map((w, i) => (
          <T key={w.weekStart} variant="caption" tone="muted" style={{ flex: 1, textAlign: "center", fontSize: 10.5 }}>
            {i === weeks.length - 1 ? "Now" : formatDate(w.weekStart, true)}
          </T>
        ))}
      </View>
    </View>
  );
}
