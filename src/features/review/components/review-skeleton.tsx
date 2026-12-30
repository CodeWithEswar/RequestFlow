import { Skeleton } from "@/components/ui/skeleton";

export function ReviewSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading review queue"
      className="space-y-4"
    >
      <span className="sr-only">Loading review queue.</span>
      <div className="space-y-2 rounded-xl border bg-card p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-12 w-full rounded-lg motion-reduce:animate-none"
          />
        ))}
      </div>
    </div>
  );
}
