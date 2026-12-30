"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { AppIcon } from "@/components/icons";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { WorkflowActionConfirmDialog } from "@/components/workflow/workflow-action-confirm-dialog";
import { RequestPagination } from "@/features/requests/components/request-pagination";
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

  function updateParams(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
    }
    if (!("page" in updates)) {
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
  const metrics = [
    { label: "Total requests", short: "Total", count: creatorSummary?.total },
    { label: "Drafts", count: creatorSummary?.byStatus.Draft },
    { label: "Awaiting review", short: "In review", count: creatorSummary?.byStatus.Submitted },
    { label: "Approved", count: creatorSummary?.byStatus.Approved },
  ];

  return (
    <PageContainer className="@container space-y-4 py-4 sm:space-y-5 sm:py-6 lg:py-8">
      <PageHeader
        compactMobile
        icon={<AppIcon name="requests" size={18} />}
        title="My requests"
        description="Track your requests from draft to decision."
        actions={
          <Button
            type="button"
            className="h-10 rounded-lg px-2.5 text-[13px] sm:h-9 sm:px-3 sm:text-sm"
            onClick={() => setCreateOpen(true)}
          >
            <AppIcon name="createRequest" size={16} />
            New request
          </Button>
        }
      />

      <Card size="sm" className="rounded-xl py-3 sm:py-4">
        <dl className="grid grid-cols-4 divide-x">
          {metrics.map(({ label, short, count }) => (
            <div key={label} className="flex min-w-0 flex-col-reverse items-center gap-0.5 sm:gap-1">
              <dt className="text-[11px] font-medium text-muted-foreground min-[360px]:text-xs sm:text-sm">
                {short ? (
                  <>
                    <span className="sm:hidden">{short}</span>
                    <span className="hidden sm:inline">{label}</span>
                  </>
                ) : label}
              </dt>
              <dd className="text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">
                {count ?? "—"}
              </dd>
            </div>
          ))}
        </dl>
      </Card>

      <RequestToolbar
        activeStatus={status}
        summary={creatorSummary}
        onStatusChange={(nextStatus) => updateParams({ status: nextStatus })}
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSortChange={(nextSortBy, nextSortOrder) =>
          updateParams({ sortBy: nextSortBy, sortOrder: nextSortOrder })
        }
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        isFetching={requestsQuery.isFetching}
        onRefresh={() => {
          void Promise.all([requestsQuery.refetch(), summaryQuery.refetch()]);
        }}
        hasActiveFilters={Boolean(status || urlSearch)}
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

      {pagination && pagination.total > 0 && (
        <RequestPagination
          pagination={pagination}
          isFetching={requestsQuery.isFetching}
          onPageChange={(next) => updateParams({ page: String(next) })}
          onPageSizeChange={(size) => updateParams({ pageSize: String(size) })}
        />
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
