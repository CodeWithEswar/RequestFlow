import { Skeleton } from "@/components/ui/skeleton";
import { PageContainer } from "@/components/layout/page-container";
import { LoadingState } from "@/components/shared/loading-state";

export default function Loading() {
  return (
    <PageContainer>
      <div className="space-y-8">
        <div className="space-y-3">
          <Skeleton className="h-8 w-48 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <LoadingState count={3} />
      </div>
    </PageContainer>
  );
}
