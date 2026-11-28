import { View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowRight, Check, Clock3, Lightbulb, Minus, Sparkles, X } from "lucide-react-native";
import { toneColors, useTheme } from "@/theme";
import { useTestResult } from "@/lib/queries";
import { formatDuration } from "@/lib/format";
import { Ring } from "@/charts";
import { Badge, Button, Card, ErrorState, ProgressBar, Row, Screen, ScreenSkeleton, Section, StackHeader } from "@/ui/core";
import { Aurora, GlassTile, SubjectIcon } from "@/ui/surfaces";
import { T } from "@/ui/Text";
import { ERROR_META } from "@/features/insights/labels";

const CONF_LABEL = { sure: "Sure", unsure: "Not sure", guess: "Guessing" } as const;

export default function TestResult() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useTestResult(id);
  if (q.isLoading) return <ScreenSkeleton />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const r = q.data;
  const kinds = (Object.keys(ERROR_META) as (keyof typeof ERROR_META)[]).filter((k) => r.mix[k]);

  return (
    <Screen tabBar={false} header={<StackHeader title="Result" onBack={() => router.navigate("/tests")} />}>
      <Aurora style={{ padding: 22, alignItems: "center" }}>
        <T variant="micro" tone="inkMuted">
          {r.test.title}
        </T>
        <View style={{ marginTop: 16 }}>
          <Ring value={r.percent} size={150} stroke={12} color="#ffffff" track="rgba(255,255,255,0.15)">
            <T variant="statLg" tone="onInk" style={{ fontSize: 40 }}>
              {r.percent}%
            </T>
            <T variant="caption" tone="inkMuted">
              {r.score}/{r.maxScore} marks
            </T>
          </Ring>
        </View>
        <Row gap={8} style={{ marginTop: 18, alignSelf: "stretch" }}>
          {[
            [Check, r.correct, "correct"],
            [X, r.wrong, "wrong"],
            [Minus, r.skipped, "skipped"],
            [Clock3, formatDuration(r.timeUsedSec), "time"],
          ].map(([Icon, v, l], i) => {
            const I = Icon as typeof Check;
            return (
              <GlassTile key={i} style={{ flex: 1, alignItems: "center", paddingVertical: 10, paddingHorizontal: 4 }}>
                <I size={15} color={c.inkMuted} />
                <T variant="headline" tone="onInk" tabular style={{ marginTop: 4 }}>
                  {String(v)}
                </T>
                <T variant="caption" tone="inkMuted" style={{ fontSize: 10.5 }}>
                  {l as string}
                </T>
              </GlassTile>
            );
          })}
        </Row>
      </Aurora>

      {kinds.length ? (
        <Card>
          <Row gap={8}>
            <Sparkles size={16} color={c.primary} />
            <T variant="headline">Why marks were lost</T>
          </Row>
          <T variant="caption" tone="muted" style={{ marginTop: 2, marginBottom: 14 }}>
            Based on your answers, confidence and timing
          </T>
          <View style={{ gap: 10 }}>
            {kinds.map((k) => {
              const m = ERROR_META[k];
              const t = toneColors(c, m.tone);
              return (
                <Row key={k} gap={12} style={{ alignItems: "flex-start", backgroundColor: c.muted, borderRadius: 16, padding: 12 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: t.bg, alignItems: "center", justifyContent: "center" }}>
                    <m.icon size={16} color={t.fg} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Row style={{ justifyContent: "space-between" }}>
                      <T variant="callout" weight="semibold">
                        {m.label}
                      </T>
                      <T variant="callout" tabular>
                        {r.mix[k]}
                      </T>
                    </Row>
                    <T variant="caption" tone="muted" style={{ lineHeight: 17 }}>
                      {m.meaning}
                    </T>
                  </View>
                </Row>
              );
            })}
          </View>
          <Button title="See your full analysis" iconRight={ArrowRight} variant="soft" block style={{ marginTop: 14 }} onPress={() => router.navigate("/insights")} />
        </Card>
      ) : null}

      <Card>
        <T variant="headline" style={{ marginBottom: 12 }}>
          By subject
        </T>
        <View style={{ gap: 14 }}>
          {r.bySubject.map((s) => {
            const p = Math.round((s.correct / s.total) * 100);
            return (
              <Row key={s.code} gap={12}>
                <SubjectIcon code={s.code} slot={s.colorSlot} size={30} />
                <View style={{ flex: 1, gap: 6 }}>
                  <Row style={{ justifyContent: "space-between" }}>
                    <T variant="callout" weight="medium">
                      {s.shortName}
                    </T>
                    <T variant="caption" tone="muted" tabular>
                      {s.correct}/{s.total}
                    </T>
                  </Row>
                  <ProgressBar value={p} tone={p >= 80 ? "strong" : p >= 60 ? "average" : "weak"} />
                </View>
              </Row>
            );
          })}
        </View>
      </Card>

      <Section title="Review answers">
        <View style={{ gap: 12 }}>
          {r.rows.map((row, i) => {
            const chosen = row.options.find((o) => o.id === row.selectedOptionId);
            const correct = row.options.find((o) => o.id === row.correctOptionId);
            const meta = row.kind ? ERROR_META[row.kind] : null;
            return (
              <Card key={row.questionId}>
                <Row gap={12} style={{ alignItems: "flex-start" }}>
                  <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: row.isCorrect ? c.strong : row.isCorrect === false ? c.weak : c.faintText }}>
                    {row.isCorrect ? <Check size={15} color="#fff" strokeWidth={3} /> : row.isCorrect === false ? <X size={15} color="#fff" strokeWidth={3} /> : <Minus size={15} color="#fff" strokeWidth={3} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <T variant="caption" tone="muted" style={{ fontSize: 11.5 }}>
                      Q{i + 1} · {row.subjectShort} · {row.chapterName}
                    </T>
                    <T variant="callout" style={{ marginTop: 4, lineHeight: 21 }}>
                      {row.stem}
                    </T>
                  </View>
                </Row>
                <View style={{ marginTop: 12, marginLeft: 40, gap: 6 }}>
                  {chosen && !row.isCorrect ? (
                    <View style={{ backgroundColor: c.weakSoft, borderRadius: 12, padding: 10 }}>
                      <T variant="caption" tone="weak" style={{ lineHeight: 18 }}>
                        Your answer: {chosen.text}
                        {row.confidence ? ` · marked “${CONF_LABEL[row.confidence]}”` : ""}
                      </T>
                    </View>
                  ) : null}
                  <View style={{ backgroundColor: c.strongSoft, borderRadius: 12, padding: 10 }}>
                    <T variant="caption" tone="strong" style={{ lineHeight: 18 }}>
                      Correct: {correct?.text}
                    </T>
                  </View>
                  {row.misconception ? (
                    <Row gap={8} style={{ alignItems: "flex-start", borderWidth: 1, borderStyle: "dashed", borderColor: c.border, borderRadius: 12, padding: 10 }}>
                      <Lightbulb size={14} color={c.averageInk} style={{ marginTop: 2 }} />
                      <T variant="caption" tone="muted" style={{ flex: 1, lineHeight: 18 }}>
                        <T variant="caption" weight="semibold">
                          Likely misconception:{" "}
                        </T>
                        {row.misconception}
                      </T>
                    </Row>
                  ) : null}
                  {row.explanation ? (
                    <T variant="caption" tone="muted" style={{ lineHeight: 18, paddingHorizontal: 2, paddingTop: 2 }}>
                      {row.explanation}
                    </T>
                  ) : null}
                  {meta ? <Badge label={meta.label} tone={meta.tone} size="sm" style={{ marginTop: 2 }} /> : null}
                </View>
              </Card>
            );
          })}
        </View>
      </Section>
    </Screen>
  );
}
