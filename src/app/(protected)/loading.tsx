import { PageContainer } from "@/components/layout";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProtectedLoading() {
  return (
    <PageContainer className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48 motion-reduce:animate-none" />
        <Skeleton className="h-4 w-72 motion-reduce:animate-none" />
      </div>
      <div className="grid grid-cols-1 gap-4 min-[360px]:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton
            key={index}
            className="h-24 rounded-xl motion-reduce:animate-none"
          />
        ))}
      </div>
      <Skeleton className="h-56 w-full rounded-2xl motion-reduce:animate-none" />
    </PageContainer>
  );
}
