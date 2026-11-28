import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Bell, ChevronRight, ClipboardList, Flame, Sparkles } from "lucide-react-native";
import { shadow, useTheme } from "@/theme";
import { useStartSelfTest, useStudentHome } from "@/lib/queries";
import { firstName, greeting } from "@/lib/format";
import { Avatar, Badge, Button, Card, ErrorState, IconButton, ProgressBar, Row, Screen, ScreenSkeleton, Section } from "@/ui/core";
import { Aurora, useToast } from "@/ui/surfaces";
import { T } from "@/ui/Text";
import { MarksAtRisk, SubjectStrip, VerdictHero } from "@/features/insights/blocks";
import { TaskItem } from "@/features/plan/blocks";

export default function StudentHome() {
  const { c } = useTheme();
  const toast = useToast();
  const q = useStudentHome();
  const start = useStartSelfTest();
  if (q.isLoading) return <ScreenSkeleton />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const d = q.data;
  const r = d.report;
  const today = d.plan?.tasks.filter((t) => t.day === d.todayIndex) ?? [];
  const todayDone = today.filter((t) => t.doneAt).length;
  const weekDone = d.plan?.tasks.filter((t) => t.doneAt).length ?? 0;
  const subjects = new Map(d.student.subjects.map((s) => [s.id, s]));

  const startDiagnostic = () =>
    start.mutate({ kind: "diagnostic" }, { onSuccess: (x) => router.push(`/test/${x.testId}`), onError: (e) => toast(e.message, "error") });

  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <Row style={{ justifyContent: "space-between" }}>
        <View>
          <T variant="callout" tone="muted">
            {greeting()},
          </T>
          <T variant="display">{firstName(d.user.name)}</T>
        </View>
        <Row gap={10}>
          <IconButton icon={Bell} label={d.unread ? `Notifications, ${d.unread} unread` : "Notifications"} tone="card" badge={d.unread > 0} onPress={() => router.push("/notifications")} />
          <Pressable accessibilityLabel="Profile" onPress={() => router.push("/profile")}>
            <Avatar name={d.user.name} size={40} />
          </Pressable>
        </Row>
      </Row>

      {r && d.hasDiagnostic ? (
        <VerdictHero report={r} />
      ) : (
        <Aurora style={{ padding: 22 }}>
          <Badge tone="ink" size="sm" icon={Sparkles} label="Start here" />
          <T variant="display" tone="onInk" style={{ marginTop: 14 }}>
            Take your diagnostic test
          </T>
          <T variant="callout" tone="inkMuted" style={{ marginTop: 8, lineHeight: 21 }}>
            25 questions built from the board pattern, about 35 minutes. Then you’ll see where you stand, why, and your plan for this week.
          </T>
          <Button title="Start diagnostic" variant="light" size="lg" style={{ marginTop: 18 }} loading={start.isPending} onPress={startDiagnostic} />
        </Aurora>
      )}

      {d.plan ? (
        <Section
          title="Today"
          subtitle={today.length ? `${todayDone} of ${today.length} done · ${weekDone}/${d.plan.tasks.length} this week` : "Nothing scheduled today. Get ahead or rest up."}
          action={
            <Pressable onPress={() => router.push("/plan")} hitSlop={8}>
              <Row gap={2}>
                <T variant="callout" tone="primary" weight="medium">
                  Week
                </T>
                <ChevronRight size={16} color={c.primary} />
              </Row>
            </Pressable>
          }
        >
          {today.length ? (
            <View style={{ gap: 10 }}>
              <ProgressBar value={todayDone} max={today.length} tone="strong" />
              {today.slice(0, 4).map((t) => (
                <TaskItem key={t.id} task={t} subject={t.subjectId ? subjects.get(t.subjectId) : null} showReason={false} />
              ))}
            </View>
          ) : null}
          {d.weeklyStreak > 0 ? (
            <Row gap={6} style={{ marginTop: 10 }}>
              <Flame size={14} color={c.averageInk} />
              <T variant="caption" tone="average" weight="medium">
                {d.weeklyStreak}-week streak of finishing your plan
              </T>
            </Row>
          ) : null}
        </Section>
      ) : null}

      {r ? (
        <Section
          title="Your subjects"
          action={
            <Pressable onPress={() => router.push("/insights")} hitSlop={8}>
              <Row gap={2}>
                <T variant="callout" tone="primary" weight="medium">
                  Why
                </T>
                <ChevronRight size={16} color={c.primary} />
              </Row>
            </Pressable>
          }
        >
          <SubjectStrip subjects={r.subjects} />
        </Section>
      ) : null}

      {r && r.marksAtRisk.length ? (
        <Card>
          <T variant="headline">Where you’ll lose marks</T>
          <T variant="caption" tone="muted" style={{ marginTop: 2, marginBottom: 14 }}>
            Board marks at risk at your current mastery
          </T>
          <MarksAtRisk items={r.marksAtRisk} limit={3} />
          <Button title="Board intelligence" variant="secondary" block style={{ marginTop: 16 }} onPress={() => router.push({ pathname: "/insights", params: { tab: "board" } })} />
        </Card>
      ) : null}

      {d.nextTest ? (
        <Card onPress={() => router.push(`/test/${d.nextTest!.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: c.primary, alignItems: "center", justifyContent: "center", boxShadow: `0px 8px 20px -8px ${c.primary}` }}>
            <ClipboardList size={20} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <T variant="caption" tone="primary" weight="semibold">
              {d.nextTest.status === "in_progress" ? "Resume" : "Up next"}
            </T>
            <T variant="headline" numberOfLines={1}>
              {d.nextTest.title}
            </T>
            <T variant="caption" tone="muted">
              {d.nextTest.questionCount} questions · {d.nextTest.durationMin} min
            </T>
          </View>
          <ChevronRight size={20} color={c.faintText} />
        </Card>
      ) : null}
      <View style={{ height: 4, ...shadow(c, "xs") }} />
    </Screen>
  );
}
