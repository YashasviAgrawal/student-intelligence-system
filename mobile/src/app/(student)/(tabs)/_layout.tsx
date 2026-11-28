import { Tabs } from "expo-router/tabs";
import { CalendarCheck2, ClipboardCheck, House, LineChart, Sparkles } from "lucide-react-native";
import { TabBar } from "@/ui/TabBar";
import { useTheme } from "@/theme";

const ICONS = { home: House, insights: Sparkles, tests: ClipboardCheck, plan: CalendarCheck2, progress: LineChart };

export default function StudentTabs() {
  const { c } = useTheme();
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.canvas } }} tabBar={(props) => <TabBar {...props} icons={ICONS} />}>
      <Tabs.Screen name="home" options={{ title: "Home" }} />
      <Tabs.Screen name="insights" options={{ title: "Insights" }} />
      <Tabs.Screen name="tests" options={{ title: "Tests" }} />
      <Tabs.Screen name="plan" options={{ title: "Plan" }} />
      <Tabs.Screen name="progress" options={{ title: "Progress" }} />
    </Tabs>
  );
}
