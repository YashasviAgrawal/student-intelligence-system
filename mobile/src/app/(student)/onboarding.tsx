import { useOnboarding } from "@/lib/queries";
import { ErrorState, ScreenSkeleton } from "@/ui/core";
import { Wizard } from "@/features/onboarding/Wizard";

export default function Onboarding() {
  const q = useOnboarding();
  if (q.isLoading) return <ScreenSkeleton />;
  if (!q.data) return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  return <Wizard init={q.data} />;
}
