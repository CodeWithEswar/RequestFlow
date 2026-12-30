import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import type { ReviewQueueStatusFilter } from "@/features/review/schemas/review-query.schema";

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
        artwork="search"
        title="No matching requests"
        description="Try another title, request ID or creator."
        action={
          <Button type="button" variant="outline" className="rounded-lg" onClick={onClearFilters}>
            Clear search & filters
          </Button>
        }
      />
    );
  }

  if (status === "Submitted") {
    return (
      <EmptyState
        artwork="review"
        title="All caught up"
        description="New submissions will appear here for review."
        action={
          <Button type="button" variant="outline" className="rounded-lg" onClick={onRefresh}>
            Refresh queue
          </Button>
        }
      />
    );
  }

  return (
    <EmptyState
      artwork="review"
      title={
        status === "all"
          ? "No reviewable requests yet"
          : `No ${status.toLowerCase()} requests`
      }
      description="Submitted and previously reviewed requests will appear here automatically."
      action={
        <Button type="button" variant="outline" className="rounded-lg" onClick={onClearFilters}>
          Show pending queue
        </Button>
      }
    />
  );
}
