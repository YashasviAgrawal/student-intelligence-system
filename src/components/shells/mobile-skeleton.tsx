import { Skeleton } from "@/components/ui/primitives";

export function MobilePageSkeleton({ hero = true }: { hero?: boolean }) {
  return (
    <div className="animate-fade-in px-5 pt-6">
      <div className="mb-6 flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-7 w-44" />
        </div>
        <Skeleton className="size-10 rounded-full" />
      </div>
      {hero && <Skeleton className="mb-5 h-56 rounded-[26px]" />}
      <div className="space-y-3">
        <Skeleton className="h-20 rounded-[20px]" />
        <Skeleton className="h-20 rounded-[20px]" />
        <Skeleton className="h-20 rounded-[20px]" />
      </div>
    </div>
  );
}
