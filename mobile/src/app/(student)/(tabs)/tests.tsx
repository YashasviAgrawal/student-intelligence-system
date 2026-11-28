import { View } from "react-native";
import { router } from "expo-router";
import { CheckCircle2, ChevronRight, ClipboardList, Clock3, Hourglass, Sparkles } from "lucide-react-native";
import { useTheme } from "@/theme";
import { useStartSelfTest, useStudentTests } from "@/lib/queries";
import { formatDate } from "@/lib/format";
import { Ring } from "@/charts";
import { Badge, Button, Card, Divider, EmptyState, ErrorState, PageTitle, PressRow, Row, Screen, ScreenSkeleton, Section } from "@/ui/core";
import { Aurora, SubjectDot, useToast } from "@/ui/surfaces";
import { T } from "@/ui/Text";

const KIND = { diagnostic: "Diagnostic", practice: "Practice", chapter: "Chapter check", mock: "Mock" } as const;

export default function Tests() {
  const { c } = useTheme();
  const toast = useToast();
  const q = useStudentTests();
  const start = useStartSelfTest();
  if (q.isLoading) return <ScreenSkeleton hero={false} />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const { tests, subjects } = q.data;
  const slot = new Map(subjects.map((s) => [s.id, s.colorSlot]));
  const upNext = tests.filter((t) => t.status !== "submitted");
  const done = tests.filter((t) => t.status === "submitted");
  const hasDiagnostic = done.some((t) => t.kind === "diagnostic");
  const kind = hasDiagnostic ? "practice" : "diagnostic";

  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <PageTitle title="Tests" subtitle="Every test is built for you, from your weak areas and the board pattern." />

      <Aurora style={{ padding: 20 }}>
        <Badge tone="ink" size="sm" icon={Sparkles} label={hasDiagnostic ? "Recommended" : "Start here"} />
        <T variant="title" tone="onInk" style={{ marginTop: 12 }}>
          {hasDiagnostic ? "Practise your weakest chapters" : "Take your diagnostic test"}
        </T>
        <T variant="callout" tone="inkMuted" style={{ marginTop: 6, lineHeight: 20 }}>
          {hasDiagnostic ? "12 questions chosen from the chapters where you're losing the most marks." : "25 questions, about 35 minutes. Shows where you stand and why."}
        </T>
        <Button
          title={hasDiagnostic ? "Practise weak areas" : "Start diagnostic"}
          variant="light"
          size="lg"
          style={{ marginTop: 16 }}
          loading={start.isPending}
          onPress={() => start.mutate({ kind }, { onSuccess: (x) => router.push(`/test/${x.testId}`), onError: (e) => toast(e.message, "error") })}
        />
      </Aurora>

      {upNext.length ? (
        <Section title="Up next">
          <View style={{ gap: 10 }}>
            {upNext.map((t) => (
              <Card key={t.id} onPress={() => router.push(`/test/${t.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
                <View style={{ width: 46, height: 46, borderRadius: 15, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" }}>
                  {t.status === "in_progress" ? <Hourglass size={20} color={c.onPrimarySoft} /> : <ClipboardList size={20} color={c.onPrimarySoft} />}
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <T variant="headline" numberOfLines={1}>
                    {t.title}
                  </T>
                  <Row gap={8}>
                    <T variant="caption" tone="muted">
                      {t.questionCount} Qs
                    </T>
                    <Row gap={3}>
                      <Clock3 size={12} color={c.mutedText} />
                      <T variant="caption" tone="muted">
                        {t.durationMin} min
                      </T>
                    </Row>
                    <Row gap={3}>
                      {t.subjectIds.slice(0, 5).map((id) => (
                        <SubjectDot key={id} slot={slot.get(id) ?? 1} size={7} />
                      ))}
                    </Row>
                  </Row>
                </View>
                {t.status === "in_progress" ? <Badge label="In progress" tone="average" size="sm" /> : <ChevronRight size={20} color={c.faintText} />}
              </Card>
            ))}
          </View>
        </Section>
      ) : null}

      <Section title="Completed" subtitle={done.length ? `${done.length} tests` : undefined}>
        {done.length ? (
          <Card padded={false} style={{ overflow: "hidden" }}>
            {done.map((t, i) => {
              const p = t.maxScore ? Math.round(((t.score ?? 0) / t.maxScore) * 100) : 0;
              return (
                <View key={t.id}>
                  {i ? <Divider /> : null}
                  <PressRow onPress={() => router.push(`/test/${t.id}/result`)} style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
                    <Ring value={p} size={44} stroke={5} color={p >= 80 ? c.strong : p >= 60 ? c.average : c.weak}>
                      <T variant="caption" weight="semibold" tabular style={{ fontSize: 11 }}>
                        {p}
                      </T>
                    </Ring>
                    <View style={{ flex: 1 }}>
                      <T variant="callout" weight="medium" numberOfLines={1}>
                        {t.title}
                      </T>
                      <T variant="caption" tone="muted">
                        {KIND[t.kind]} · {formatDate(t.submittedAt, true)} · {t.score}/{t.maxScore}
                      </T>
                    </View>
                    <ChevronRight size={18} color={c.faintText} />
                  </PressRow>
                </View>
              );
            })}
          </Card>
        ) : (
          <EmptyState icon={CheckCircle2} title="Nothing completed yet" body="Your results and answer reviews will appear here." />
        )}
      </Section>
    </Screen>
  );
}
