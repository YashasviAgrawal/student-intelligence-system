import { Redirect, Stack, useSegments } from "expo-router";
import { useAuth } from "@/lib/auth";
import { useStudentHome } from "@/lib/queries";
import { useTheme } from "@/theme";
import { ScreenSkeleton } from "@/ui/core";

/** Student area: role guard + onboarding gate. */
export default function StudentLayout() {
  const { c } = useTheme();
  const { ready, user } = useAuth();
  const segments = useSegments();
  const home = useStudentHome(ready && user?.role === "student");

  if (!ready) return null;
  if (!user) return <Redirect href="/login" />;
  if (user.role !== "student") return <Redirect href="/today" />;
  if (home.isLoading) return <ScreenSkeleton />;
  const onOnboarding = (segments as string[]).includes("onboarding");
  if (home.data && !home.data.student.onboarded && !onOnboarding) return <Redirect href="/onboarding" />;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.canvas }, animation: "slide_from_right" }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="onboarding" options={{ animation: "fade", gestureEnabled: false }} />
      <Stack.Screen name="test/[id]/take" options={{ animation: "slide_from_bottom", gestureEnabled: false }} />
      <Stack.Screen name="test/[id]/result" options={{ animation: "fade" }} />
    </Stack>
  );
}
