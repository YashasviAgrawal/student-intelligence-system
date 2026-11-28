import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Pressable, ScrollView, View, type ScrollViewInstance } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronLeft, ChevronRight, CircleCheck, Flag, LayoutGrid, Send, Timer, X } from "lucide-react-native";
import type { TakeAnswerDTO, TakeDTO } from "@contracts";
import { font, useTheme } from "@/theme";
import { haptic } from "@/lib/haptics";
import { saveAnswer, useSubmitAttempt } from "@/lib/queries";
import { Button, Row } from "@/ui/core";
import { Sheet, SubjectIcon, useToast } from "@/ui/surfaces";
import { T } from "@/ui/Text";

const LETTERS = ["A", "B", "C", "D"];
const CONF = [
  { v: "sure", label: "Sure", hint: "I know this" },
  { v: "unsure", label: "Not sure", hint: "Half-remembered" },
  { v: "guess", label: "Guessing", hint: "No idea" },
] as const;

const EMPTY: TakeAnswerDTO = { selectedOptionId: null, confidence: null, flagged: false, timeSpentSec: 0, changes: 0, answeredAtSec: null };

export function TestPlayer({ data }: { data: TakeDTO }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const submit = useSubmitAttempt();
  const questions = data.questions;
  const [offset] = useState(() => new Date(data.serverNow).getTime() - Date.now());
  const startedAt = new Date(data.startedAt).getTime();
  const deadline = new Date(data.deadlineAt).getTime();

  const [answers, setAnswers] = useState<Record<string, TakeAnswerDTO>>(data.answers);
  const [index, setIndex] = useState(() => {
    const i = questions.findIndex((q) => !data.answers[q.id]?.selectedOptionId);
    return i === -1 ? 0 : i;
  });
  const [remaining, setRemaining] = useState(() => Math.max(0, Math.round((deadline - (Date.now() + offset)) / 1000)));
  const [palette, setPalette] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(0);
  const enteredAt = useRef(0); // set on mount by the [index] effect
  const answersRef = useRef(answers);
  const scroller = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const q = questions[index];
  const a = answers[q.id] ?? EMPTY;

  const persist = useCallback(
    (qid: string, ans: TakeAnswerDTO) => {
      setSaving((n) => n + 1);
      saveAnswer(data.attemptId, { questionId: qid, ...ans })
        .catch(() => toast("Couldn't save. Check your connection.", "error"))
        .finally(() => setSaving((n) => n - 1));
    },
    [data.attemptId, toast],
  );

  /** Fold time on the current question into its answer, then persist. */
  const commitTime = useCallback(
    (qid: string) => {
      const now = Date.now();
      const spent = (now - enteredAt.current) / 1000;
      enteredAt.current = now;
      const prev = answersRef.current[qid] ?? EMPTY;
      const next = { ...prev, timeSpentSec: Math.round((prev.timeSpentSec + spent) * 10) / 10 };
      answersRef.current = { ...answersRef.current, [qid]: next };
      setAnswers(answersRef.current);
      persist(qid, next);
    },
    [persist],
  );

  useEffect(() => {
    enteredAt.current = Date.now();
  }, [index]);

  const doSubmit = useCallback(() => {
    commitTime(questions[index].id);
    submit.mutate(data.attemptId, {
      onSuccess: () => {
        haptic.success();
        router.replace(`/test/${data.testId}/result`);
      },
      onError: (e) => toast(e.message, "error"),
    });
  }, [commitTime, data.attemptId, data.testId, index, questions, submit, toast]);

  // Countdown; auto-submit at zero.
  const submitted = useRef(false);
  useEffect(() => {
    const t = setInterval(() => {
      const left = Math.max(0, Math.round((deadline - (Date.now() + offset)) / 1000));
      setRemaining(left);
      if (left === 0 && !submitted.current) {
        submitted.current = true;
        toast("Time's up. Submitting your answers…", "error");
        doSubmit();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [deadline, offset, doSubmit, toast]);

  // Save time when the app goes to the background.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active") commitTime(questions[index].id);
      else enteredAt.current = Date.now();
    });
    return () => sub.remove();
  }, [commitTime, index, questions]);

  function update(patch: Partial<TakeAnswerDTO>) {
    const next: TakeAnswerDTO = { ...a, ...patch };
    if (patch.selectedOptionId !== undefined) {
      if (a.selectedOptionId && patch.selectedOptionId !== a.selectedOptionId) next.changes = a.changes + 1;
      next.answeredAtSec = Math.round((Date.now() + offset - startedAt) / 1000);
    }
    haptic.tap();
    answersRef.current = { ...answersRef.current, [q.id]: next };
    setAnswers(answersRef.current);
    persist(q.id, next);
  }

  function go(to: number) {
    if (to < 0 || to >= questions.length) return;
    commitTime(q.id);
    setIndex(to);
    setPalette(false);
    scroller.current?.scrollTo({ y: 0, animated: false });
  }

  const answered = questions.filter((x) => answers[x.id]?.selectedOptionId).length;
  const flagged = questions.filter((x) => answers[x.id]?.flagged).length;
  const low = remaining < 120;
  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const isLast = index === questions.length - 1;

  const leave = () => {
    commitTime(q.id);
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.canvas }}>
      {/* Top bar */}
      <View style={{ paddingTop: insets.top, borderBottomWidth: 1, borderBottomColor: c.border, backgroundColor: c.canvas }}>
        <Row style={{ height: 52, paddingHorizontal: 12 }}>
          <Pressable accessibilityLabel="Leave test (progress is saved)" onPress={leave} style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" }}>
            <X size={22} color={c.mutedText} />
          </Pressable>
          <T variant="caption" tone="muted" weight="medium" numberOfLines={1} style={{ flex: 1, textAlign: "center" }}>
            {data.title}
          </T>
          <View accessibilityLabel={`Time remaining ${mm} minutes ${ss} seconds`} style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 32, paddingHorizontal: 12, borderRadius: 16, backgroundColor: low ? c.weakSoft : c.muted }}>
            <Timer size={14} color={low ? c.weakInk : c.text} />
            <T style={{ fontFamily: font.semibold, fontSize: 13.5, color: low ? c.weakInk : c.text, fontVariant: ["tabular-nums"] }}>
              {mm}:{ss}
            </T>
          </View>
        </Row>
        <View style={{ flexDirection: "row", gap: 3, paddingHorizontal: 16, paddingBottom: 10 }}>
          {questions.map((x, i) => (
            <View key={x.id} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i === index ? c.text : answers[x.id]?.selectedOptionId ? c.primary : answers[x.id]?.flagged ? c.average : c.border }} />
          ))}
        </View>
      </View>

      <ScrollView ref={scroller} contentContainerStyle={{ padding: 20, paddingBottom: 180 }}>
        <Row gap={10} style={{ marginBottom: 16 }}>
          <SubjectIcon code={q.subjectCode} slot={q.colorSlot} size={32} />
          <View style={{ flex: 1 }}>
            <T variant="caption" tone="muted" weight="medium" numberOfLines={1}>
              {q.subjectShort} · {q.chapterName}
            </T>
            <T variant="caption" tone="faint" style={{ fontSize: 11.5 }}>
              Question {index + 1} of {questions.length}
              {q.pyqYears.length ? ` · Asked in boards ${q.pyqYears[0]}` : ""}
            </T>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: a.flagged }}
            onPress={() => update({ flagged: !a.flagged })}
            style={{ flexDirection: "row", alignItems: "center", gap: 5, height: 32, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderColor: a.flagged ? c.average : c.border, backgroundColor: a.flagged ? c.averageSoft : "transparent" }}
          >
            <Flag size={14} color={a.flagged ? c.averageInk : c.mutedText} />
            <T variant="caption" weight="medium" tone={a.flagged ? "average" : "muted"}>
              {a.flagged ? "Flagged" : "Flag"}
            </T>
          </Pressable>
        </Row>

        <T style={{ fontSize: 18, lineHeight: 27, fontFamily: font.medium, color: c.text, letterSpacing: -0.2 }}>{q.stem}</T>

        <View style={{ marginTop: 22, gap: 10 }} accessibilityRole="radiogroup">
          {q.options.map((o, i) => {
            const on = a.selectedOptionId === o.id;
            return (
              <Pressable
                key={o.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => update({ selectedOptionId: o.id })}
                style={({ pressed }) => [
                  { flexDirection: "row", alignItems: "flex-start", gap: 14, padding: 16, borderRadius: 18, borderWidth: on ? 1.5 : 1, borderColor: on ? c.primary : c.border, backgroundColor: on ? c.primarySoft : c.card },
                  pressed && { transform: [{ scale: 0.99 }] },
                ]}
              >
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: on ? c.primary : c.muted, alignItems: "center", justifyContent: "center" }}>
                  <T style={{ fontSize: 13, fontFamily: font.semibold, color: on ? "#fff" : c.mutedText }}>{LETTERS[i]}</T>
                </View>
                <T style={{ flex: 1, fontSize: 15.5, lineHeight: 23, paddingTop: 2, fontFamily: on ? font.medium : font.regular, color: c.text }}>{o.text}</T>
              </Pressable>
            );
          })}
        </View>

        {a.selectedOptionId ? (
          <View style={{ marginTop: 20, backgroundColor: c.card, borderRadius: 20, borderWidth: 1, borderColor: c.border, padding: 14 }}>
            <T variant="callout" weight="medium" style={{ marginBottom: 10 }}>
              How sure are you?
            </T>
            <Row gap={8}>
              {CONF.map((cf) => {
                const sel = a.confidence === cf.v;
                return (
                  <Pressable
                    key={cf.v}
                    accessibilityRole="button"
                    accessibilityState={{ selected: sel }}
                    onPress={() => update({ confidence: cf.v })}
                    style={{ flex: 1, alignItems: "center", paddingVertical: 10, borderRadius: 14, borderWidth: 1, borderColor: sel ? c.text : c.border, backgroundColor: sel ? c.text : c.canvas }}
                  >
                    <T style={{ fontSize: 14, fontFamily: font.semibold, color: sel ? c.canvas : c.text }}>{cf.label}</T>
                    <T style={{ fontSize: 11, fontFamily: font.regular, color: sel ? c.canvas : c.mutedText, opacity: sel ? 0.75 : 1 }}>{cf.hint}</T>
                  </Pressable>
                );
              })}
            </Row>
          </View>
        ) : null}
      </ScrollView>

      {/* Bottom bar */}
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: c.card, borderTopWidth: 1, borderTopColor: c.border, paddingHorizontal: 16, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 12) }}>
        <Row style={{ justifyContent: "space-between", marginBottom: 10 }}>
          <T variant="caption" tone="muted" style={{ fontSize: 11.5 }}>
            {answered}/{questions.length} answered{flagged ? ` · ${flagged} flagged` : ""}
          </T>
          <T variant="caption" tone="muted" style={{ fontSize: 11.5 }}>
            {saving ? "Saving…" : "All changes saved"}
          </T>
        </Row>
        <Row gap={8}>
          <Pressable accessibilityLabel="Previous question" disabled={index === 0} onPress={() => go(index - 1)} style={{ width: 52, height: 52, borderRadius: 16, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center", opacity: index === 0 ? 0.35 : 1 }}>
            <ChevronLeft size={22} color={c.text} />
          </Pressable>
          <Pressable accessibilityLabel="All questions" onPress={() => setPalette(true)} style={{ width: 52, height: 52, borderRadius: 16, borderWidth: 1, borderColor: c.border, alignItems: "center", justifyContent: "center" }}>
            <LayoutGrid size={20} color={c.text} />
          </Pressable>
          <View style={{ flex: 1 }}>
            {isLast ? (
              <Button title="Finish" iconRight={Send} size="xl" block onPress={() => setConfirm(true)} />
            ) : (
              <Button title={a.selectedOptionId ? "Next" : "Skip for now"} iconRight={ChevronRight} size="xl" block onPress={() => go(index + 1)} />
            )}
          </View>
        </Row>
      </View>

      <Sheet open={palette} onClose={() => setPalette(false)} title="All questions" subtitle={`${answered} answered · ${flagged} flagged · ${questions.length - answered} left`}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {questions.map((x, i) => {
            const ans = answers[x.id];
            return (
              <Pressable
                key={x.id}
                accessibilityLabel={`Question ${i + 1}${ans?.selectedOptionId ? ", answered" : ""}${ans?.flagged ? ", flagged" : ""}`}
                onPress={() => go(i)}
                style={{ width: "14.5%", aspectRatio: 1, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: ans?.selectedOptionId ? c.primary : c.muted, borderWidth: i === index ? 2 : 0, borderColor: c.text }}
              >
                <T style={{ fontSize: 14, fontFamily: font.semibold, color: ans?.selectedOptionId ? "#fff" : c.mutedText }}>{i + 1}</T>
                {ans?.flagged ? <View style={{ position: "absolute", top: -2, right: -2, width: 10, height: 10, borderRadius: 5, backgroundColor: c.average, borderWidth: 2, borderColor: c.card }} /> : null}
              </Pressable>
            );
          })}
        </View>
        <Button
          title="Finish test"
          block
          size="lg"
          onPress={() => {
            setPalette(false);
            setConfirm(true);
          }}
        />
      </Sheet>

      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Submit your test?" subtitle="You can't change answers after submitting.">
        <Row gap={8}>
          {[
            [answered, "answered", c.primarySoft, c.onPrimarySoft],
            [questions.length - answered, "unanswered", c.muted, c.text],
            [flagged, "flagged", c.averageSoft, c.averageInk],
          ].map(([n, l, bg, fg]) => (
            <View key={l as string} style={{ flex: 1, alignItems: "center", backgroundColor: bg as string, borderRadius: 16, paddingVertical: 12 }}>
              <T style={{ fontSize: 22, fontFamily: font.semibold, color: fg as string, fontVariant: ["tabular-nums"] }}>{n as number}</T>
              <T variant="caption" tone="muted" style={{ fontSize: 11 }}>
                {l as string}
              </T>
            </View>
          ))}
        </Row>
        {questions.length - answered > 0 ? (
          <T variant="caption" tone="muted" style={{ textAlign: "center" }}>
            Unanswered questions count as not attempted.
          </T>
        ) : null}
        <Button title="Submit and see my results" icon={CircleCheck} size="xl" block loading={submit.isPending} onPress={doSubmit} />
        <Button title="Keep working" variant="ghost" block onPress={() => setConfirm(false)} />
      </Sheet>
    </View>
  );
}
