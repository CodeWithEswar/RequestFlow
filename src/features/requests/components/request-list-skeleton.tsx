import { Skeleton } from "@/components/ui/skeleton";

export function RequestListSkeleton({ viewMode = "table" }: { viewMode?: "table" | "grid" }) {
  if (viewMode === "grid") {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading requests"
        className="grid grid-cols-1 gap-3 @2xl:grid-cols-2 @2xl:gap-4 @min-[60rem]:grid-cols-3"
      >
        <span className="sr-only">Loading requests.</span>
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-48 rounded-2xl motion-reduce:animate-none"
          />
        ))}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading requests"
      className="space-y-2 rounded-xl border bg-card p-4"
    >
      <span className="sr-only">Loading requests.</span>
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton
          key={i}
          className="h-12 w-full rounded-lg motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}
