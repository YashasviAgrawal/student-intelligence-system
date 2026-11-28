import { Linking, View } from "react-native";
import { router } from "expo-router";
import { BookMarked, ChevronRight, Clock3, LogOut, Mail, MessageCircle, PencilLine, Phone, School, Target } from "lucide-react-native";
import { useTheme } from "@/theme";
import { useAuth } from "@/lib/auth";
import { useProfile } from "@/lib/queries";
import { gradeFor } from "@/lib/format";
import { Avatar, Badge, Button, Card, Divider, ErrorState, IconButton, PressRow, Row, Screen, ScreenSkeleton, StackHeader } from "@/ui/core";
import { SubjectIcon } from "@/ui/surfaces";
import { T } from "@/ui/Text";
import { BAND, HABIT_LABELS } from "@/features/insights/labels";

const RATING = { weak: "Struggling", average: "Okay", strong: "Confident" } as const;

export default function Profile() {
  const { c } = useTheme();
  const { signOut } = useAuth();
  const q = useProfile();
  if (q.isLoading) return <ScreenSkeleton hero={false} />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const s = q.data;
  const h = s.habits;
  const phone = s.mentor?.phone?.replace(/[^\d+]/g, "");

  return (
    <Screen tabBar={false} header={<StackHeader title="Profile" />} onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <View style={{ alignItems: "center", gap: 6 }}>
        <Avatar name={s.user.name} size={80} />
        <T variant="title" style={{ marginTop: 8 }}>
          {s.user.name}
        </T>
        <Row gap={6}>
          <School size={14} color={c.mutedText} />
          <T variant="caption" tone="muted">
            {[s.school, s.section && `Class ${s.section}`].filter(Boolean).join(" · ")}
          </T>
        </Row>
        <Row gap={8} style={{ marginTop: 8, flexWrap: "wrap", justifyContent: "center" }}>
          {s.targetPercentage != null ? <Badge tone="primary" icon={Target} label={`Target ${s.targetPercentage}% · ${gradeFor(s.targetPercentage)}`} /> : null}
          {s.aspiration ? <Badge label={s.aspiration} /> : null}
        </Row>
      </View>

      {s.mentor ? (
        <Card>
          <T variant="micro" tone="faint" style={{ marginBottom: 12 }}>
            Your mentor
          </T>
          <Row>
            <Avatar name={s.mentor.name} size={46} />
            <View style={{ flex: 1 }}>
              <T variant="headline">{s.mentor.name}</T>
              <T variant="caption" tone="muted">
                {s.mentor.title ?? "Mentor"}
              </T>
            </View>
            {phone ? (
              <>
                <IconButton icon={Phone} label="Call mentor" tone="card" onPress={() => Linking.openURL(`tel:${phone}`)} />
                <IconButton icon={MessageCircle} label="Message mentor on WhatsApp" tone="card" onPress={() => Linking.openURL(`https://wa.me/${phone.replace("+", "")}`)} />
              </>
            ) : null}
          </Row>
        </Card>
      ) : null}

      <Card padded={false}>
        <Row style={{ justifyContent: "space-between", padding: 16, paddingBottom: 8 }}>
          <T variant="headline">Subject targets</T>
          <T variant="caption" tone="muted">
            How you rated yourself
          </T>
        </Row>
        {s.subjects.map((sub, i) => (
          <View key={sub.id}>
            {i ? <Divider /> : null}
            <Row style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
              <SubjectIcon code={sub.code} slot={sub.colorSlot} size={34} />
              <View style={{ flex: 1, gap: 4 }}>
                <T variant="callout" weight="medium">
                  {sub.shortName}
                </T>
                {sub.selfRating ? <Badge label={RATING[sub.selfRating]} tone={BAND[sub.selfRating].tone} size="sm" /> : null}
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <T variant="headline" tabular>
                  {sub.targetPercentage ?? "–"}%
                </T>
                <T variant="caption" tone="muted" style={{ fontSize: 11 }}>
                  target
                </T>
              </View>
            </Row>
          </View>
        ))}
      </Card>

      {h ? (
        <Card>
          <T variant="headline" style={{ marginBottom: 12 }}>
            How you study
          </T>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {[
              ["Self-study / week", `${h.weekdayHours * 5 + h.weekendHours * 2} h`],
              ["Best time", HABIT_LABELS.bestTime[h.bestTime]],
              ["Revision", HABIT_LABELS.revision[h.revision]],
              ["Focus span", HABIT_LABELS.focusSpan[h.focusSpan]],
              ["Phone distraction", `${h.phoneDistraction} / 5`],
              ["Exam nerves", `${h.examAnxiety} / 5`],
            ].map(([l, v]) => (
              <View key={l} style={{ width: "48.5%", backgroundColor: c.muted, borderRadius: 12, padding: 10 }}>
                <T variant="caption" tone="muted" style={{ fontSize: 11 }}>
                  {l}
                </T>
                <T variant="callout" weight="medium">
                  {v}
                </T>
              </View>
            ))}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
            {h.resources.map((r) => (
              <Badge key={r} label={HABIT_LABELS.resources[r]} icon={BookMarked} size="sm" />
            ))}
          </View>
        </Card>
      ) : null}

      <Card padded={false} style={{ overflow: "hidden" }}>
        <PressRow onPress={() => router.push("/exams")} style={{ paddingHorizontal: 16, paddingVertical: 14 }}>
          <Clock3 size={18} color={c.mutedText} />
          <T variant="callout" weight="medium" style={{ flex: 1 }}>
            My exam history
          </T>
          <ChevronRight size={18} color={c.faintText} />
        </PressRow>
        <Divider />
        <PressRow onPress={() => router.push("/onboarding")} style={{ paddingHorizontal: 16, paddingVertical: 14 }}>
          <PencilLine size={18} color={c.mutedText} />
          <T variant="callout" weight="medium" style={{ flex: 1 }}>
            Update profile, targets & habits
          </T>
          <ChevronRight size={18} color={c.faintText} />
        </PressRow>
        <Divider />
        <Row style={{ paddingHorizontal: 16, paddingVertical: 14 }}>
          <Mail size={18} color={c.mutedText} />
          <T variant="callout" tone="muted">
            {s.user.email}
          </T>
        </Row>
      </Card>

      <Button
        title="Sign out"
        icon={LogOut}
        variant="danger"
        size="lg"
        block
        onPress={async () => {
          await signOut();
          router.replace("/login");
        }}
      />
    </Screen>
  );
}
