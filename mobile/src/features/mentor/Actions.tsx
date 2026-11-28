import { useState } from "react";
import { Pressable, View } from "react-native";
import { ClipboardPlus, FilePlus2, MessageCircleHeart, NotebookPen, Plus, Send, type LucideIcon } from "lucide-react-native";
import type { AddExamRequest, PlanTaskKind, SubjectDTO } from "@contracts";
import { font, shadow, useTheme } from "@/theme";
import { haptic } from "@/lib/haptics";
import { useAddExam, useAddNote, useAddTask, useAssignTest, useNudge, useReviewPlan } from "@/lib/queries";
import { Button, Chips, Field, Input, Row, Segmented } from "@/ui/core";
import { Sheet, SubjectIcon, useToast } from "@/ui/surfaces";
import { T } from "@/ui/Text";

function Tile({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        haptic.light();
        onPress();
      }}
      style={({ pressed }) => [{ flex: 1, alignItems: "center", gap: 6, paddingVertical: 12, borderRadius: 18, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, ...shadow(c, "xs") }, pressed && { transform: [{ scale: 0.96 }] }]}
    >
      <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" }}>
        <Icon size={18} color={c.onPrimarySoft} />
      </View>
      <T variant="caption" weight="medium">
        {label}
      </T>
    </Pressable>
  );
}

type Open = null | "nudge" | "note" | "exam" | "test";

/** One-tap interventions on a student: message, note, exam marks, personalised test. */
export function StudentActions({ studentId, firstName, subjects }: { studentId: string; firstName: string; subjects: SubjectDTO[] }) {
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);
  return (
    <>
      <Row gap={8}>
        <Tile icon={MessageCircleHeart} label="Nudge" onPress={() => setOpen("nudge")} />
        <Tile icon={NotebookPen} label="Note" onPress={() => setOpen("note")} />
        <Tile icon={FilePlus2} label="Exam" onPress={() => setOpen("exam")} />
        <Tile icon={ClipboardPlus} label="Test" onPress={() => setOpen("test")} />
      </Row>
      <NudgeSheet open={open === "nudge"} onClose={close} studentId={studentId} firstName={firstName} />
      <NoteSheet open={open === "note"} onClose={close} studentId={studentId} />
      <ExamSheet open={open === "exam"} onClose={close} studentId={studentId} subjects={subjects} />
      <TestSheet open={open === "test"} onClose={close} studentId={studentId} subjects={subjects} />
    </>
  );
}

const TEMPLATES = ["Great progress this week. Keep it going!", "Let's finish today's tasks before 9 pm.", "Your practice test is waiting for you.", "Can we talk tomorrow for 10 minutes?"];

function NudgeSheet({ open, onClose, studentId, firstName }: { open: boolean; onClose: () => void; studentId: string; firstName: string }) {
  const { c } = useTheme();
  const toast = useToast();
  const m = useNudge(studentId);
  const [msg, setMsg] = useState("");
  return (
    <Sheet open={open} onClose={onClose} title={`Message ${firstName}`} subtitle="Shows up in their app inbox.">
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {TEMPLATES.map((t) => (
          <Pressable key={t} onPress={() => setMsg(t)} style={{ borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: c.canvas, paddingHorizontal: 12, paddingVertical: 7 }}>
            <T variant="caption">{t}</T>
          </Pressable>
        ))}
      </View>
      <Input multiline value={msg} onChangeText={setMsg} placeholder="Write a short, encouraging message…" />
      <Button
        title="Send"
        icon={Send}
        size="lg"
        block
        disabled={msg.trim().length < 3}
        loading={m.isPending}
        onPress={() =>
          m.mutate(msg, {
            onSuccess: () => {
              toast("Message sent to the student's app");
              setMsg("");
              onClose();
            },
            onError: (e) => toast(e.message, "error"),
          })
        }
      />
    </Sheet>
  );
}

function NoteSheet({ open, onClose, studentId }: { open: boolean; onClose: () => void; studentId: string }) {
  const toast = useToast();
  const m = useAddNote(studentId);
  const [kind, setKind] = useState<"session" | "observation" | "parent_call">("session");
  const [body, setBody] = useState("");
  const [follow, setFollow] = useState("");
  return (
    <Sheet open={open} onClose={onClose} title="Add a note" subtitle="Private to mentors and admins.">
      <Chips
        options={[
          { value: "session", label: "1:1 session" },
          { value: "observation", label: "Observation" },
          { value: "parent_call", label: "Parent call" },
        ]}
        value={kind}
        onChange={setKind}
      />
      <Input multiline value={body} onChangeText={setBody} placeholder="What did you discuss? What's the next step?" />
      <Field label="Follow up on" optional hint="YYYY-MM-DD: shows up in Today when it's due">
        <Input value={follow} onChangeText={setFollow} placeholder="2026-12-02" keyboardType="numbers-and-punctuation" />
      </Field>
      <Button
        title="Save note"
        size="lg"
        block
        disabled={body.trim().length < 3}
        loading={m.isPending}
        onPress={() =>
          m.mutate(
            { kind, body, followUpOn: follow.trim() || null },
            {
              onSuccess: () => {
                toast(follow ? "Note saved · follow-up scheduled" : "Note saved");
                setBody("");
                setFollow("");
                onClose();
              },
              onError: (e) => toast(e.message, "error"),
            },
          )
        }
      />
    </Sheet>
  );
}

const EXAM_TYPES = [
  ["unit_test", "Unit test", 40],
  ["half_yearly", "Half-yearly", 80],
  ["pre_board", "Pre-board", 80],
  ["mock", "Mock", 80],
] as const;

function ExamSheet({ open, onClose, studentId, subjects }: { open: boolean; onClose: () => void; studentId: string; subjects: SubjectDTO[] }) {
  const { c } = useTheme();
  const toast = useToast();
  const m = useAddExam(studentId);
  const [type, setType] = useState<AddExamRequest["type"]>("unit_test");
  const [name, setName] = useState("Unit test");
  const [heldOn, setHeldOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [max, setMax] = useState("40");
  const [marks, setMarks] = useState<Record<string, string>>({});
  const results = subjects.filter((s) => marks[s.id]?.trim()).map((s) => ({ subjectId: s.id, marksObtained: Number(marks[s.id]), maxMarks: Number(max) || 100 }));
  return (
    <Sheet open={open} onClose={onClose} title="Add exam marks" subtitle="The analysis updates straight away.">
      <Chips
        options={EXAM_TYPES.map(([v, l]) => ({ value: v, label: l }))}
        value={type}
        onChange={(v) => {
          const t = EXAM_TYPES.find((x) => x[0] === v)!;
          setType(v);
          setName(t[1]);
          setMax(String(t[2]));
        }}
      />
      <Row gap={10}>
        <View style={{ flex: 1.4 }}>
          <Field label="Name">
            <Input value={name} onChangeText={setName} />
          </Field>
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Date">
            <Input value={heldOn} onChangeText={setHeldOn} keyboardType="numbers-and-punctuation" />
          </Field>
        </View>
      </Row>
      <Field label="Out of (max marks)">
        <Input value={max} onChangeText={setMax} keyboardType="number-pad" />
      </Field>
      <View style={{ borderRadius: 16, borderWidth: 1, borderColor: c.border, overflow: "hidden" }}>
        {subjects.map((s, i) => (
          <Row key={s.id} style={{ paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: c.border }}>
            <SubjectIcon code={s.code} slot={s.colorSlot} size={28} />
            <T variant="callout" weight="medium" style={{ flex: 1 }}>
              {s.shortName}
            </T>
            <Input
              accessibilityLabel={`${s.shortName} marks`}
              value={marks[s.id] ?? ""}
              onChangeText={(t) => setMarks({ ...marks, [s.id]: t.replace(/[^0-9.]/g, "") })}
              placeholder="–"
              keyboardType="decimal-pad"
              style={{ width: 76, minHeight: 40, textAlign: "right", fontFamily: font.semibold }}
            />
            <T variant="caption" tone="muted" tabular>
              / {max || "–"}
            </T>
          </Row>
        ))}
      </View>
      <Button
        title="Save exam"
        size="lg"
        block
        disabled={!results.length || !name.trim()}
        loading={m.isPending}
        onPress={() =>
          m.mutate(
            { name, type, heldOn, results },
            {
              onSuccess: () => {
                toast(`${name} saved · analysis updated`);
                setMarks({});
                onClose();
              },
              onError: (e) => toast(e.message, "error"),
            },
          )
        }
      />
    </Sheet>
  );
}

function TestSheet({ open, onClose, studentId, subjects }: { open: boolean; onClose: () => void; studentId: string; subjects: SubjectDTO[] }) {
  const toast = useToast();
  const m = useAssignTest(studentId);
  const [kind, setKind] = useState<"practice" | "diagnostic">("practice");
  const [subs, setSubs] = useState<string[]>([]);
  const [count, setCount] = useState<"8" | "12" | "20" | "25">("12");
  return (
    <Sheet open={open} onClose={onClose} title="Assign a personalised test" subtitle="Built from this student's weak areas and the board pattern.">
      <Segmented
        value={kind}
        onChange={(k) => {
          setKind(k);
          setCount(k === "diagnostic" ? "25" : "12");
        }}
        options={[
          { value: "practice", label: "Weak-area practice" },
          { value: "diagnostic", label: "Full diagnostic" },
        ]}
      />
      <Field label="Subjects" hint="None selected = all subjects">
        <Chips multiple options={subjects.map((s) => ({ value: s.id, label: s.shortName }))} value={subs} onChange={(v) => setSubs((x) => (x.includes(v) ? x.filter((y) => y !== v) : [...x, v]))} />
      </Field>
      <Field label="Questions">
        <Chips
          options={(["8", "12", "20", "25"] as const).map((n) => ({ value: n, label: `${n} questions` }))}
          value={count}
          onChange={setCount}
        />
      </Field>
      <Button
        title="Assign test"
        size="lg"
        block
        loading={m.isPending}
        onPress={() =>
          m.mutate(
            { kind, subjectIds: subs, questionCount: Number(count) },
            {
              onSuccess: () => {
                toast("Test assigned. The student has been notified.");
                onClose();
              },
              onError: (e) => toast(e.message, "error"),
            },
          )
        }
      />
    </Sheet>
  );
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export function AddTaskSheet({ open, onClose, planId, today }: { open: boolean; onClose: () => void; planId: string; today: number }) {
  const toast = useToast();
  const m = useAddTask(planId);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [kind, setKind] = useState<PlanTaskKind>("practice");
  const [day, setDay] = useState<string>(String(today));
  const [minutes, setMinutes] = useState("30");
  return (
    <Sheet open={open} onClose={onClose} title="Add a task to this week" subtitle="The student sees it marked “From mentor”.">
      <Field label="Task">
        <Input value={title} onChangeText={setTitle} placeholder="e.g. Redo NCERT Ex 10.2 (Light)" />
      </Field>
      <Field label="Details" optional>
        <Input multiline value={detail} onChangeText={setDetail} style={{ minHeight: 70 }} />
      </Field>
      <Field label="Type">
        <Chips options={(["learn", "practice", "revise", "test", "habit"] as const).map((k) => ({ value: k, label: k[0].toUpperCase() + k.slice(1) }))} value={kind} onChange={setKind} />
      </Field>
      <Field label="Day">
        <Chips options={DAYS.map((d, i) => ({ value: String(i), label: d }))} value={day} onChange={setDay} />
      </Field>
      <Field label="Minutes">
        <Input value={minutes} onChangeText={(t) => setMinutes(t.replace(/\D/g, ""))} keyboardType="number-pad" />
      </Field>
      <Button
        title="Add task"
        icon={Plus}
        size="lg"
        block
        disabled={title.trim().length < 3}
        loading={m.isPending}
        onPress={() =>
          m.mutate(
            { title, detail, kind, day: Number(day), minutes: Number(minutes) || 0 },
            {
              onSuccess: () => {
                toast("Task added to this week's plan");
                setTitle("");
                setDetail("");
                onClose();
              },
              onError: (e) => toast(e.message, "error"),
            },
          )
        }
      />
    </Sheet>
  );
}

export function ReviewSheet({ open, onClose, planId, note }: { open: boolean; onClose: () => void; planId: string; note: string | null }) {
  const toast = useToast();
  const m = useReviewPlan(planId);
  const [text, setText] = useState(note ?? "");
  return (
    <Sheet open={open} onClose={onClose} title="Review this week's plan" subtitle="Your note appears at the top of the student's plan.">
      <Input multiline value={text} onChangeText={setText} placeholder="Looks good. Do the Light re-learn task before Thursday's practice test." style={{ minHeight: 120 }} />
      <Button
        title="Save review"
        size="lg"
        block
        loading={m.isPending}
        onPress={() =>
          m.mutate(text, {
            onSuccess: () => {
              toast("Plan reviewed");
              onClose();
            },
            onError: (e) => toast(e.message, "error"),
          })
        }
      />
    </Sheet>
  );
}
