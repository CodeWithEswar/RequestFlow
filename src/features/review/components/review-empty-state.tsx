import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { ILLUSTRATION_ASSETS } from "@/lib/assets";
import type { ReviewQueueStatusFilter } from "@/features/review/schemas/review-query.schema";
import { cn } from "@/lib/utils";

interface ReviewEmptyStateProps {
  hasSearch: boolean;
  status: ReviewQueueStatusFilter;
  onRefresh: () => void;
  onClearFilters: () => void;
}

export function ReviewEmptyState({
  hasSearch,
  status,
  onRefresh,
  onClearFilters,
}: ReviewEmptyStateProps) {
  if (hasSearch) {
    return (
      <EmptyState
        illustration={ILLUSTRATION_ASSETS.notFound}
        title="No matching requests"
        description="No authorized requests matched your current search or filter."
        action={
          <Button type="button" variant="outline" onClick={onClearFilters}>
            Clear search & filters
          </Button>
        }
      />
    );
  }

  if (status === "Submitted") {
    return (
      <EmptyState
        illustration={ILLUSTRATION_ASSETS.emptyReview}
        title="All caught up"
        description="There are no submitted requests waiting for review right now."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button type="button" variant="outline" onClick={onRefresh}>
              Refresh queue
            </Button>
            <Link
              href="/review/history"
              className={cn(buttonVariants({ variant: "ghost" }))}
            >
              View decision history
            </Link>
          </div>
        }
      />
    );
  }

  return (
    <EmptyState
      illustration={ILLUSTRATION_ASSETS.emptyReview}
      title={
        status === "all"
          ? "No reviewable requests yet"
          : `No ${status.toLowerCase()} requests`
      }
      description="Submitted and previously reviewed requests will appear here automatically."
      action={
        <Button type="button" variant="outline" onClick={onClearFilters}>
          Show pending queue
        </Button>
      }
    />
  );
}
