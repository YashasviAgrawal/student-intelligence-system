import { View } from "react-native";
import { router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import type { RosterRowDTO } from "@contracts";
import { useTheme } from "@/theme";
import { Sparkline } from "@/charts";
import { Avatar, Card, Row } from "@/ui/core";
import { T } from "@/ui/Text";
import { VerdictPill } from "@/features/insights/blocks";

export function RosterCard({ r, showAlert = true }: { r: RosterRowDTO; showAlert?: boolean }) {
  const { c } = useTheme();
  const top = r.alerts[0];
  return (
    <Card onPress={() => router.push(`/student/${r.studentId}`)}>
      <Row>
        <Avatar name={r.name} size={44} />
        <View style={{ flex: 1, gap: 4 }}>
          <T variant="headline" numberOfLines={1}>
            {r.name}
          </T>
          <Row gap={8}>
            {r.status ? (
              <VerdictPill status={r.status} size="sm" />
            ) : (
              <T variant="caption" tone="muted">
                {r.onboarded ? "Awaiting diagnostic" : "Invited"}
              </T>
            )}
            {r.focus.length ? (
              <T variant="caption" tone="muted" numberOfLines={1} style={{ flex: 1 }}>
                Focus: {r.focus.slice(0, 2).join(", ")}
              </T>
            ) : null}
          </Row>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <T variant="headline" tabular style={{ fontSize: 18 }}>
            {r.predicted != null ? `${Math.round(r.predicted)}%` : "–"}
          </T>
          <T variant="caption" tone="muted" style={{ fontSize: 11 }}>
            of {r.target ?? "–"}%
          </T>
        </View>
        <ChevronRight size={18} color={c.faintText} />
      </Row>
      {(showAlert && top) || r.history.length > 1 ? (
        <Row style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.border }}>
          {showAlert && top ? (
            <T variant="caption" numberOfLines={2} tone={top.severity === "high" ? "weak" : top.severity === "medium" ? "average" : "muted"} style={{ flex: 1 }}>
              <T variant="caption" weight="semibold" tone={top.severity === "high" ? "weak" : top.severity === "medium" ? "average" : "muted"}>
                {top.title}.{" "}
              </T>
              {top.detail}
            </T>
          ) : (
            <T variant="caption" tone="muted" style={{ flex: 1 }}>
              {r.weekTotal ? `${r.weekDone}/${r.weekTotal} tasks this week` : "No plan yet"}
            </T>
          )}
          {r.history.length > 1 ? <Sparkline values={r.history} width={64} height={22} /> : null}
        </Row>
      ) : null}
    </Card>
  );
}
