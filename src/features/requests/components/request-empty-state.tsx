import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { ILLUSTRATION_ASSETS } from "@/lib/assets";
import type { RequestStatus } from "@/constants/request-status";

interface RequestEmptyStateProps {
  hasSearch: boolean;
  activeStatus: RequestStatus | null;
  onCreate: () => void;
  onClearFilters: () => void;
}

export function RequestEmptyState({
  hasSearch,
  activeStatus,
  onCreate,
  onClearFilters,
}: RequestEmptyStateProps) {
  if (hasSearch) {
    return (
      <EmptyState
        illustration={ILLUSTRATION_ASSETS.notFound}
        title="No matching requests"
        description="No requests matched your current search or filter criteria."
        action={
          <Button type="button" variant="outline" onClick={onClearFilters}>
            Clear search & filters
          </Button>
        }
      />
    );
  }

  if (activeStatus) {
    return (
      <EmptyState
        illustration={ILLUSTRATION_ASSETS.emptyRequests}
        title={`No ${activeStatus.toLowerCase()} requests`}
        description={`You currently have no requests in ${activeStatus} status.`}
        action={
          <Button type="button" variant="outline" onClick={onClearFilters}>
            View all requests
          </Button>
        }
      />
    );
  }

  return (
    <EmptyState
      illustration={ILLUSTRATION_ASSETS.emptyRequests}
      title="Create your first request"
      description="Start by saving a draft request. You can review, edit, and submit it whenever it's ready."
      action={
        <Button type="button" onClick={onCreate}>
          New request
        </Button>
      }
    />
  );
}
