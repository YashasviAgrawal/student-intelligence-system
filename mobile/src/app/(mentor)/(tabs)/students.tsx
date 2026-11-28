import { useState } from "react";
import { ScrollView, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Search, UsersRound } from "lucide-react-native";
import type { VerdictStatus } from "@contracts";
import { useTheme } from "@/theme";
import { useRoster } from "@/lib/queries";
import { Chips, EmptyState, ErrorState, Input, PageTitle, Screen, ScreenSkeleton } from "@/ui/core";
import { RosterCard } from "@/features/mentor/RosterCard";

type Filter = "all" | VerdictStatus;

export default function MentorStudents() {
  const { c } = useTheme();
  const params = useLocalSearchParams<{ status?: string }>();
  const [filter, setFilter] = useState<Filter>((["on_track", "at_risk", "off_track"].includes(params.status ?? "") ? params.status : "all") as Filter);
  const [q, setQ] = useState("");
  const roster = useRoster();
  if (roster.isLoading) return <ScreenSkeleton hero={false} />;
  if (!roster.data) return <ErrorState error={roster.error} onRetry={() => roster.refetch()} />;
  const all = roster.data;
  const rows = all.filter((r) => (filter === "all" || r.status === filter) && r.name.toLowerCase().includes(q.trim().toLowerCase()));
  const count = (f: Filter) => (f === "all" ? all.length : all.filter((r) => r.status === f).length);

  return (
    <Screen onRefresh={() => roster.refetch()} refreshing={roster.isRefetching}>
      <PageTitle title="Students" subtitle={`${all.length} students, most urgent first.`} />
      <View>
        <Input value={q} onChangeText={setQ} placeholder="Search by name" style={{ paddingLeft: 42 }} accessibilityLabel="Search students" />
        <Search size={18} color={c.faintText} style={{ position: "absolute", left: 14, top: 16 }} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20 }}>
        <Chips
          options={(["all", "off_track", "at_risk", "on_track"] as const).map((f) => ({
            value: f,
            label: `${f === "all" ? "All" : f === "off_track" ? "Off track" : f === "at_risk" ? "At risk" : "On track"} · ${count(f)}`,
          }))}
          value={filter}
          onChange={setFilter}
        />
      </ScrollView>
      <View style={{ gap: 10 }}>
        {rows.length ? rows.map((r) => <RosterCard key={r.studentId} r={r} showAlert={false} />) : <EmptyState icon={UsersRound} title="No students here" body="Try another filter or search." />}
      </View>
    </Screen>
  );
}
