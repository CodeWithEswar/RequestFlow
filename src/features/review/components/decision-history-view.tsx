"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  Loading03Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDecisionHistory } from "@/features/review/hooks/use-review";
import { formatDuration } from "@/features/dashboard/utils/analytics-calculations";
import { ILLUSTRATION_ASSETS } from "@/lib/assets";
import type {
  ReviewDecision,
  ReviewHistoryScope,
} from "@/features/review/schemas/review-query.schema";
import { cn } from "@/lib/utils";

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function DecisionHistoryView() {
  const router = useRouter();
  const pathname = usePathname() || "/review/history";
  const searchParams = useSearchParams();

  const scope: ReviewHistoryScope =
    searchParams.get("scope") === "mine" ? "mine" : "all";
  const decisionParam = searchParams.get("decision");
  const decision: ReviewDecision | undefined =
    decisionParam === "Approved" || decisionParam === "Rejected"
      ? decisionParam
      : undefined;
  const urlSearch = searchParams.get("search") ?? "";
  const pageRaw = Number(searchParams.get("page"));
  const page = Number.isInteger(pageRaw) && pageRaw >= 1 ? pageRaw : 1;

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [prevUrlSearch, setPrevUrlSearch] = useState(urlSearch);
  if (prevUrlSearch !== urlSearch) {
    setPrevUrlSearch(urlSearch);
    setSearchInput(urlSearch);
  }

  const historyQuery = useDecisionHistory({
    scope,
    decision,
    search: urlSearch || undefined,
    page,
    pageSize: 20,
  });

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

  const data = historyQuery.data;
  const items = data?.items ?? [];
  const pagination = data?.pagination;

  return (
    <PageContainer className="space-y-6">
      <PageHeader
        icon={<AppIcon name="workflowHistory" size={18} />}
        title="Decision history"
        description="Audit log of recorded approval and rejection events in this workspace."
        actions={
          <Link
            href="/review"
            className={cn(
              buttonVariants({ variant: "outline", className: "min-h-10 gap-2 sm:min-h-9" })
            )}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={15} aria-hidden="true" />
            Review queue
          </Link>
        }
      />

      {/* Filter toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border bg-card/60 p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Decision scope"
            className="inline-flex rounded-lg border bg-background p-0.5"
          >
            <button
              type="button"
              aria-pressed={scope === "all"}
              onClick={() => updateParams({ scope: "all" })}
              className={cn(
                "min-h-8 rounded-md px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                scope === "all"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              All decisions
            </button>
            <button
              type="button"
              aria-pressed={scope === "mine"}
              onClick={() => updateParams({ scope: "mine" })}
              className={cn(
                "min-h-8 rounded-md px-3 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                scope === "mine"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              My decisions
            </button>
          </div>

          <div
            role="group"
            aria-label="Filter by outcome"
            className="inline-flex rounded-lg border bg-background p-0.5"
          >
            {(
              [
                { label: "All", value: null },
                { label: "Approved", value: "Approved" },
                { label: "Rejected", value: "Rejected" },
              ] as const
            ).map((opt) => {
              const active = (decision ?? null) === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateParams({ decision: opt.value })}
                  className={cn(
                    "min-h-8 rounded-md px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1 sm:w-68 sm:flex-none">
            <HugeiconsIcon
              icon={Search01Icon}
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search title, ID, or creator..."
              aria-label="Search decision history"
              className="min-h-9 bg-background pl-9 pr-8 text-sm"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={13} aria-hidden="true" />
              </button>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            disabled={historyQuery.isFetching}
            onClick={() => {
              void historyQuery.refetch();
            }}
            aria-label="Refresh decision history"
          >
            <HugeiconsIcon
              icon={Loading03Icon}
              size={15}
              className={cn(
                historyQuery.isFetching && "animate-spin motion-reduce:animate-none"
              )}
              aria-hidden="true"
            />
          </Button>
        </div>
      </div>

      {historyQuery.isError ? (
        <ErrorState
          title="Unable to load decision history"
          description="We could not retrieve recorded decisions right now."
          onRetry={() => {
            void historyQuery.refetch();
          }}
        />
      ) : historyQuery.isPending ? (
        <div className="space-y-2 rounded-xl border bg-card p-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg motion-reduce:animate-none" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          illustration={ILLUSTRATION_ASSETS.emptyActivity}
          title={
            scope === "mine" ? "No personal decisions yet" : "No decisions recorded"
          }
          description="Approval and rejection events matching your filter will appear here chronologically."
          action={
            <Link
              href="/review"
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              Open review queue
            </Link>
          }
        />
      ) : (
        <div className="w-full min-w-0 overflow-hidden rounded-xl border bg-card">
          {/* Mobile stacked rows */}
          <ul className="divide-y md:hidden">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/review/${encodeURIComponent(item.requestId)}`}
                  className="block space-y-2 p-4 transition-colors hover:bg-muted/30"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge status={item.decision} />
                    <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                      {formatDuration(item.processingTimeMs)}
                    </span>
                  </div>
                  <p className="truncate text-sm font-medium text-foreground">
                    {item.requestTitle}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    By {item.actor.name} · Creator: {item.creatorName}
                  </p>
                  <time
                    dateTime={item.occurredAt}
                    className="block font-mono text-[11px] text-muted-foreground"
                  >
                    {formatDateTime(item.occurredAt)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>

          {/* Desktop semantic table */}
          <div className="hidden w-full min-w-0 overflow-x-auto md:block">
            <table className="w-full min-w-[740px] border-collapse text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-left text-xs font-medium text-muted-foreground">
                  <th scope="col" className="px-4 py-3 font-medium">
                    Request
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Creator
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Decision
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Reviewer
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Turnaround
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Decided at
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="max-w-xs px-4 py-3.5">
                      <Link
                        href={`/review/${encodeURIComponent(item.requestId)}`}
                        className="group block min-w-0 rounded outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="block truncate font-medium text-foreground group-hover:underline">
                          {item.requestTitle}
                        </span>
                        <span className="block truncate font-mono text-[11px] text-muted-foreground">
                          {item.requestId}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-foreground">
                      {item.creatorName}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={item.decision} />
                    </td>
                    <td className="px-4 py-3.5 text-sm text-foreground">
                      {item.actor.name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs tabular-nums text-muted-foreground">
                      {formatDuration(item.processingTimeMs)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-muted-foreground">
                      <time dateTime={item.occurredAt}>
                        {formatDateTime(item.occurredAt)}
                      </time>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {pagination && pagination.total > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t pt-4 text-xs text-muted-foreground sm:flex-row">
          <p>
            Showing <span className="font-mono font-medium text-foreground">{items.length}</span>{" "}
            of <span className="font-mono font-medium text-foreground">{pagination.total}</span>{" "}
            decision{pagination.total === 1 ? "" : "s"} · Page{" "}
            <span className="font-mono font-medium text-foreground">{pagination.page}</span> of{" "}
            <span className="font-mono font-medium text-foreground">{Math.max(1, pagination.totalPages)}</span>
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!pagination.hasPreviousPage || historyQuery.isFetching}
              onClick={() =>
                updateParams(
                  { page: String(Math.max(1, pagination.page - 1)) },
                  { resetPage: false }
                )
              }
              className="gap-1.5"
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} size={14} aria-hidden="true" />
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!pagination.hasNextPage || historyQuery.isFetching}
              onClick={() =>
                updateParams(
                  { page: String(pagination.page + 1) },
                  { resetPage: false }
                )
              }
              className="gap-1.5"
            >
              Next
              <HugeiconsIcon icon={ArrowRight01Icon} size={14} aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
