import { Skeleton } from "@/components/ui/skeleton";

export function ReviewSkeleton({ history = false }: { history?: boolean }) {
  const label = history ? "Loading decision history" : "Loading review queue";
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="space-y-4"
    >
      <span className="sr-only">{label}</span>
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
