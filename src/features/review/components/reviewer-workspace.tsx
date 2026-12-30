"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { useDashboardSummary } from "@/features/dashboard/hooks/use-dashboard";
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
import { REQUEST_STATUSES } from "@/constants/request-status";
import { isApiClientError } from "@/lib/api/api-error";
import type { ReviewQueueItem } from "@/types/review";
import { cn } from "@/lib/utils";

const STATUS_TABS: { label: string; value: ReviewQueueStatusFilter }[] = [
  { label: "Pending review", value: "Submitted" },
  { label: "Approved", value: "Approved" },
  { label: "Rejected", value: "Rejected" },
  { label: "All visible", value: "all" },
];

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

function parsePositiveInt(raw: string | null, fallback: number, max: number) {
  const n = Number(raw);
  if (Number.isInteger(n) && n >= 1 && n <= max) return n;
  return fallback;
}

export function ReviewerWorkspace() {
  const router = useRouter();
  const pathname = usePathname() || "/review";
  const searchParams = useSearchParams();

  const status = parseStatusFilter(searchParams.get("status"));
  const urlSearch = searchParams.get("search") ?? "";
  const sort = parseSort(searchParams.get("sort"));
  const page = parsePositiveInt(searchParams.get("page"), 1, 10_000);
  const pageSize = parsePositiveInt(searchParams.get("pageSize"), 20, 50);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  if (prevUrlSearch !== urlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchInput(urlSearch);
  }

  const [confirmState, setConfirmState] = useState<{
    action: WorkflowAction;
    item: ReviewQueueItem;
  } | null>(null);

  const summaryQuery = useDashboardSummary();
  const reviewerSummary =
    summaryQuery.data?.role === "Reviewer" ? summaryQuery.data : undefined;

  const queueQuery = useReviewQueue({
    status,
    search: urlSearch || undefined,
    sort,
    page,
    pageSize,
  });

  const approveMutation = useApproveRequest();
  const rejectMutation = useRejectRequest();
  const isActionPending = approveMutation.isPending || rejectMutation.isPending;

  function updateParams(
    updates: Record<string, string | null>,
    options?: { resetPage?: boolean }
  ) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
    }
    if (options?.resetPage !== false && !("page" in updates)) {
      params.delete("page");
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlSearch) return;
    const timer = window.setTimeout(() => {
      updateParams({ search: trimmed || null });
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput, urlSearch]);

  function countForTab(value: ReviewQueueStatusFilter): number | undefined {
    if (!reviewerSummary) return undefined;
    switch (value) {
      case "Submitted":
        return reviewerSummary.pendingReview;
      case "Approved":
        return reviewerSummary.byStatus[REQUEST_STATUSES.APPROVED];
      case "Rejected":
        return reviewerSummary.byStatus[REQUEST_STATUSES.REJECTED];
      case "Cancelled":
        return reviewerSummary.byStatus[REQUEST_STATUSES.CANCELLED];
      case "all":
        return reviewerSummary.visibleTotal;
    }
  }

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

  function clearFilters() {
    setSearchInput("");
    router.replace(pathname, { scroll: false });
  }

  const data = queueQuery.data;
  const items = data?.items ?? [];
  const pagination = data?.pagination;
  const hasActiveFilters = Boolean(urlSearch || status !== "Submitted");

  return (
    <PageContainer className="space-y-6">
      <PageHeader
        icon={<AppIcon name="reviewQueue" size={18} />}
        title="Review center"
        description="Review incoming requests and manage informed decisions."
        actions={
          <Link
            href="/review/history"
            className={cn(
              buttonVariants({ variant: "outline", className: "min-h-10 gap-2 sm:min-h-9" })
            )}
          >
            <AppIcon name="workflowHistory" size={16} />
            Decision history
          </Link>
        }
      />

      <ReviewStatGrid
        summary={reviewerSummary}
        isLoading={summaryQuery.isPending}
      />

      {/* Status navigation tabs */}
      <nav
        aria-label="Filter review queue by status"
        className="flex w-full min-w-0 max-w-full gap-1.5 overflow-x-auto pb-1"
      >
        {STATUS_TABS.map((tab) => {
          const active = status === tab.value;
          const count = countForTab(tab.value);
          return (
            <button
              key={tab.value}
              type="button"
              aria-current={active ? "page" : undefined}
              aria-pressed={active}
              onClick={() => updateParams({ status: tab.value })}
              className={cn(
                "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>
              {count !== undefined && (
                <span
                  className={cn(
                    "font-mono text-xs tabular-nums",
                    active ? "opacity-85" : "text-muted-foreground"
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <ReviewToolbar
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        sort={sort}
        onSortChange={(nextSort) => updateParams({ sort: nextSort })}
        isFetching={queueQuery.isFetching}
        onRefresh={() => {
          void Promise.all([queueQuery.refetch(), summaryQuery.refetch()]);
        }}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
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
          hasSearch={Boolean(urlSearch)}
          status={status}
          onRefresh={() => {
            void Promise.all([queueQuery.refetch(), summaryQuery.refetch()]);
          }}
          onClearFilters={clearFilters}
        />
      ) : (
        <ReviewTable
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
        <div className="flex flex-col items-center justify-between gap-3 border-t pt-4 text-xs text-muted-foreground sm:flex-row">
          <p>
            Showing <span className="font-mono font-medium text-foreground">{items.length}</span>{" "}
            of <span className="font-mono font-medium text-foreground">{pagination.total}</span>{" "}
            request{pagination.total === 1 ? "" : "s"} · Page{" "}
            <span className="font-mono font-medium text-foreground">{pagination.page}</span> of{" "}
            <span className="font-mono font-medium text-foreground">{Math.max(1, pagination.totalPages)}</span>
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!pagination.hasPreviousPage || queueQuery.isFetching}
              onClick={() =>
                updateParams(
                  { page: String(Math.max(1, pagination.page - 1)) },
                  { resetPage: false }
                )
              }
              className="gap-1.5"
            >
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                size={14}
                aria-hidden="true"
              />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!pagination.hasNextPage || queueQuery.isFetching}
              onClick={() =>
                updateParams(
                  { page: String(pagination.page + 1) },
                  { resetPage: false }
                )
              }
              className="gap-1.5"
            >
              Next
              <HugeiconsIcon
                icon={ArrowRight01Icon}
                size={14}
                aria-hidden="true"
              />
            </Button>
          </div>
        </div>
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
