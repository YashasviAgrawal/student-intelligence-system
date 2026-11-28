import { Tabs } from "expo-router/tabs";
import { Bell, House, UserRound, UsersRound } from "lucide-react-native";
import { TabBar } from "@/ui/TabBar";
import { useTheme } from "@/theme";
import { useRoster } from "@/lib/queries";

const ICONS = { today: House, students: UsersRound, alerts: Bell, me: UserRound };

export default function MentorTabs() {
  const { c } = useTheme();
  const roster = useRoster();
  const high = roster.data?.reduce((n, r) => n + r.alerts.filter((a) => a.severity === "high").length, 0) ?? 0;
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.canvas } }} tabBar={(props) => <TabBar {...props} icons={ICONS} badges={{ alerts: high }} />}>
      <Tabs.Screen name="today" options={{ title: "Today" }} />
      <Tabs.Screen name="students" options={{ title: "Students" }} />
      <Tabs.Screen name="alerts" options={{ title: "Alerts" }} />
      <Tabs.Screen name="me" options={{ title: "Profile" }} />
    </Tabs>
  );
}
