import { Redirect, Stack } from "expo-router";
import { useAuth } from "@/lib/auth";
import { useTheme } from "@/theme";

/** Mentor area: role guard. */
export default function MentorLayout() {
  const { c } = useTheme();
  const { ready, user } = useAuth();
  if (!ready) return null;
  if (!user) return <Redirect href="/login" />;
  if (user.role !== "mentor") return <Redirect href="/home" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.canvas }, animation: "slide_from_right" }} />;
}
