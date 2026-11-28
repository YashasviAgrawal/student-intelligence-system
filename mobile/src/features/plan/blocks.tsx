import { useState } from "react";
import { Animated, Pressable, View } from "react-native";
import { BookMarked, BookOpen, Check, ClipboardCheck, Compass, Dumbbell, Lightbulb, MessageSquareQuote, RotateCcw, Sparkles, Trash2 } from "lucide-react-native";
import type { AnalysisReport, PlanDTO, PlanTarget, PlanTaskDTO, Recommendation, SubjectDTO } from "@contracts";
import { font, subjectColor, toneColors, useTheme } from "@/theme";
import { Ring } from "@/charts";
import { Card, Row, type Tone } from "@/ui/core";
import { T } from "@/ui/Text";
import { haptic } from "@/lib/haptics";
import { addDays, formatDate } from "@/lib/format";
import { useDeleteTask, useToggleTask } from "@/lib/queries";
import { useToast } from "@/ui/surfaces";

const KIND = {
  learn: { icon: BookOpen, label: "Learn" },
  practice: { icon: Dumbbell, label: "Practice" },
  revise: { icon: RotateCcw, label: "Revise" },
  test: { icon: ClipboardCheck, label: "Test" },
  habit: { icon: Sparkles, label: "Habit" },
} as const;

export function TaskItem({ task, subject, showReason = true, removable }: { task: PlanTaskDTO; subject?: SubjectDTO | null; showReason?: boolean; removable?: boolean }) {
  const { c } = useTheme();
  const toast = useToast();
  const toggle = useToggleTask();
  const del = useDeleteTask();
  const [done, setDone] = useState(!!task.doneAt);
  const [scale] = useState(() => new Animated.Value(1));
  const [seen, setSeen] = useState(task.doneAt);
  if (seen !== task.doneAt) {
    setSeen(task.doneAt);
    setDone(!!task.doneAt);
  }
  const K = KIND[task.kind];

  const onToggle = () => {
    const next = !done;
    setDone(next);
    if (next) {
      haptic.success();
      Animated.sequence([Animated.spring(scale, { toValue: 1.25, useNativeDriver: true, speed: 40 }), Animated.spring(scale, { toValue: 1, useNativeDriver: true })]).start();
    } else haptic.tap();
    toggle.mutate(
      { taskId: task.id, done: next },
      {
        onError: () => {
          setDone(!next);
          toast("Couldn't update the task", "error");
        },
      },
    );
  };

  return (
    <View style={{ flexDirection: "row", gap: 12, backgroundColor: done ? c.muted : c.card, borderRadius: 20, borderWidth: 1, borderColor: c.border, padding: 14 }}>
      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={task.title} hitSlop={8} onPress={onToggle}>
        <Animated.View
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            borderWidth: 2,
            borderColor: done ? c.strong : c.borderStrong,
            backgroundColor: done ? c.strong : "transparent",
            alignItems: "center",
            justifyContent: "center",
            marginTop: 1,
            transform: [{ scale }],
          }}
        >
          {done ? <Check size={15} color="#fff" strokeWidth={3} /> : null}
        </Animated.View>
      </Pressable>
      <View style={{ flex: 1 }}>
        <T variant="callout" weight="semibold" tone={done ? "muted" : "default"} style={done ? { textDecorationLine: "line-through" } : undefined}>
          {task.title}
        </T>
        {task.detail && !done ? (
          <T variant="caption" tone="muted" style={{ marginTop: 3, lineHeight: 18 }}>
            {task.detail}
          </T>
        ) : null}
        <Row gap={12} style={{ marginTop: 8, flexWrap: "wrap" }}>
          <Row gap={4}>
            <K.icon size={13} color={c.mutedText} />
            <T variant="caption" tone="muted" style={{ fontSize: 11.5 }}>
              {K.label}
            </T>
          </Row>
          {task.minutes > 0 ? (
            <T variant="caption" tone="muted" style={{ fontSize: 11.5 }}>
              {task.minutes} min
            </T>
          ) : null}
          {subject ? (
            <Row gap={5}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: subjectColor(c, subject.colorSlot) }} />
              <T variant="caption" tone="muted" style={{ fontSize: 11.5 }}>
                {subject.shortName}
              </T>
            </Row>
          ) : null}
          {task.fromMentor ? (
            <View style={{ backgroundColor: c.primarySoft, borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 }}>
              <T style={{ fontSize: 10.5, fontFamily: font.medium, color: c.onPrimarySoft }}>From mentor</T>
            </View>
          ) : null}
        </Row>
        {showReason && task.reason && !done ? (
          <View style={{ marginTop: 8, backgroundColor: c.muted, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7 }}>
            <T variant="caption" tone="muted" style={{ fontSize: 11.5, lineHeight: 16 }}>
              <T variant="caption" weight="semibold" style={{ fontSize: 11.5 }}>
                Why:{" "}
              </T>
              {task.reason}
            </T>
          </View>
        ) : null}
      </View>
      {removable ? (
        <Pressable
          accessibilityLabel={`Remove ${task.title}`}
          hitSlop={8}
          onPress={() => del.mutate(task.id, { onSuccess: () => toast("Task removed") })}
          style={{ width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" }}
        >
          <Trash2 size={16} color={c.faintText} />
        </Pressable>
      ) : null}
    </View>
  );
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function PlanWeek({ plan, today, subjects, removable }: { plan: PlanDTO; today: number; subjects: SubjectDTO[]; removable?: boolean }) {
  const { c } = useTheme();
  const [day, setDay] = useState(today);
  const list = plan.tasks.filter((t) => t.day === day);
  const sub = new Map(subjects.map((s) => [s.id, s]));
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: "row", gap: 6 }} accessibilityRole="tablist">
        {DAYS.map((d, i) => {
          const mine = plan.tasks.filter((t) => t.day === i);
          const done = mine.filter((t) => t.doneAt).length;
          const sel = day === i;
          return (
            <Pressable
              key={d}
              accessibilityRole="tab"
              accessibilityState={{ selected: sel }}
              accessibilityLabel={`${d}${i === today ? ", today" : ""}, ${done} of ${mine.length} done`}
              onPress={() => {
                haptic.tap();
                setDay(i);
              }}
              style={{ flex: 1, alignItems: "center", gap: 4, paddingVertical: 10, borderRadius: 16, backgroundColor: sel ? c.text : c.card, borderWidth: sel ? 0 : 1, borderColor: c.border }}
            >
              <T style={{ fontSize: 10, fontFamily: font.medium, letterSpacing: 0.6, color: sel ? c.canvas : c.mutedText, opacity: sel ? 0.75 : 1 }}>{d.toUpperCase()}</T>
              <T style={{ fontSize: 15, fontFamily: font.semibold, color: sel ? c.canvas : c.text, fontVariant: ["tabular-nums"] }}>{addDays(plan.weekStart, i).getDate()}</T>
              <View style={{ flexDirection: "row", gap: 2, height: 6 }}>
                {mine.length === 0 ? (
                  <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: sel ? "rgba(255,255,255,0.3)" : c.border }} />
                ) : done === mine.length ? (
                  <View style={{ width: 16, height: 5, borderRadius: 3, backgroundColor: c.strong }} />
                ) : (
                  mine.slice(0, 4).map((t, k) => <View key={k} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: t.doneAt ? c.strong : sel ? "rgba(255,255,255,0.4)" : c.borderStrong }} />)
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={{ gap: 10 }}>
        {list.length === 0 ? (
          <View style={{ borderWidth: 1, borderStyle: "dashed", borderColor: c.border, borderRadius: 20, padding: 24 }}>
            <T variant="callout" tone="muted" style={{ textAlign: "center" }}>
              {day === 6 ? "Rest day. Light revision only if you feel like it." : "Nothing planned. Pull a task forward if you have time."}
            </T>
          </View>
        ) : (
          list.map((t) => <TaskItem key={t.id} task={t} subject={t.subjectId ? sub.get(t.subjectId) : null} removable={removable} />)
        )}
      </View>
    </View>
  );
}

export function targetProgress(t: PlanTarget, report: AnalysisReport | null | undefined) {
  if (!report) return { now: t.from, pct: 0 };
  const raw = t.chapterId ? report.chapters.find((c) => c.chapterId === t.chapterId)?.mastery : report.subjects.find((s) => s.subjectId === t.subjectId)?.score;
  const now = Math.round(raw ?? t.from);
  const pct = t.to === t.from ? 1 : Math.max(0, Math.min(1, (now - t.from) / (t.to - t.from)));
  return { now, pct };
}

export function TargetList({ targets, report }: { targets: PlanTarget[]; report: AnalysisReport | null | undefined }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 10 }}>
      {targets.map((t) => {
        const p = targetProgress(t, report);
        const hit = p.pct >= 1;
        return (
          <Card key={t.id} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12 }}>
            <Ring value={p.pct * 100} size={44} stroke={5} color={hit ? c.strong : c.primary}>
              <T variant="caption" weight="semibold" tabular style={{ fontSize: 10.5 }}>
                {Math.round(p.pct * 100)}%
              </T>
            </Ring>
            <View style={{ flex: 1 }}>
              <T variant="callout" weight="medium" numberOfLines={1}>
                {t.label}
              </T>
              <T variant="caption" tone="muted" tabular>
                {t.from}% → <T variant="caption" weight="semibold">{t.to}%</T> · now {p.now}%
              </T>
            </View>
            {hit ? <Badge label="Hit" tone="strong" /> : null}
          </Card>
        );
      })}
    </View>
  );
}

function Badge({ label, tone }: { label: string; tone: Tone }) {
  const { c } = useTheme();
  const t = toneColors(c, tone);
  return (
    <View style={{ backgroundColor: t.bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 }}>
      <T style={{ color: t.fg, fontSize: 11, fontFamily: font.medium }}>{label}</T>
    </View>
  );
}

export function Recommendations({ recs }: { recs: { habits: Recommendation[]; resources: Recommendation[]; strategy: Recommendation[] } }) {
  const { c } = useTheme();
  const blocks = [
    { key: "habits", title: "Study habits", icon: Lightbulb, tone: "average" as Tone },
    { key: "resources", title: "Resources", icon: BookMarked, tone: "info" as Tone },
    { key: "strategy", title: "Strategy", icon: Compass, tone: "primary" as Tone },
  ] as const;
  return (
    <View style={{ gap: 12 }}>
      {blocks.map((b) => {
        const t = toneColors(c, b.tone);
        return (
          <Card key={b.key}>
            <Row gap={10} style={{ marginBottom: 12 }}>
              <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: t.bg, alignItems: "center", justifyContent: "center" }}>
                <b.icon size={17} color={t.fg} />
              </View>
              <T variant="headline" style={{ fontSize: 15 }}>
                {b.title}
              </T>
            </Row>
            <View style={{ gap: 12 }}>
              {recs[b.key].map((r, i) => (
                <View key={i}>
                  <T variant="callout" weight="medium">
                    {r.title}
                  </T>
                  <T variant="caption" tone="muted" style={{ lineHeight: 18, marginTop: 1 }}>
                    {r.detail}
                  </T>
                </View>
              ))}
            </View>
          </Card>
        );
      })}
    </View>
  );
}

export function MentorNote({ note, mentorName, at }: { note: string; mentorName?: string | null; at?: string | null }) {
  const { c } = useTheme();
  return (
    <View style={{ backgroundColor: c.primarySoft, borderRadius: 20, padding: 16, borderWidth: 1, borderColor: `${c.primary}33` }}>
      <Row gap={6}>
        <MessageSquareQuote size={15} color={c.onPrimarySoft} />
        <T variant="caption" weight="semibold" style={{ color: c.onPrimarySoft }}>
          {mentorName ? `${mentorName} reviewed your plan` : "Mentor note"}
          {at ? ` · ${formatDate(at, true)}` : ""}
        </T>
      </Row>
      <T variant="callout" style={{ marginTop: 6, lineHeight: 21 }}>
        {note}
      </T>
    </View>
  );
}
