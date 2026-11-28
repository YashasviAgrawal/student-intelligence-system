import { useState } from "react";
import { View } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Brain, Info } from "lucide-react-native";
import { toneColors, useTheme } from "@/theme";
import { useInsights } from "@/lib/queries";
import { formatDate } from "@/lib/format";
import { Radar } from "@/charts";
import { Button, Card, EmptyState, ErrorState, PageTitle, Row, Screen, ScreenSkeleton, Section, Segmented } from "@/ui/core";
import { T } from "@/ui/Text";
import { EffortCheck, MarksAtRisk, PriorityMatrix, ReasonList, SubjectInsightCard, SwotGrid, VerdictHero } from "@/features/insights/blocks";
import { ERROR_META } from "@/features/insights/labels";

type Tab = "overview" | "subjects" | "board" | "swot";

export default function Insights() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>((["overview", "subjects", "board", "swot"].includes(params.tab ?? "") ? params.tab : "overview") as Tab);
  const q = useInsights();
  if (q.isLoading) return <ScreenSkeleton />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const r = q.data.report;

  if (!r) {
    return (
      <Screen>
        <PageTitle title="Insights" />
        <EmptyState icon={Brain} title="Your analysis appears after the diagnostic" body="We'll show where you stand, why each subject is strong or weak, and where marks are at risk." action={<Button title="Go to tests" onPress={() => router.push("/tests")} />} />
      </Screen>
    );
  }
  const ordered = [...r.subjects].sort((a, b) => (a.isFocus === b.isFocus ? (a.score ?? 0) - (b.score ?? 0) : a.isFocus ? -1 : 1));
  const totalErrors = Object.values(r.errorProfile).reduce((a, b) => a + b, 0);

  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <View style={{ gap: 8 }}>
        <PageTitle title="Insights" />
        <Row gap={6} style={{ alignItems: "flex-start" }}>
          <Info size={13} color={c.mutedText} style={{ marginTop: 2 }} />
          <T variant="caption" tone="muted" style={{ flex: 1 }}>
            Updated {formatDate(q.data.createdAt)} · {r.coverage.exams} exams and {r.coverage.answered} test answers{r.coverage.confidence === "low" ? " (early estimate)" : ""}
          </T>
        </Row>
      </View>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: "overview", label: "Overview" },
          { value: "subjects", label: "Subjects" },
          { value: "board", label: "Board" },
          { value: "swot", label: "SWOT" },
        ]}
      />

      {tab === "overview" ? (
        <>
          <VerdictHero report={r} />
          <Card>
            <T variant="headline">Is your effort enough?</T>
            <T variant="caption" tone="muted" style={{ marginTop: 2, marginBottom: 14 }}>
              {Math.floor(r.overall.weeksLeft)} weeks until the boards
            </T>
            <EffortCheck report={r} />
          </Card>
          <Card>
            <Row style={{ justifyContent: "space-between" }}>
              <View>
                <T variant="headline">Learning capability</T>
                <T variant="caption" tone="muted">
                  How you learn, not just what you score
                </T>
              </View>
              <T variant="stat">{r.capability.index}</T>
            </Row>
            <Radar data={r.capability.dimensions.map((d) => ({ label: d.label, score: d.score }))} size={260} />
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {r.capability.dimensions.map((d) => {
                const tone = d.score >= 75 ? "strong" : d.score >= 55 ? "average" : "weak";
                return (
                  <View key={d.key} style={{ width: "48.5%", backgroundColor: c.muted, borderRadius: 12, padding: 10 }}>
                    <Row style={{ justifyContent: "space-between" }}>
                      <T variant="caption" weight="semibold">
                        {d.label}
                      </T>
                      <T variant="caption" weight="semibold" tone={tone} tabular>
                        {d.score}
                      </T>
                    </Row>
                    <T variant="caption" tone="muted" style={{ fontSize: 11, marginTop: 2 }}>
                      {d.note}
                    </T>
                  </View>
                );
              })}
            </View>
          </Card>
          {totalErrors > 0 ? (
            <Card>
              <T variant="headline">How you lose marks</T>
              <T variant="caption" tone="muted" style={{ marginTop: 2, marginBottom: 14 }}>
                Every wrong answer, classified by confidence and timing
              </T>
              <View style={{ flexDirection: "row", height: 12, borderRadius: 6, overflow: "hidden", gap: 2, marginBottom: 14 }}>
                {(Object.keys(ERROR_META) as (keyof typeof ERROR_META)[]).map((k) =>
                  r.errorProfile[k] ? <View key={k} style={{ flex: r.errorProfile[k], backgroundColor: toneColors(c, ERROR_META[k].tone).solid }} /> : null,
                )}
              </View>
              <View style={{ gap: 12 }}>
                {(Object.keys(ERROR_META) as (keyof typeof ERROR_META)[])
                  .filter((k) => r.errorProfile[k])
                  .map((k) => {
                    const m = ERROR_META[k];
                    const t = toneColors(c, m.tone);
                    return (
                      <Row key={k} gap={12} style={{ alignItems: "flex-start" }}>
                        <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: t.bg, alignItems: "center", justifyContent: "center" }}>
                          <m.icon size={16} color={t.fg} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Row style={{ justifyContent: "space-between" }}>
                            <T variant="callout" weight="semibold">
                              {m.label}
                            </T>
                            <T variant="callout" tone="muted" tabular>
                              {r.errorProfile[k]}
                            </T>
                          </Row>
                          <T variant="caption" tone="muted" style={{ lineHeight: 17 }}>
                            Fix: {m.fix}
                          </T>
                        </View>
                      </Row>
                    );
                  })}
              </View>
            </Card>
          ) : null}
          {r.habitFlags.length ? (
            <Section title="Habits holding you back" subtitle="From your study-habits answers">
              <ReasonList reasons={r.habitFlags} />
            </Section>
          ) : null}
        </>
      ) : null}

      {tab === "subjects" ? (
        <View style={{ gap: 12 }}>
          <T variant="callout" tone="muted">
            Focus subjects first. Each shows why it’s strong or weak, with the evidence.
          </T>
          {ordered.map((s) => (
            <SubjectInsightCard key={s.subjectId} s={s} chapters={r.chapters} />
          ))}
        </View>
      ) : null}

      {tab === "board" ? (
        <>
          <Card>
            <T variant="headline">Marks at risk</T>
            <T variant="caption" tone="muted" style={{ marginTop: 2, marginBottom: 14 }}>
              Board weightage × what you haven’t mastered yet
            </T>
            <MarksAtRisk items={r.marksAtRisk} limit={8} />
          </Card>
          <Card>
            <T variant="headline">Priority matrix</T>
            <T variant="caption" tone="muted" style={{ marginTop: 2, marginBottom: 14 }}>
              Where an hour of study is worth the most
            </T>
            <PriorityMatrix priority={r.priority} />
          </Card>
        </>
      ) : null}

      {tab === "swot" ? (
        <View style={{ gap: 12 }}>
          <T variant="callout" tone="muted">
            Weaknesses are today’s problems. Threats are the ones likely to show up on exam day if nothing changes.
          </T>
          <SwotGrid swot={r.swot} />
        </View>
      ) : null}
    </Screen>
  );
}
