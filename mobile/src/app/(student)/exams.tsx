import { useExams } from "@/lib/queries";
import { ErrorState, Screen, ScreenSkeleton, StackHeader } from "@/ui/core";
import { T } from "@/ui/Text";
import { ExamList } from "@/features/insights/exams";

export default function Exams() {
  const q = useExams();
  if (q.isLoading) return <ScreenSkeleton hero={false} />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  return (
    <Screen tabBar={false} header={<StackHeader title="Exam history" />} onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      <T variant="callout" tone="muted">
        School exams your mentor or school has recorded. Each new exam updates your analysis.
      </T>
      <ExamList exams={q.data} />
    </Screen>
  );
}
