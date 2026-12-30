import { PageContainer } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";

export function DashboardSkeleton() {
  return (
    <PageContainer className="space-y-6">
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading dashboard"
        className="space-y-6"
      >
        <span className="sr-only">Loading dashboard data. Please wait.</span>

        {/* Header */}
        <div
          aria-hidden="true"
          className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="space-y-2">
            <Skeleton className="h-5 w-36 motion-reduce:animate-none" />
            <Skeleton className="h-9 w-72 max-w-full motion-reduce:animate-none" />
            <Skeleton className="h-4 w-80 max-w-full motion-reduce:animate-none" />
          </div>
          <Skeleton className="h-10 w-36 rounded-xl motion-reduce:animate-none" />
        </div>

        {/* Toolbar */}
        <Skeleton
          aria-hidden="true"
          className="h-12 w-full rounded-xl motion-reduce:animate-none"
        />

        {/* 4 Stat cards */}
        <div
          aria-hidden="true"
          className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 xl:grid-cols-4"
        >
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton
              key={index}
              className="h-32 rounded-xl motion-reduce:animate-none"
            />
          ))}
        </div>

        {/* Charts grid */}
        <div aria-hidden="true" className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Skeleton className="h-80 rounded-xl lg:col-span-2 motion-reduce:animate-none" />
          <Skeleton className="h-80 rounded-xl motion-reduce:animate-none" />
        </div>

        {/* Secondary grid */}
        <div aria-hidden="true" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-64 rounded-xl motion-reduce:animate-none" />
          <Skeleton className="h-64 rounded-xl motion-reduce:animate-none" />
        </div>
      </div>
    </PageContainer>
  );
}
