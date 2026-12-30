import { PageContainer } from "@/components/layout";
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
        className="hidden h-full w-[clamp(224px,19vw,256px)] shrink-0 flex-col border-r border-sidebar-border bg-sidebar lg:flex"
      >
        <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-3.5">
          <Skeleton className="size-8 rounded-lg motion-reduce:animate-none" />
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-24 motion-reduce:animate-none" />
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
        <div className="rf-sidebar-footer space-y-1.5 border-t border-sidebar-border">
          <Skeleton className="h-11 w-full rounded-xl motion-reduce:animate-none" />
          <Skeleton className="h-11 w-full rounded-xl motion-reduce:animate-none" />
        </div>
      </aside>

      {/* Main area skeleton */}
      <div aria-hidden="true" className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b px-3 sm:px-5">
          <Skeleton className="h-5 w-40 motion-reduce:animate-none" />
          <div className="flex items-center gap-2">
            <Skeleton className="hidden h-9 w-52 rounded-lg sm:block motion-reduce:animate-none" />
            <Skeleton className="size-9 rounded-full motion-reduce:animate-none" />
          </div>
        </header>

        <main className="rf-shell-scroll min-h-0 flex-1 overflow-y-auto">
          <PageContainer className="space-y-6">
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
          </PageContainer>
        </main>
      </div>
    </div>
  );
}
