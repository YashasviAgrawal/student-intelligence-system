import { View } from "react-native";
import { router } from "expo-router";
import { BellOff, ChevronRight } from "lucide-react-native";
import { useTheme } from "@/theme";
import { useRoster } from "@/lib/queries";
import { Avatar, Card, Divider, EmptyState, ErrorState, PageTitle, PressRow, Row, Screen, ScreenSkeleton } from "@/ui/core";
import { T } from "@/ui/Text";

const SEV = {
  high: { label: "Act now", tone: "weak" as const },
  medium: { label: "This week", tone: "average" as const },
  low: { label: "Keep an eye on", tone: "muted" as const },
};

export default function MentorAlerts() {
  const { c } = useTheme();
  const q = useRoster();
  if (q.isLoading) return <ScreenSkeleton hero={false} />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const all = q.data.flatMap((r) => r.alerts.map((a) => ({ ...a, r })));
  const dot = { high: c.weak, medium: c.average, low: c.borderStrong };

  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <PageTitle title="Alerts" subtitle="Raised automatically from every new analysis, plan and test." />
      {all.length === 0 ? (
        <EmptyState icon={BellOff} title="No alerts" body="Everyone is on track and active." />
      ) : (
        (["high", "medium", "low"] as const).map((sev) => {
          const items = all.filter((a) => a.severity === sev);
          if (!items.length) return null;
          return (
            <View key={sev} style={{ gap: 10 }}>
              <Row gap={8}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot[sev] }} />
                <T variant="callout" weight="semibold" tone={SEV[sev].tone}>
                  {SEV[sev].label}
                </T>
                <T variant="caption" tone="muted">
                  · {items.length}
                </T>
              </Row>
              <Card padded={false} style={{ overflow: "hidden" }}>
                {items.map((a, i) => (
                  <View key={`${a.r.studentId}-${a.kind}`}>
                    {i ? <Divider /> : null}
                    <PressRow onPress={() => router.push(`/student/${a.r.studentId}`)} style={{ paddingHorizontal: 16, paddingVertical: 13, alignItems: "flex-start" }}>
                      <Avatar name={a.r.name} size={36} />
                      <View style={{ flex: 1 }}>
                        <T variant="callout" weight="semibold">
                          {a.r.name}{" "}
                          <T variant="callout" tone="muted">
                            · {a.title}
                          </T>
                        </T>
                        <T variant="caption" tone="muted" style={{ lineHeight: 18 }}>
                          {a.detail}
                        </T>
                      </View>
                      <ChevronRight size={18} color={c.faintText} style={{ marginTop: 8 }} />
                    </PressRow>
                  </View>
                ))}
              </Card>
            </View>
          );
        })
      )}
    </Screen>
  );
}
