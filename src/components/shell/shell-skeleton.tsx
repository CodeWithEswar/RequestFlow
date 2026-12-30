import { Skeleton } from "@/components/ui/skeleton";

export function ShellSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading workspace"
      className="flex h-dvh w-full overflow-hidden bg-background"
    >
      <span className="sr-only">Loading workspace. Please wait.</span>

      {/* Desktop sidebar skeleton */}
      <aside
        aria-hidden="true"
        className="hidden h-dvh w-64 shrink-0 flex-col border-r bg-sidebar lg:flex"
      >
        <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-4">
          <Skeleton className="size-8 rounded-lg motion-reduce:animate-none" />
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-24 motion-reduce:animate-none" />
            <Skeleton className="h-2.5 w-28 motion-reduce:animate-none" />
          </div>
        </div>
        <div className="flex-1 space-y-2 p-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton
              key={i}
              className="h-9 w-full rounded-lg motion-reduce:animate-none"
            />
          ))}
        </div>
        <div className="space-y-2 border-t border-sidebar-border p-3">
          <Skeleton className="h-11 w-full rounded-xl motion-reduce:animate-none" />
          <Skeleton className="h-11 w-full rounded-xl motion-reduce:animate-none" />
        </div>
      </aside>

      {/* Main area skeleton */}
      <div aria-hidden="true" className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b px-4 sm:px-6">
          <Skeleton className="h-5 w-40 motion-reduce:animate-none" />
          <div className="flex items-center gap-2">
            <Skeleton className="hidden h-9 w-52 rounded-lg sm:block motion-reduce:animate-none" />
            <Skeleton className="size-9 rounded-full motion-reduce:animate-none" />
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl space-y-6">
            <Skeleton className="h-10 w-56 motion-reduce:animate-none" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="h-24 rounded-xl motion-reduce:animate-none"
                />
              ))}
            </div>
            <Skeleton className="h-64 w-full rounded-2xl motion-reduce:animate-none" />
          </div>
        </main>
      </div>
    </div>
  );
}
