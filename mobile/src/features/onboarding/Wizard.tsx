import { useMemo, useRef, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, ArrowRight, Check, Clock3, Compass, Sparkles, Target } from "lucide-react-native";
import type { Band, OnboardingInitialDTO, StudyHabitsDTO } from "@contracts";
import { font, toneColors, useTheme } from "@/theme";
import { gradeFor } from "@/lib/format";
import { haptic } from "@/lib/haptics";
import { useCompleteOnboarding } from "@/lib/queries";
import { Button, Card, Chips, Field, Input, Row, Stepper } from "@/ui/core";
import { Aurora, SubjectIcon, useToast } from "@/ui/surfaces";
import { T } from "@/ui/Text";
import { HABIT_LABELS } from "@/features/insights/labels";

const DEFAULT_HABITS: StudyHabitsDTO = {
  weekdayHours: 2,
  weekendHours: 4,
  sleepHours: 7.5,
  bestTime: "evening",
  tuition: false,
  tuitionSubjects: [],
  resources: ["ncert"],
  revision: "weekly",
  writtenPractice: "sometimes",
  focusSpan: "20to40",
  learningStyle: "practice",
  phoneDistraction: 3,
  examAnxiety: 3,
};

const opts = <K extends string>(rec: Record<K, string>) => (Object.keys(rec) as K[]).map((k) => ({ value: k, label: rec[k] }));
const STEPS = 5;

export function Wizard({ init }: { init: OnboardingInitialDTO }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const save = useCompleteOnboarding();
  const scroller = useRef<ScrollViewInstance>(null);
  const v = init.value;
  const [step, setStep] = useState(init.isEdit ? 1 : 0);
  const [about, setAbout] = useState(v.about);
  const [class9, setClass9] = useState(v.class9);
  const [ratings, setRatings] = useState<Record<string, Band>>(v.ratings);
  const [overall, setOverall] = useState(v.target.overall);
  const [perSubject, setPerSubject] = useState(v.target.perSubject);
  const [touched, setTouched] = useState(init.isEdit);
  const [aspiration, setAspiration] = useState(v.target.aspiration ?? "");
  const [motivation, setMotivation] = useState(v.target.motivation ?? "");
  const [habits, setHabits] = useState<StudyHabitsDTO>(v.habits ?? DEFAULT_HABITS);
  const setH = <K extends keyof StudyHabitsDTO>(k: K, val: StudyHabitsDTO[K]) => setHabits((h) => ({ ...h, [k]: val }));

  const targets = useMemo(() => {
    if (touched) return perSubject;
    const out: Record<string, number> = {};
    for (const s of init.subjects) {
      const r = ratings[s.id];
      out[s.id] = Math.max(33, Math.min(100, Math.round(overall + (r === "strong" ? 3 : r === "weak" ? -4 : 0))));
    }
    return out;
  }, [touched, perSubject, init.subjects, ratings, overall]);

  const canContinue = step === 1 ? about.school.trim().length >= 2 : step === 3 ? init.subjects.every((s) => ratings[s.id]) : true;

  function next() {
    if (step < STEPS) {
      haptic.light();
      setStep(step + 1);
      scroller.current?.scrollTo({ y: 0, animated: false });
      return;
    }
    save.mutate(
      { about, class9, ratings, target: { overall, perSubject: targets, aspiration, motivation }, habits },
      {
        onSuccess: (r) => {
          toast(r.firstTime ? "Your profile is ready" : "Profile updated");
          router.replace(r.firstTime ? "/home" : "/profile");
        },
        onError: (e) => toast(e.message, "error"),
      },
    );
  }

  if (step === 0) return <Welcome name={init.firstName} onStart={() => setStep(1)} />;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: c.canvas }}>
      <View style={{ paddingTop: insets.top + 6, paddingHorizontal: 16, paddingBottom: 10, backgroundColor: c.canvas }}>
        <Row gap={12}>
          <Pressable
            accessibilityLabel="Back"
            disabled={init.isEdit && step === 1}
            onPress={() => (init.isEdit && step === 1 ? router.back() : setStep(step - 1))}
            style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", opacity: init.isEdit && step === 1 ? 0 : 1 }}
          >
            <ArrowLeft size={22} color={c.text} />
          </Pressable>
          <View style={{ flex: 1, flexDirection: "row", gap: 6 }}>
            {Array.from({ length: STEPS }, (_, i) => (
              <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: c.muted, overflow: "hidden" }}>
                <View style={{ height: "100%", borderRadius: 3, backgroundColor: c.primary, width: i + 1 < step ? "100%" : i + 1 === step ? "50%" : "0%" }} />
              </View>
            ))}
          </View>
          <T variant="caption" tone="muted" tabular style={{ width: 32, textAlign: "right" }}>
            {step}/{STEPS}
          </T>
        </Row>
      </View>

      <ScrollView ref={scroller} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 150, paddingTop: 8 }} keyboardShouldPersistTaps="handled">
        {step === 1 ? (
          <Step n={1} title="A little about you" sub="So your mentor knows who they're working with.">
            <Field label="School">
              <Input value={about.school} onChangeText={(t) => setAbout({ ...about, school: t })} placeholder="e.g. Delhi Public School, R.K. Puram" />
            </Field>
            <Row gap={10}>
              <View style={{ flex: 1 }}>
                <Field label="Section" optional>
                  <Input value={about.section ?? ""} onChangeText={(t) => setAbout({ ...about, section: t })} placeholder="10-B" />
                </Field>
              </View>
              <View style={{ flex: 1 }}>
                <Field label="City" optional>
                  <Input value={about.city ?? ""} onChangeText={(t) => setAbout({ ...about, city: t })} placeholder="Bengaluru" />
                </Field>
              </View>
            </Row>
            <Field label="Date of birth" optional hint="YYYY-MM-DD">
              <Input value={about.dateOfBirth ?? ""} onChangeText={(t) => setAbout({ ...about, dateOfBirth: t })} placeholder="2011-04-23" keyboardType="numbers-and-punctuation" />
            </Field>
            <Row gap={10}>
              <View style={{ flex: 1 }}>
                <Field label="Parent / guardian" optional>
                  <Input value={about.guardianName ?? ""} onChangeText={(t) => setAbout({ ...about, guardianName: t })} placeholder="Name" />
                </Field>
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Their phone" optional>
                  <Input value={about.guardianPhone ?? ""} onChangeText={(t) => setAbout({ ...about, guardianPhone: t })} placeholder="+91" keyboardType="phone-pad" />
                </Field>
              </View>
            </Row>
          </Step>
        ) : null}

        {step === 2 ? (
          <Step n={2} title="Your Class 9 marks" sub="Your starting point. Rough percentages are fine; skip any you don't remember.">
            {init.subjects.map((s) => {
              const val = class9[s.id];
              return (
                <Card key={s.id} style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 12 }}>
                  <SubjectIcon code={s.code} slot={s.colorSlot} size={40} />
                  <View style={{ flex: 1 }}>
                    <T variant="callout" weight="medium">
                      {s.shortName}
                    </T>
                    {val != null ? (
                      <T variant="caption" tone="muted">
                        Grade {gradeFor(val)}
                      </T>
                    ) : null}
                  </View>
                  <View style={{ width: 96 }}>
                    <TextInput
                      accessibilityLabel={`${s.name} Class 9 percentage`}
                      keyboardType="number-pad"
                      value={val != null ? String(val) : ""}
                      placeholder="–"
                      placeholderTextColor={c.faintText}
                      onChangeText={(t) => {
                        const n = t.trim() === "" ? null : Math.min(100, Math.max(0, Number(t.replace(/[^0-9.]/g, "")) || 0));
                        setClass9({ ...class9, [s.id]: n });
                      }}
                      style={{ height: 46, borderRadius: 12, borderWidth: 1, borderColor: c.input, backgroundColor: c.canvas, textAlign: "right", paddingRight: 30, paddingLeft: 10, color: c.text, fontFamily: font.semibold, fontSize: 17 }}
                    />
                    <T variant="callout" tone="muted" style={{ position: "absolute", right: 12, top: 12 }}>
                      %
                    </T>
                  </View>
                </Card>
              );
            })}
          </Step>
        ) : null}

        {step === 3 ? (
          <Step n={3} title="How do you feel about each subject?" sub="Be honest: we compare this with your diagnostic, and the gaps are often the most useful insight.">
            {init.subjects.map((s) => (
              <Card key={s.id} style={{ padding: 14 }}>
                <Row style={{ marginBottom: 12 }}>
                  <SubjectIcon code={s.code} slot={s.colorSlot} size={32} />
                  <T variant="callout" weight="medium">
                    {s.shortName}
                  </T>
                </Row>
                <Row gap={8}>
                  {(
                    [
                      ["weak", "Struggling"],
                      ["average", "Okay"],
                      ["strong", "Confident"],
                    ] as const
                  ).map(([val, label]) => {
                    const sel = ratings[s.id] === val;
                    const t = toneColors(c, val);
                    return (
                      <Pressable
                        key={val}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: sel }}
                        onPress={() => {
                          haptic.tap();
                          setRatings({ ...ratings, [s.id]: val });
                        }}
                        style={{ flex: 1, height: 42, borderRadius: 13, borderWidth: 1, alignItems: "center", justifyContent: "center", borderColor: sel ? t.solid : c.border, backgroundColor: sel ? t.bg : c.canvas }}
                      >
                        <T style={{ fontFamily: font.medium, fontSize: 13.5, color: sel ? t.fg : c.mutedText }}>{label}</T>
                      </Pressable>
                    );
                  })}
                </Row>
              </Card>
            ))}
          </Step>
        ) : null}

        {step === 4 ? (
          <Step n={4} title="Set your board target" sub="Ambitious but believable. You can change it any time.">
            <Aurora style={{ padding: 22, alignItems: "center" }}>
              <T variant="micro" tone="inkMuted">
                Overall target
              </T>
              <Row gap={4} style={{ alignItems: "flex-end", marginTop: 6 }}>
                <T variant="statLg" tone="onInk" style={{ fontSize: 60, lineHeight: 64 }}>
                  {overall}
                </T>
                <T variant="title" tone="inkMuted" style={{ marginBottom: 10 }}>
                  %
                </T>
              </Row>
              <Row gap={6} style={{ backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 999, paddingHorizontal: 12, height: 28, marginTop: 4 }}>
                <Target size={13} color={c.onInk} />
                <T variant="caption" tone="onInk" weight="medium">
                  CBSE grade {gradeFor(overall)}
                </T>
              </Row>
              <Row gap={10} style={{ marginTop: 18 }}>
                {[-5, -1, 1, 5].map((d) => (
                  <Pressable
                    key={d}
                    accessibilityLabel={`${d > 0 ? "Increase" : "Decrease"} target by ${Math.abs(d)}`}
                    onPress={() => {
                      haptic.tap();
                      setOverall((o) => Math.max(40, Math.min(100, o + d)));
                    }}
                    style={{ width: 58, height: 42, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)", alignItems: "center", justifyContent: "center" }}
                  >
                    <T variant="callout" tone="onInk" weight="semibold">
                      {d > 0 ? `+${d}` : `−${Math.abs(d)}`}
                    </T>
                  </Pressable>
                ))}
              </Row>
            </Aurora>
            <T variant="callout" tone="muted" weight="semibold" style={{ marginTop: 10 }}>
              Subject targets
            </T>
            <Card padded={false}>
              {init.subjects.map((s, i) => (
                <Row key={s.id} style={{ paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
                  <SubjectIcon code={s.code} slot={s.colorSlot} size={30} />
                  <T variant="callout" weight="medium" style={{ flex: 1 }}>
                    {s.shortName}
                  </T>
                  <Stepper
                    label={`${s.shortName} target`}
                    value={targets[s.id] ?? overall}
                    min={33}
                    max={100}
                    suffix="%"
                    onChange={(val) => {
                      setTouched(true);
                      setPerSubject({ ...targets, [s.id]: val });
                    }}
                  />
                </Row>
              ))}
            </Card>
            <T variant="callout" tone="muted" weight="semibold" style={{ marginTop: 10 }}>
              After Class 10, I’m aiming for
            </T>
            <Chips options={init.aspirations.map((a) => ({ value: a, label: a }))} value={aspiration} onChange={setAspiration} />
            <Field label="Why does this target matter to you?" optional>
              <Input multiline value={motivation} onChangeText={setMotivation} placeholder="I want to get into the science stream at my school…" />
            </Field>
          </Step>
        ) : null}

        {step === 5 ? (
          <Step n={5} title="How you study today" sub="This is how we figure out why a subject is weak, not just that it is.">
            <Group title="Your time" icon={<Clock3 size={15} color={c.mutedText} />}>
              <Line label="Self-study on a school day">
                <Stepper label="weekday hours" value={habits.weekdayHours} onChange={(x) => setH("weekdayHours", x)} min={0} max={12} step={0.5} suffix="h" />
              </Line>
              <Line label="Self-study on a weekend day">
                <Stepper label="weekend hours" value={habits.weekendHours} onChange={(x) => setH("weekendHours", x)} min={0} max={14} step={0.5} suffix="h" />
              </Line>
              <Line label="Sleep per night">
                <Stepper label="sleep hours" value={habits.sleepHours} onChange={(x) => setH("sleepHours", x)} min={4} max={11} step={0.5} suffix="h" />
              </Line>
              <View style={{ backgroundColor: c.muted, borderRadius: 12, padding: 10 }}>
                <T variant="caption" tone="muted">
                  That’s about{" "}
                  <T variant="caption" weight="semibold">
                    {habits.weekdayHours * 5 + habits.weekendHours * 2} hours
                  </T>{" "}
                  of self-study a week.
                </T>
              </View>
            </Group>
            <Group title="When do you focus best?">
              <Chips options={opts(HABIT_LABELS.bestTime)} value={habits.bestTime} onChange={(x) => setH("bestTime", x)} />
            </Group>
            <Group title="How long can you study before a break?">
              <Chips options={opts(HABIT_LABELS.focusSpan)} value={habits.focusSpan} onChange={(x) => setH("focusSpan", x)} />
            </Group>
            <Group title="How often do you revise old chapters?">
              <Chips options={opts(HABIT_LABELS.revision)} value={habits.revision} onChange={(x) => setH("revision", x)} />
            </Group>
            <Group title="Do you practise writing full answers?">
              <Chips options={opts(HABIT_LABELS.writtenPractice)} value={habits.writtenPractice} onChange={(x) => setH("writtenPractice", x)} />
            </Group>
            <Group title="What do you study from?" hint="Pick all that apply">
              <Chips
                multiple
                options={opts(HABIT_LABELS.resources)}
                value={habits.resources}
                onChange={(r) => setH("resources", habits.resources.includes(r) ? habits.resources.filter((x) => x !== r) : [...habits.resources, r])}
              />
            </Group>
            <Group title="You learn best by">
              <Chips options={opts(HABIT_LABELS.learningStyle)} value={habits.learningStyle} onChange={(x) => setH("learningStyle", x)} />
            </Group>
            <Group title="Do you go to tuition or coaching?">
              <Chips
                options={[
                  { value: "yes", label: "Yes" },
                  { value: "no", label: "No" },
                ]}
                value={habits.tuition ? "yes" : "no"}
                onChange={(x) => setH("tuition", x === "yes")}
              />
              {habits.tuition ? (
                <View style={{ marginTop: 10 }}>
                  <Chips
                    multiple
                    options={init.subjects.map((s) => ({ value: s.code, label: s.shortName }))}
                    value={habits.tuitionSubjects}
                    onChange={(code) => setH("tuitionSubjects", habits.tuitionSubjects.includes(code) ? habits.tuitionSubjects.filter((x) => x !== code) : [...habits.tuitionSubjects, code])}
                  />
                </View>
              ) : null}
            </Group>
            <Group title="How often does your phone pull you away while studying?">
              <Scale value={habits.phoneDistraction} onChange={(x) => setH("phoneDistraction", x)} low="Never" high="All the time" />
            </Group>
            <Group title="How nervous do you get before or during exams?">
              <Scale value={habits.examAnxiety} onChange={(x) => setH("examAnxiety", x)} low="Calm" high="Very anxious" />
            </Group>
          </Step>
        ) : null}
      </ScrollView>

      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 14, backgroundColor: c.canvas, borderTopWidth: 1, borderTopColor: c.border }}>
        <Button
          title={step === STEPS ? (init.isEdit ? "Save changes" : "Build my profile") : "Continue"}
          iconRight={step === STEPS ? Check : ArrowRight}
          size="xl"
          block
          disabled={!canContinue}
          loading={save.isPending}
          onPress={next}
        />
        {step === 3 && !canContinue ? (
          <T variant="caption" tone="muted" style={{ textAlign: "center", marginTop: 8 }}>
            Rate every subject to continue
          </T>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

function Step({ n, title, sub, children }: { n: number; title: string; sub: string; children: ReactNode }) {
  return (
    <View style={{ gap: 12 }}>
      <T variant="micro" tone="primary" weight="semibold">
        Step {n}
      </T>
      <T variant="display">{title}</T>
      <T variant="callout" tone="muted" style={{ lineHeight: 21, marginBottom: 8 }}>
        {sub}
      </T>
      {children}
    </View>
  );
}

function Group({ title, hint, icon, children }: { title: string; hint?: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <Card style={{ gap: 12 }}>
      <Row gap={8}>
        {icon}
        <T variant="callout" weight="semibold" style={{ flexShrink: 1 }}>
          {title}
        </T>
        {hint ? (
          <T variant="caption" tone="faint">
            {hint}
          </T>
        ) : null}
      </Row>
      {children}
    </Card>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Row style={{ justifyContent: "space-between" }}>
      <T variant="callout" style={{ flex: 1 }}>
        {label}
      </T>
      {children}
    </Row>
  );
}

function Scale({ value, onChange, low, high }: { value: number; onChange: (v: number) => void; low: string; high: string }) {
  const { c } = useTheme();
  return (
    <View>
      <Row gap={8}>
        {[1, 2, 3, 4, 5].map((n) => {
          const sel = value === n;
          return (
            <Pressable
              key={n}
              accessibilityRole="radio"
              accessibilityState={{ checked: sel }}
              onPress={() => {
                haptic.tap();
                onChange(n);
              }}
              style={{ flex: 1, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: sel ? c.primary : c.border, backgroundColor: sel ? c.primary : c.card }}
            >
              <T style={{ fontSize: 16, fontFamily: font.semibold, color: sel ? "#fff" : c.mutedText }}>{n}</T>
            </Pressable>
          );
        })}
      </Row>
      <Row style={{ justifyContent: "space-between", marginTop: 6 }}>
        <T variant="caption" tone="muted" style={{ fontSize: 11 }}>
          {low}
        </T>
        <T variant="caption" tone="muted" style={{ fontSize: 11 }}>
          {high}
        </T>
      </Row>
    </View>
  );
}

function Welcome({ name, onStart }: { name: string; onStart: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Aurora rounded={0} style={{ flex: 1, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, paddingHorizontal: 24 }}>
      <View style={{ flex: 1, justifyContent: "center" }}>
        <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.12)", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center", marginBottom: 28 }}>
          <Sparkles size={24} color={c.onInk} />
        </View>
        <T variant="displayLg" tone="onInk" style={{ fontSize: 44, lineHeight: 47 }}>
          Hi {name}, let’s build your{" "}
          <T variant="displayLg" tone="inkMuted" italic style={{ fontSize: 44, lineHeight: 47 }}>
            board game plan.
          </T>
        </T>
        <T variant="body" tone="inkMuted" style={{ marginTop: 16, lineHeight: 23 }}>
          Five quick steps. Then a short diagnostic test shows exactly where you stand, why, and what to do each week.
        </T>
        <View style={{ marginTop: 30, gap: 14 }}>
          {[
            [Compass, "Tell us where you're starting from"],
            [Target, "Set a target you believe in"],
            [Clock3, "Share how you study today"],
          ].map(([Icon, text], i) => {
            const I = Icon as typeof Compass;
            return (
              <Row key={i} gap={12}>
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: "rgba(255,255,255,0.1)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" }}>
                  <I size={16} color={c.onInk} />
                </View>
                <T variant="callout" tone="onInk">
                  {text as string}
                </T>
              </Row>
            );
          })}
        </View>
      </View>
      <Button title="Let's begin" iconRight={ArrowRight} variant="light" size="xl" block onPress={onStart} />
      <T variant="caption" tone="inkMuted" style={{ textAlign: "center", marginTop: 10 }}>
        Takes about 3 minutes
      </T>
    </Aurora>
  );
}
