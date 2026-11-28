import { Redirect } from "expo-router";
import { View } from "react-native";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/theme";

/** Entry: route by session and role. */
export default function Index() {
  const { ready, user } = useAuth();
  const { c } = useTheme();
  if (!ready) return <View style={{ flex: 1, backgroundColor: c.canvas }} />;
  if (!user) return <Redirect href="/login" />;
  return <Redirect href={user.role === "mentor" ? "/today" : "/home"} />;
}
