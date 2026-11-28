import { View } from "react-native";
import { router } from "expo-router";
import { CalendarCheck2, Flame, RefreshCcw, Target } from "lucide-react-native";
import { useTheme } from "@/theme";
import { usePlan, useRebuildPlan, useStudentHome } from "@/lib/queries";
import { addDays, formatDate } from "@/lib/format";
import { Button, EmptyState, ErrorState, PageTitle, ProgressBar, Row, Screen, ScreenSkeleton, Section } from "@/ui/core";
import { Aurora, useToast } from "@/ui/surfaces";
import { T } from "@/ui/Text";
import { MentorNote, PlanWeek, Recommendations, TargetList } from "@/features/plan/blocks";

export default function Plan() {
  const { c } = useTheme();
  const toast = useToast();
  const q = usePlan();
  const home = useStudentHome();
  const rebuild = useRebuildPlan();
  if (q.isLoading) return <ScreenSkeleton />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const { plan, report, streak, todayIndex } = q.data;
  const subjects = home.data?.student.subjects ?? [];

  if (!plan) {
    return (
      <Screen>
        <PageTitle title="This week" />
        <EmptyState icon={CalendarCheck2} title="Your plan is built from your diagnostic" body="Take the diagnostic and we'll set this week's targets and tasks for you." action={<Button title="Go to tests" onPress={() => router.push("/tests")} />} />
      </Screen>
    );
  }
  const done = plan.tasks.filter((t) => t.doneAt).length;
  const minsDone = plan.tasks.filter((t) => t.doneAt).reduce((s, t) => s + t.minutes, 0);
  const minsAll = plan.tasks.reduce((s, t) => s + t.minutes, 0);

  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <PageTitle
        eyebrow={`${formatDate(plan.weekStart, true)} – ${formatDate(addDays(plan.weekStart, 6), true)}`}
        title="This week"
        right={
          streak > 0 ? (
            <Row gap={4} style={{ backgroundColor: c.averageSoft, borderRadius: 999, paddingHorizontal: 10, height: 28 }}>
              <Flame size={14} color={c.averageInk} />
              <T variant="caption" tone="average" weight="semibold">
                {streak}-week streak
              </T>
            </Row>
          ) : undefined
        }
      />

      <Aurora style={{ padding: 20 }}>
        <Row gap={6}>
          <Target size={13} color={c.inkMuted} />
          <T variant="micro" tone="inkMuted">
            This week’s focus
          </T>
        </Row>
        <T variant="display" tone="onInk" style={{ fontSize: 24, lineHeight: 28, marginTop: 8 }}>
          {plan.focus}
        </T>
        <View style={{ marginTop: 16, gap: 6 }}>
          <Row style={{ justifyContent: "space-between" }}>
            <T variant="caption" tone="inkMuted">
              {done} of {plan.tasks.length} tasks
            </T>
            <T variant="caption" tone="inkMuted" tabular>
              {Math.round((minsDone / 60) * 10) / 10} / {Math.round((minsAll / 60) * 10) / 10} h
            </T>
          </Row>
          <ProgressBar value={done} max={Math.max(1, plan.tasks.length)} onInk height={7} />
        </View>
      </Aurora>

      {plan.mentorNote ? <MentorNote note={plan.mentorNote} mentorName={home.data?.student.mentor?.name.split(" ")[0]} at={plan.mentorReviewedAt} /> : null}

      <Section title="Weekly targets" subtitle="Progress updates after every test">
        <TargetList targets={plan.targets} report={report} />
      </Section>

      <Section title="Tasks" subtitle="Tap the circle when you finish a task">
        <PlanWeek plan={plan} today={todayIndex} subjects={subjects} />
      </Section>

      <Section title="How to improve" subtitle="Study habits · Resources · Strategy">
        <Recommendations recs={plan.recommendations} />
      </Section>

      <Button
        title="Rebuild from latest analysis"
        icon={RefreshCcw}
        variant="secondary"
        style={{ alignSelf: "center" }}
        loading={rebuild.isPending}
        onPress={() => rebuild.mutate(undefined, { onSuccess: () => toast("Plan rebuilt from your latest analysis"), onError: (e) => toast(e.message, "error") })}
      />
    </Screen>
  );
}
