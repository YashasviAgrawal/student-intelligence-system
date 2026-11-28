import { router } from "expo-router";
import { LineChart as LineIcon } from "lucide-react-native";
import { useProgress } from "@/lib/queries";
import { Button, EmptyState, ErrorState, PageTitle, Screen, ScreenSkeleton } from "@/ui/core";
import { ProgressSections } from "@/features/insights/progress";

export default function Progress() {
  const q = useProgress();
  if (q.isLoading) return <ScreenSkeleton hero={false} />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  const r = q.data.report;
  return (
    <Screen onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <PageTitle title="Progress" subtitle={r ? `Are you getting closer to ${r.overall.target}%? Here's the honest picture.` : undefined} />
      {r ? (
        <ProgressSections data={q.data} />
      ) : (
        <EmptyState icon={LineIcon} title="Progress starts with your first analysis" body="Take the diagnostic or ask your mentor to add exam marks." action={<Button title="Go to tests" onPress={() => router.push("/tests")} />} />
      )}
    </Screen>
  );
}
