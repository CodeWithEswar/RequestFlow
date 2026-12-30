"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { RequestPagination } from "@/features/requests/components/request-pagination";
import { useReviewList } from "@/features/review/hooks/use-review-list";
import { AppIcon } from "@/components/icons";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { buttonVariants } from "@/components/ui/button";
import { WorkflowActionConfirmDialog } from "@/components/workflow/workflow-action-confirm-dialog";
import { ReviewStatGrid } from "@/features/review/components/review-stat-grid";
import { ReviewToolbar } from "@/features/review/components/review-toolbar";
import { ReviewTable } from "@/features/review/components/review-table";
import { ReviewEmptyState } from "@/features/review/components/review-empty-state";
import { ReviewSkeleton } from "@/features/review/components/review-skeleton";
import { useReviewQueue } from "@/features/review/hooks/use-review";
import {
  useApproveRequest,
  useRejectRequest,
} from "@/features/requests/hooks/use-requests";
import {
  REVIEW_QUEUE_STATUS_FILTERS,
  REVIEW_SORT_OPTIONS,
  type ReviewQueueStatusFilter,
  type ReviewSortOption,
} from "@/features/review/schemas/review-query.schema";
import {
  WORKFLOW_ACTIONS,
  type WorkflowAction,
} from "@/constants/workflow-actions";
import { isApiClientError } from "@/lib/api/api-error";
import type { ReviewQueueItem } from "@/types/review";

function parseStatusFilter(raw: string | null): ReviewQueueStatusFilter {
  if (raw && (REVIEW_QUEUE_STATUS_FILTERS as readonly string[]).includes(raw)) {
    return raw as ReviewQueueStatusFilter;
  }
  return "Submitted";
}

function parseSort(raw: string | null): ReviewSortOption {
  if (raw && (REVIEW_SORT_OPTIONS as readonly string[]).includes(raw)) {
    return raw as ReviewSortOption;
  }
  return "oldestSubmitted";
}

export function ReviewerWorkspace() {
  const { params, update, controls, summary, query, paginationControls, clearFilters, refreshSummary } = useReviewList();
  const status = parseStatusFilter(params.get("status"));
  const sort = parseSort(params.get("sort"));

  const [confirmState, setConfirmState] = useState<{
    action: WorkflowAction;
    item: ReviewQueueItem;
  } | null>(null);

  const queueQuery = useReviewQueue({ ...query, status, sort });
  function refresh() {
    void Promise.all([queueQuery.refetch(), refreshSummary()]);
  }

  const approveMutation = useApproveRequest();
  const rejectMutation = useRejectRequest();
  const isActionPending = approveMutation.isPending || rejectMutation.isPending;

  async function handleConfirmDecision() {
    if (!confirmState || isActionPending) return;
    const { action, item } = confirmState;
    try {
      if (action === WORKFLOW_ACTIONS.APPROVE) {
        await approveMutation.mutateAsync(item.id);
        toast.success("Request approved", {
          description: `"${item.title}" has been approved.`,
        });
      } else if (action === WORKFLOW_ACTIONS.REJECT) {
        await rejectMutation.mutateAsync(item.id);
        toast.success("Request rejected", {
          description: `"${item.title}" has been rejected.`,
        });
      }
      setConfirmState(null);
    } catch (error) {
      toast.error(
        isApiClientError(error) && error.isConflict
          ? "Request already resolved"
          : "Decision failed",
        {
          description: isApiClientError(error)
            ? error.message
            : "Unable to record your decision right now.",
        }
      );
      setConfirmState(null);
    }
  }

  const items = queueQuery.data?.items ?? [];
  const pagination = queueQuery.data?.pagination;

  return (
    <PageContainer className="@container space-y-4 py-4 sm:space-y-5 sm:py-6 lg:py-8">
      <PageHeader
        compactMobile
        icon={<AppIcon name="reviewQueue" size={18} />}
        title="Review center"
        description="Review submitted requests and track decisions."
        actions={
          <Link
            href="/review/history"
            aria-label="Decision history"
            className={buttonVariants({ variant: "outline", className: "h-10 rounded-lg px-2.5 text-[13px] sm:h-9 sm:px-3 sm:text-sm" })}
          >
            <AppIcon name="workflowHistory" size={16} />
            <span className="sm:hidden">History</span>
            <span className="hidden sm:inline">Decision history</span>
          </Link>
        }
      />

      <ReviewStatGrid summary={summary} />
      <ReviewToolbar
        {...controls}
        status={status}
        summary={summary}
        sort={sort}
        update={update}
        isFetching={queueQuery.isFetching}
        onRefresh={refresh}
        hasActiveFilters={Boolean(query.search || status !== "Submitted" || sort !== "oldestSubmitted")}
      />

      {queueQuery.isError ? (
        <ErrorState
          title="Unable to load review queue"
          description="We could not retrieve authorized requests right now. Please try again."
          onRetry={() => {
            void queueQuery.refetch();
          }}
        />
      ) : queueQuery.isPending ? (
        <ReviewSkeleton />
      ) : items.length === 0 ? (
        <ReviewEmptyState
          hasSearch={Boolean(query.search)}
          status={status}
          onRefresh={refresh}
          onClearFilters={clearFilters}
        />
      ) : (
        <ReviewTable
          viewMode={controls.viewMode}
          items={items}
          onApprove={(item) =>
            setConfirmState({ action: WORKFLOW_ACTIONS.APPROVE, item })
          }
          onReject={(item) =>
            setConfirmState({ action: WORKFLOW_ACTIONS.REJECT, item })
          }
        />
      )}

      {pagination && pagination.total > 0 && (
        <RequestPagination
          {...paginationControls}
          pagination={pagination}
          isFetching={queueQuery.isFetching}
        />
      )}

      <WorkflowActionConfirmDialog
        action={confirmState?.action ?? null}
        open={Boolean(confirmState)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isActionPending) setConfirmState(null);
        }}
        isPending={isActionPending}
        onConfirm={() => {
          void handleConfirmDecision();
        }}
      />
    </PageContainer>
  );
}
