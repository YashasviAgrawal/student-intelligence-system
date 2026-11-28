import { View } from "react-native";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowRight, BadgeCheck, Clock3, Flag, Gauge, ListChecks, RotateCcw, Sparkles } from "lucide-react-native";
import { useTheme } from "@/theme";
import { useStudentHome, useTestIntro } from "@/lib/queries";
import { Badge, Button, Card, ErrorState, Row, Screen, ScreenSkeleton, StackHeader } from "@/ui/core";
import { SubjectIcon } from "@/ui/surfaces";
import { T } from "@/ui/Text";

export default function TestIntro() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useTestIntro(id);
  const home = useStudentHome();
  if (q.isLoading) return <ScreenSkeleton hero={false} />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const { test, attempt, questionCount } = q.data;
  if (attempt?.submittedAt) return <Redirect href={`/test/${id}/result`} />;
  const subj = new Map((home.data?.student.subjects ?? []).map((s) => [s.id, s]));
  const subjectLines = test.personalisation.lines.filter((l) => !l.chapterId);
  const chapterLines = test.personalisation.lines.filter((l) => l.chapterId).slice(0, 4);

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      <Screen tabBar={false} header={<StackHeader transparent />}>
        <View style={{ gap: 10 }}>
          <Badge label={test.kind === "diagnostic" ? "Diagnostic" : "Practice"} tone="primary" size="sm" />
          <T variant="displayLg">{test.title}</T>
        </View>
        <Row gap={10}>
          {[
            [ListChecks, `${questionCount}`, "questions"],
            [Clock3, `${test.durationMin}`, "minutes"],
            [Gauge, `${subjectLines.length}`, subjectLines.length === 1 ? "subject" : "subjects"],
          ].map(([Icon, v, l], i) => {
            const I = Icon as typeof Clock3;
            return (
              <Card key={i} style={{ flex: 1, padding: 14 }}>
                <I size={16} color={c.mutedText} />
                <T variant="stat" style={{ marginTop: 8 }}>
                  {v as string}
                </T>
                <T variant="caption" tone="muted">
                  {l as string}
                </T>
              </Card>
            );
          })}
        </Row>

        <Card>
          <Row gap={8}>
            <Sparkles size={16} color={c.primary} />
            <T variant="callout" weight="semibold">
              How this test was made for you
            </T>
          </Row>
          <T variant="callout" tone="muted" style={{ marginTop: 6, lineHeight: 20 }}>
            {test.personalisation.summary}
          </T>
          <View style={{ marginTop: 14, gap: 14 }}>
            {subjectLines.map((l) => {
              const s = subj.get(l.subjectId);
              return (
                <Row key={l.subjectId} gap={12} style={{ alignItems: "flex-start" }}>
                  {s ? <SubjectIcon code={s.code} slot={s.colorSlot} size={30} /> : null}
                  <View style={{ flex: 1 }}>
                    <Row style={{ justifyContent: "space-between" }}>
                      <T variant="callout" weight="medium">
                        {l.label}
                      </T>
                      <T variant="caption" tone="muted" tabular>
                        {l.count} Qs
                      </T>
                    </Row>
                    <T variant="caption" tone="muted" style={{ lineHeight: 17 }}>
                      {l.why}
                    </T>
                  </View>
                </Row>
              );
            })}
          </View>
          {chapterLines.length ? (
            <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.border, borderStyle: "dashed", gap: 8 }}>
              <T variant="caption" tone="muted" weight="medium">
                Extra focus on
              </T>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {chapterLines.map((l) => (
                  <Badge key={l.chapterId} label={`${l.label} · ${l.count}`} size="sm" />
                ))}
              </View>
            </View>
          ) : null}
        </Card>

        <View style={{ gap: 14 }}>
          <T variant="callout" tone="muted" weight="semibold">
            Before you start
          </T>
          {[
            [BadgeCheck, "Rate your confidence", "After each answer, tap Sure, Not sure or Guessing. It's how we tell a careless slip from a concept gap."],
            [Flag, "Flag and come back", "Unsure? Flag it and move on. The palette shows what's left."],
            [Clock3, "Your progress saves itself", "You can leave and resume, but the timer keeps running."],
          ].map(([Icon, t, d], i) => {
            const I = Icon as typeof Flag;
            return (
              <Row key={i} gap={12} style={{ alignItems: "flex-start" }}>
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.muted, alignItems: "center", justifyContent: "center" }}>
                  <I size={16} color={c.mutedText} />
                </View>
                <View style={{ flex: 1 }}>
                  <T variant="callout" weight="medium">
                    {t as string}
                  </T>
                  <T variant="caption" tone="muted" style={{ lineHeight: 18 }}>
                    {d as string}
                  </T>
                </View>
              </Row>
            );
          })}
        </View>
      </Screen>
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 14, backgroundColor: c.canvas, borderTopWidth: 1, borderTopColor: c.border }}>
        <Button
          title={attempt ? "Resume test" : "Start test"}
          icon={attempt ? RotateCcw : undefined}
          iconRight={attempt ? undefined : ArrowRight}
          size="xl"
          block
          onPress={() => router.push(`/test/${id}/take`)}
        />
      </View>
    </View>
  );
}
