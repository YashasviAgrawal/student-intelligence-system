import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { CalendarClock, Check, ChevronRight, ClipboardCheck } from "lucide-react-native";
import { useTheme } from "@/theme";
import { useCompleteFollowUp, useMentorToday } from "@/lib/queries";
import { firstName, formatDate, timeAgo } from "@/lib/format";
import { Avatar, Card, Divider, ErrorState, PressRow, Row, Screen, ScreenSkeleton, Section } from "@/ui/core";
import { Aurora, GlassTile, useToast } from "@/ui/surfaces";
import { T } from "@/ui/Text";
import { RosterCard } from "@/features/mentor/RosterCard";

export default function MentorToday() {
  const { c } = useTheme();
  const toast = useToast();
  const q = useMentorToday();
  const done = useCompleteFollowUp();
  if (q.isLoading) return <ScreenSkeleton />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const { user, roster, followUps, activity } = q.data;
  const counts = {
    on: roster.filter((r) => r.status === "on_track").length,
    risk: roster.filter((r) => r.status === "at_risk").length,
    off: roster.filter((r) => r.status === "off_track").length,
  };
  const total = Math.max(1, roster.length);
  const attention = roster.filter((r) => r.alerts.some((a) => a.severity !== "low")).slice(0, 4);

  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <Row style={{ justifyContent: "space-between" }}>
        <View>
          <T variant="callout" tone="muted">
            {formatDate(new Date())}
          </T>
          <T variant="display">Hi, {firstName(user.name)}</T>
        </View>
        <Pressable accessibilityLabel="Profile" onPress={() => router.push("/me")}>
          <Avatar name={user.name} size={40} />
        </Pressable>
      </Row>

      <Aurora style={{ padding: 20 }}>
        <T variant="micro" tone="inkMuted">
          Your students
        </T>
        <Row gap={10} style={{ alignItems: "flex-end", marginTop: 4 }}>
          <T variant="statLg" tone="onInk">
            {roster.length}
          </T>
          <T variant="callout" tone="inkMuted" style={{ marginBottom: 8 }}>
            {attention.length ? `${attention.length} need you today` : "all steady today"}
          </T>
        </Row>
        <View style={{ flexDirection: "row", height: 10, borderRadius: 5, overflow: "hidden", gap: 2, marginTop: 14, backgroundColor: "rgba(255,255,255,0.1)" }}>
          {counts.on ? <View style={{ width: `${(counts.on / total) * 100}%`, backgroundColor: c.strong }} /> : null}
          {counts.risk ? <View style={{ width: `${(counts.risk / total) * 100}%`, backgroundColor: c.average }} /> : null}
          {counts.off ? <View style={{ width: `${(counts.off / total) * 100}%`, backgroundColor: c.weak }} /> : null}
        </View>
        <Row gap={8} style={{ marginTop: 12 }}>
          {(
            [
              ["On track", counts.on, c.strong, "on_track"],
              ["At risk", counts.risk, c.average, "at_risk"],
              ["Off track", counts.off, c.weak, "off_track"],
            ] as const
          ).map(([l, n, col, status]) => (
            <Pressable key={l} style={{ flex: 1 }} onPress={() => router.push({ pathname: "/students", params: { status } })}>
              <GlassTile>
                <Row gap={6}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: col }} />
                  <T variant="caption" tone="inkMuted" style={{ fontSize: 11 }}>
                    {l}
                  </T>
                </Row>
                <T variant="title" tone="onInk" tabular style={{ marginTop: 2 }}>
                  {n}
                </T>
              </GlassTile>
            </Pressable>
          ))}
        </Row>
      </Aurora>

      {followUps.length ? (
        <Section title="Follow-ups due" subtitle="From your notes">
          <View style={{ gap: 10 }}>
            {followUps.map((f) => (
              <Card key={f.noteId} style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
                <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.averageSoft, alignItems: "center", justifyContent: "center" }}>
                  <CalendarClock size={17} color={c.averageInk} />
                </View>
                <Pressable style={{ flex: 1 }} onPress={() => router.push(`/student/${f.studentId}`)}>
                  <T variant="callout" weight="semibold">
                    {f.studentName}
                  </T>
                  <T variant="caption" tone="muted" numberOfLines={2} style={{ lineHeight: 18 }}>
                    {f.body}
                  </T>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Mark follow-up done"
                  hitSlop={8}
                  onPress={() => done.mutate(f.noteId, { onSuccess: () => toast("Follow-up done") })}
                  style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: c.borderStrong, alignItems: "center", justifyContent: "center" }}
                >
                  <Check size={15} color={c.faintText} strokeWidth={3} />
                </Pressable>
              </Card>
            ))}
          </View>
        </Section>
      ) : null}

      <Section
        title="Needs attention"
        subtitle="Sorted by urgency"
        action={
          <Pressable onPress={() => router.push("/alerts")} hitSlop={8}>
            <Row gap={2}>
              <T variant="callout" tone="primary" weight="medium">
                All alerts
              </T>
              <ChevronRight size={16} color={c.primary} />
            </Row>
          </Pressable>
        }
      >
        <View style={{ gap: 10 }}>
          {attention.length ? (
            attention.map((r) => <RosterCard key={r.studentId} r={r} />)
          ) : (
            <View style={{ borderWidth: 1, borderStyle: "dashed", borderColor: c.border, borderRadius: 20, padding: 22 }}>
              <T variant="callout" tone="muted" style={{ textAlign: "center" }}>
                Nobody needs urgent attention. Nice work.
              </T>
            </View>
          )}
        </View>
      </Section>

      {activity.length ? (
        <Section title="Recent tests" subtitle="Last 7 days">
          <Card padded={false} style={{ overflow: "hidden" }}>
            {activity.map((a, i) => (
              <View key={a.testId}>
                {i ? <Divider /> : null}
                <PressRow onPress={() => router.push(`/student/${a.studentId}`)} style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
                  <ClipboardCheck size={17} color={c.mutedText} />
                  <View style={{ flex: 1 }}>
                    <T variant="callout" weight="medium" numberOfLines={1}>
                      {a.name}
                    </T>
                    <T variant="caption" tone="muted" numberOfLines={1}>
                      {a.title} · {timeAgo(a.at)}
                    </T>
                  </View>
                  <T variant="callout" weight="semibold" tabular tone={a.percent >= 80 ? "strong" : a.percent >= 60 ? "average" : "weak"}>
                    {a.percent}%
                  </T>
                </PressRow>
              </View>
            ))}
          </Card>
        </Section>
      ) : null}
    </Screen>
  );
}
