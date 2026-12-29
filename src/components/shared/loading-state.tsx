import { Skeleton } from "@/components/ui/skeleton";

interface LoadingStateProps {
  count?: number;
}

export function LoadingState({ count = 3 }: LoadingStateProps) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading requests">
      <span className="sr-only">Loading requests. Please wait.</span>

      <div
        aria-hidden="true"
        className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
      >
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className="space-y-4 rounded-xl border p-5">
            <div className="flex justify-between gap-4">
              <Skeleton className="h-4 w-20 motion-reduce:animate-none" />
              <Skeleton className="h-6 w-24 rounded-full motion-reduce:animate-none" />
            </div>

            <Skeleton className="h-5 w-3/4 motion-reduce:animate-none" />
            <Skeleton className="h-4 w-full motion-reduce:animate-none" />
            <Skeleton className="h-4 w-2/3 motion-reduce:animate-none" />

            <div className="flex justify-end border-t pt-4">
              <Skeleton className="h-9 w-28 motion-reduce:animate-none" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
