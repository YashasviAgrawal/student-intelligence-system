import { useQuery } from "@tanstack/react-query";
import { Redirect, useLocalSearchParams } from "expo-router";
import { startAttempt } from "@/lib/queries";
import { ApiError } from "@/lib/api";
import { ErrorState, ScreenSkeleton } from "@/ui/core";
import { TestPlayer } from "@/features/tests/TestPlayer";

/** Starts (or resumes) the attempt, then hands over to the player. */
export default function TakeTest() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useQuery({ queryKey: ["student", "take", id], queryFn: () => startAttempt(id), gcTime: 0, staleTime: Infinity, retry: false });
  if (q.isLoading) return <ScreenSkeleton hero={false} />;
  if (q.error instanceof ApiError && q.error.status === 409) return <Redirect href={`/test/${id}/result`} />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  return <TestPlayer data={q.data} />;
}
