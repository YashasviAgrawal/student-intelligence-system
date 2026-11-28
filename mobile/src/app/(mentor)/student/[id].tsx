import { useState } from "react";
import { Linking, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { NotebookPen, Phone, Plus, RefreshCcw } from "lucide-react-native";
import type { NoteKind } from "@contracts";
import { useTheme } from "@/theme";
import { useMentorProgress, useMentorStudent, useRebuildPlan } from "@/lib/queries";
import { addDays, firstName, formatDate, timeAgo } from "@/lib/format";
import { Avatar, Badge, Button, Card, EmptyState, ErrorState, IconButton, ProgressBar, Row, Screen, ScreenSkeleton, Section, Segmented, StackHeader } from "@/ui/core";
import { useToast } from "@/ui/surfaces";
import { T } from "@/ui/Text";
import { SubjectInsightCard, VerdictHero } from "@/features/insights/blocks";
import { ExamList } from "@/features/insights/exams";
import { ProgressSections } from "@/features/insights/progress";
import { PlanWeek, TargetList } from "@/features/plan/blocks";
import { AddTaskSheet, ReviewSheet, StudentActions } from "@/features/mentor/Actions";

type Tab = "overview" | "plan" | "progress" | "notes";
const NOTE_LABEL: Record<NoteKind, string> = { session: "1:1 session", observation: "Observation", parent_call: "Parent call", nudge: "Message sent" };

export default function MentorStudent() {
  const { c } = useTheme();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [tab, setTab] = useState<Tab>("overview");
  const [sheet, setSheet] = useState<null | "task" | "review">(null);
  const q = useMentorStudent(id);
  const progress = useMentorProgress(id);
  const rebuild = useRebuildPlan(id);
  if (q.isLoading) return <ScreenSkeleton />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const { student: s, report: r, plan, notes, exams, subjects, todayIndex } = q.data;
  const guardian = s.guardianPhone?.replace(/[^\d+]/g, "");
  const done = plan?.tasks.filter((t) => t.doneAt).length ?? 0;

  return (
    <Screen
      tabBar={false}
      header={<StackHeader title={s.user.name} right={guardian ? <IconButton icon={Phone} label="Call guardian" onPress={() => Linking.openURL(`tel:${guardian}`)} /> : undefined} />}
      onRefresh={() => {
        void q.refetch();
        void progress.refetch();
      }}
      refreshing={q.isRefetching}
    >
      <Row gap={14}>
        <Avatar name={s.user.name} size={58} />
        <View style={{ flex: 1, gap: 3 }}>
          <T variant="title">{s.user.name}</T>
          <T variant="caption" tone="muted" numberOfLines={1}>
            {[s.school, s.section].filter(Boolean).join(" · ")}
          </T>
          {s.aspiration ? <Badge label={s.aspiration} size="sm" style={{ marginTop: 4 }} /> : null}
        </View>
      </Row>

      <StudentActions studentId={id} firstName={firstName(s.user.name)} subjects={subjects} />

      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: "overview", label: "Overview" },
          { value: "plan", label: "Plan" },
          { value: "progress", label: "Progress" },
          { value: "notes", label: "Notes" },
        ]}
      />

      {tab === "overview" ? (
        r ? (
          <>
            <VerdictHero report={r} />
            <Section title="Focus subjects" subtitle="Why they're weak, with evidence">
              <View style={{ gap: 12 }}>
                {r.subjects
                  .filter((x) => x.isFocus)
                  .sort((a, b) => (a.score ?? 0) - (b.score ?? 0))
                  .slice(0, 3)
                  .map((x) => (
                    <SubjectInsightCard key={x.subjectId} s={x} chapters={r.chapters} />
                  ))}
              </View>
            </Section>
            <Section title="Exam history">
              <ExamList exams={exams} limit={3} />
            </Section>
          </>
        ) : (
          <EmptyState title="No analysis yet" body="Assign the diagnostic test (Test button above) to get started." />
        )
      ) : null}

      {tab === "plan" ? (
        plan ? (
          <>
            <Card>
              <T variant="headline">This week’s plan</T>
              <T variant="caption" tone="muted" style={{ marginBottom: 12 }}>
                {formatDate(plan.weekStart, true)} – {formatDate(addDays(plan.weekStart, 6), true)} · {done}/{plan.tasks.length} done
              </T>
              <ProgressBar value={done} max={Math.max(1, plan.tasks.length)} tone="strong" />
              <T variant="callout" weight="medium" style={{ marginTop: 14 }}>
                {plan.focus}
              </T>
              <Row gap={8} style={{ marginTop: 14, flexWrap: "wrap" }}>
                <Button title="Add task" icon={Plus} variant="secondary" size="sm" onPress={() => setSheet("task")} />
                <Button title={plan.mentorNote ? "Edit review" : "Review plan"} icon={NotebookPen} variant="soft" size="sm" onPress={() => setSheet("review")} />
              </Row>
              {plan.mentorNote ? (
                <View style={{ marginTop: 12, backgroundColor: c.primarySoft, borderRadius: 12, padding: 10 }}>
                  <T variant="caption">Your review: {plan.mentorNote}</T>
                </View>
              ) : null}
            </Card>
            <Section title="Weekly targets">
              <TargetList targets={plan.targets} report={r} />
            </Section>
            <Section title="Tasks" subtitle="Remove tasks or add your own">
              <PlanWeek plan={plan} today={todayIndex} subjects={subjects} removable />
            </Section>
            <Button
              title="Rebuild from latest analysis"
              icon={RefreshCcw}
              variant="secondary"
              style={{ alignSelf: "center" }}
              loading={rebuild.isPending}
              onPress={() => rebuild.mutate(undefined, { onSuccess: () => toast("Plan rebuilt"), onError: (e) => toast(e.message, "error") })}
            />
            <AddTaskSheet open={sheet === "task"} onClose={() => setSheet(null)} planId={plan.id} today={todayIndex} />
            <ReviewSheet open={sheet === "review"} onClose={() => setSheet(null)} planId={plan.id} note={plan.mentorNote} />
          </>
        ) : (
          <EmptyState title="No plan yet" body="Plans are built automatically after the student's first diagnostic." />
        )
      ) : null}

      {tab === "progress" ? (progress.data?.report ? <ProgressSections data={progress.data} /> : progress.isLoading ? <ScreenSkeleton hero={false} /> : <EmptyState title="No progress data yet" />) : null}

      {tab === "notes" ? (
        notes.length ? (
          <View style={{ gap: 14, borderLeftWidth: 1, borderLeftColor: c.border, marginLeft: 6, paddingLeft: 18 }}>
            {notes.map((n) => (
              <View key={n.id}>
                <View style={{ position: "absolute", left: -24.5, top: 4, width: 12, height: 12, borderRadius: 6, backgroundColor: c.card, borderWidth: 2, borderColor: c.borderStrong }} />
                <T variant="caption" tone="muted" style={{ fontSize: 11.5 }}>
                  <T variant="caption" weight="semibold" style={{ fontSize: 11.5 }}>
                    {NOTE_LABEL[n.kind]}
                  </T>{" "}
                  · {n.mentorName} · {timeAgo(n.createdAt)}
                </T>
                <T variant="callout" style={{ marginTop: 4, lineHeight: 21 }}>
                  {n.body}
                </T>
                {n.followUpOn ? <Badge label={`Follow-up ${formatDate(n.followUpOn, true)}${n.followUpDone ? " · done" : ""}`} tone={n.followUpDone ? "strong" : "average"} size="sm" style={{ marginTop: 6 }} /> : null}
              </View>
            ))}
          </View>
        ) : (
          <EmptyState icon={NotebookPen} title="No notes yet" body="Use “Note” above after a session or a parent call." />
        )
      ) : null}
    </Screen>
  );
}
