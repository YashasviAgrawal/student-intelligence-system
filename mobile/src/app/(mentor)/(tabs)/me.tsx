import { View } from "react-native";
import { router } from "expo-router";
import { LogOut, Mail, UsersRound } from "lucide-react-native";
import { useTheme } from "@/theme";
import { useAuth } from "@/lib/auth";
import { useRoster } from "@/lib/queries";
import { API_URL } from "@/lib/api";
import { Avatar, Button, Card, Divider, Row, Screen } from "@/ui/core";
import { T } from "@/ui/Text";

export default function MentorProfile() {
  const { c } = useTheme();
  const { user, signOut } = useAuth();
  const roster = useRoster();
  if (!user) return null;
  return (
    <Screen>
      <View style={{ alignItems: "center", gap: 4, marginTop: 12 }}>
        <Avatar name={user.name} size={80} />
        <T variant="title" style={{ marginTop: 10 }}>
          {user.name}
        </T>
        <T variant="callout" tone="muted">
          {user.title ?? "Mentor"}
        </T>
      </View>
      <Card padded={false}>
        <Row style={{ padding: 16 }}>
          <UsersRound size={18} color={c.mutedText} />
          <T variant="callout">{roster.data ? `${roster.data.length} students assigned` : "Loading students…"}</T>
        </Row>
        <Divider />
        <Row style={{ padding: 16 }}>
          <Mail size={18} color={c.mutedText} />
          <T variant="callout" tone="muted">
            {user.email}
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
      <T variant="caption" tone="faint" style={{ textAlign: "center" }}>
        Connected to {API_URL}
      </T>
    </Screen>
  );
}
