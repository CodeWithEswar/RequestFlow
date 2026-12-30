"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { WorkflowActionConfirmDialog } from "@/components/workflow/workflow-action-confirm-dialog";
import { RequestStatusTabs } from "@/features/requests/components/request-status-tabs";
import { RequestToolbar } from "@/features/requests/components/request-toolbar";
import { RequestTable } from "@/features/requests/components/request-table";
import { RequestGrid } from "@/features/requests/components/request-grid";
import { RequestEmptyState } from "@/features/requests/components/request-empty-state";
import { RequestListSkeleton } from "@/features/requests/components/request-list-skeleton";
import { CreateRequestDrawer } from "@/features/requests/components/create-request-drawer";
import { EditRequestDrawer } from "@/features/requests/components/edit-request-drawer";
import {
  useCancelRequest,
  useRequests,
  useSubmitRequest,
} from "@/features/requests/hooks/use-requests";
import { useDashboardSummary } from "@/features/dashboard/hooks/use-dashboard";
import { useRequestsViewMode } from "@/hooks/use-requests-view";
import { isApiClientError } from "@/lib/api/api-error";
import {
  REQUEST_STATUSES,
  type RequestStatus,
} from "@/constants/request-status";
import {
  WORKFLOW_ACTIONS,
  type WorkflowAction,
} from "@/constants/workflow-actions";
import {
  REQUEST_SORT_FIELDS,
  SORT_ORDERS,
  type RequestSortField,
  type SortOrder,
} from "@/schemas/request-query.schema";
import type { SerializedRequest } from "@/types/request";

const VALID_STATUSES: readonly string[] = Object.values(REQUEST_STATUSES);

function parseStatus(raw: string | null): RequestStatus | null {
  if (raw && VALID_STATUSES.includes(raw)) {
    return raw as RequestStatus;
  }
  return null;
}

function parseSortBy(raw: string | null): RequestSortField {
  if (raw && (REQUEST_SORT_FIELDS as readonly string[]).includes(raw)) {
    return raw as RequestSortField;
  }
  return "createdAt";
}

function parseSortOrder(raw: string | null): SortOrder {
  if (raw && (SORT_ORDERS as readonly string[]).includes(raw)) {
    return raw as SortOrder;
  }
  return "desc";
}

function parsePositiveInt(raw: string | null, fallback: number, max: number) {
  const parsed = Number(raw);
  if (Number.isInteger(parsed) && parsed >= 1 && parsed <= max) return parsed;
  return fallback;
}

export function CreatorWorkspace() {
  const router = useRouter();
  const pathname = usePathname() || "/requests";
  const searchParams = useSearchParams();
  const { viewMode, setViewMode } = useRequestsViewMode();

  const status = parseStatus(searchParams.get("status"));
  const urlSearch = searchParams.get("search") ?? "";
  const sortBy = parseSortBy(searchParams.get("sortBy"));
  const sortOrder = parseSortOrder(searchParams.get("sortOrder"));
  const page = parsePositiveInt(searchParams.get("page"), 1, 10_000);
  const pageSize = parsePositiveInt(searchParams.get("pageSize"), 20, 50);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  if (prevUrlSearch !== urlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchInput(urlSearch);
  }

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<SerializedRequest | null>(null);
  const [confirmState, setConfirmState] = useState<{
    action: WorkflowAction;
    request: SerializedRequest;
  } | null>(null);

  const summaryQuery = useDashboardSummary();
  const creatorSummary =
    summaryQuery.data?.role === "Creator" ? summaryQuery.data : undefined;

  const requestsQuery = useRequests({
    status: status ?? undefined,
    search: urlSearch || undefined,
    sortBy,
    sortOrder,
    page,
    pageSize,
  });

  const submitMutation = useSubmitRequest();
  const cancelMutation = useCancelRequest();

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

  // Debounce search input updates into the URL (keeps back/forward & refresh in sync)
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === urlSearch) return;
    const timer = window.setTimeout(() => {
      updateParams({ search: trimmed || null });
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput, urlSearch]);

  const isActionPending = submitMutation.isPending || cancelMutation.isPending;

  async function handleConfirmAction() {
    if (!confirmState || isActionPending) return;
    const { action, request } = confirmState;
    try {
      if (action === WORKFLOW_ACTIONS.SUBMIT) {
        await submitMutation.mutateAsync(request.id);
        toast.success("Request submitted", {
          description: `"${request.title}" is now awaiting review.`,
        });
      } else if (action === WORKFLOW_ACTIONS.CANCEL) {
        await cancelMutation.mutateAsync(request.id);
        toast.success("Request cancelled", {
          description: `"${request.title}" has been cancelled.`,
        });
      }
      setConfirmState(null);
    } catch (error) {
      toast.error("Action failed", {
        description: isApiClientError(error)
          ? error.message
          : "Unable to complete the request action.",
      });
      setConfirmState(null);
    }
  }

  function clearFilters() {
    setSearchInput("");
    router.replace(pathname, { scroll: false });
  }

  const data = requestsQuery.data;
  const items = data?.items ?? [];
  const pagination = data?.pagination;
  const hasActiveFilters = Boolean(status || urlSearch);

  return (
    <PageContainer className="space-y-6">
      <PageHeader
        icon={<AppIcon name="requests" size={18} />}
        title="My requests"
        description="Create, manage, submit, and track your approval requests."
        actions={
          <Button
            type="button"
            className="min-h-11 gap-2 sm:min-h-9"
            onClick={() => setCreateOpen(true)}
          >
            <AppIcon name="createRequest" size={16} />
            New request
          </Button>
        }
      />

      {/* Compact Creator summary strip reusing shared dashboard summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border bg-card px-4 py-3">
          <p className="text-xs text-muted-foreground">Total requests</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {creatorSummary ? creatorSummary.total : "—"}
          </p>
        </div>
        <div className="rounded-xl border bg-card px-4 py-3">
          <p className="text-xs text-muted-foreground">Drafts</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {creatorSummary
              ? creatorSummary.byStatus[REQUEST_STATUSES.DRAFT]
              : "—"}
          </p>
        </div>
        <div className="rounded-xl border bg-card px-4 py-3">
          <p className="text-xs text-muted-foreground">Awaiting review</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {creatorSummary
              ? creatorSummary.byStatus[REQUEST_STATUSES.SUBMITTED]
              : "—"}
          </p>
        </div>
        <div className="rounded-xl border bg-card px-4 py-3">
          <p className="text-xs text-muted-foreground">Approved</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {creatorSummary
              ? creatorSummary.byStatus[REQUEST_STATUSES.APPROVED]
              : "—"}
          </p>
        </div>
      </div>

      <RequestStatusTabs
        activeStatus={status}
        summary={creatorSummary}
        onStatusChange={(nextStatus) =>
          updateParams({ status: nextStatus })
        }
      />

      <RequestToolbar
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSortChange={(nextSortBy, nextSortOrder) =>
          updateParams({ sortBy: nextSortBy, sortOrder: nextSortOrder })
        }
        pageSize={pageSize}
        onPageSizeChange={(nextSize) =>
          updateParams({ pageSize: String(nextSize) })
        }
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        isFetching={requestsQuery.isFetching}
        onRefresh={() => {
          void Promise.all([requestsQuery.refetch(), summaryQuery.refetch()]);
        }}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
      />

      {requestsQuery.isError ? (
        <ErrorState
          title="Unable to load requests"
          description="We could not retrieve your requests right now. Please try again."
          onRetry={() => {
            void requestsQuery.refetch();
          }}
        />
      ) : requestsQuery.isPending ? (
        <RequestListSkeleton viewMode={viewMode} />
      ) : items.length === 0 ? (
        <RequestEmptyState
          hasSearch={Boolean(urlSearch)}
          activeStatus={status}
          onCreate={() => setCreateOpen(true)}
          onClearFilters={clearFilters}
        />
      ) : viewMode === "grid" ? (
        <RequestGrid
          items={items}
          onEdit={setEditTarget}
          onSubmit={(req) =>
            setConfirmState({ action: WORKFLOW_ACTIONS.SUBMIT, request: req })
          }
          onCancel={(req) =>
            setConfirmState({ action: WORKFLOW_ACTIONS.CANCEL, request: req })
          }
        />
      ) : (
        <RequestTable
          items={items}
          onEdit={setEditTarget}
          onSubmit={(req) =>
            setConfirmState({ action: WORKFLOW_ACTIONS.SUBMIT, request: req })
          }
          onCancel={(req) =>
            setConfirmState({ action: WORKFLOW_ACTIONS.CANCEL, request: req })
          }
        />
      )}

      {/* Server-side pagination footer */}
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
              disabled={!pagination.hasPreviousPage || requestsQuery.isFetching}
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
              disabled={!pagination.hasNextPage || requestsQuery.isFetching}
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

      <CreateRequestDrawer
        open={createOpen}
        onOpenChange={setCreateOpen}
      />

      <EditRequestDrawer
        request={editTarget}
        open={Boolean(editTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setEditTarget(null);
        }}
      />

      <WorkflowActionConfirmDialog
        action={confirmState?.action ?? null}
        open={Boolean(confirmState)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isActionPending) setConfirmState(null);
        }}
        isPending={isActionPending}
        onConfirm={() => {
          void handleConfirmAction();
        }}
      />
    </PageContainer>
  );
}
