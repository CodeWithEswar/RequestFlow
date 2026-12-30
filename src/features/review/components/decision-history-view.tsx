"use client";

import Link from "next/link";
import { AppIcon } from "@/components/icons";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button, buttonVariants } from "@/components/ui/button";
import { RequestPagination } from "@/features/requests/components/request-pagination";
import { useDecisionHistory } from "@/features/review/hooks/use-review";
import { useReviewList } from "@/features/review/hooks/use-review-list";
import { ReviewSkeleton } from "./review-skeleton";
import { ReviewStatGrid } from "./review-stat-grid";
import { ReviewTable } from "./review-table";
import { ReviewToolbar } from "./review-toolbar";

export function DecisionHistoryView() {
  const { params, update, controls, summary, query, paginationControls, clearFilters, refreshSummary } = useReviewList();
  const scope = params.get("scope") === "mine" ? "mine" : "all";
  const outcome = params.get("decision");
  const decision = outcome === "Approved" || outcome === "Rejected" ? outcome : undefined;
  const filtered = Boolean(query.search || decision || scope === "mine");
  const history = useDecisionHistory({ ...query, scope, decision });
  const items = history.data?.items ?? [];
  const pagination = history.data?.pagination;

  function refresh() {
    void Promise.all([history.refetch(), refreshSummary()]);
  }

  return (
    <PageContainer className="@container space-y-4 py-4 sm:space-y-5 sm:py-6 lg:py-8">
      <PageHeader
        compactMobile
        icon={<AppIcon name="workflowHistory" size={18} />}
        title="Decision history"
        description="See who approved or rejected each request and when."
        actions={
          <Link
            href="/review"
            aria-label="Review queue"
            className={buttonVariants({ variant: "outline", className: "h-10 rounded-lg px-2.5 text-[13px] sm:h-9 sm:px-3 sm:text-sm" })}
          >
            <AppIcon name="reviewQueue" size={16} />
            <span className="sm:hidden">Queue</span>
            <span className="hidden sm:inline">Review queue</span>
          </Link>
        }
      />

      <ReviewStatGrid history summary={summary} />
      <ReviewToolbar
        {...controls}
        history
        scope={scope}
        decision={decision}
        update={update}
        isFetching={history.isFetching}
        onRefresh={refresh}
        hasActiveFilters={filtered}
      />

      {history.isError ? (
        <ErrorState
          title="Unable to load decision history"
          description="We could not retrieve recorded decisions right now."
          onRetry={refresh}
        />
      ) : history.isPending ? (
        <ReviewSkeleton history />
      ) : items.length ? (
        <ReviewTable history items={items} viewMode={controls.viewMode} />
      ) : filtered || query.page > 1 ? (
        <EmptyState
          artwork="search"
          title="No matching decisions"
          description="Try another request title, ID or creator, or clear your filters."
          action={
            <Button variant="outline" className="rounded-lg" onClick={clearFilters}>
              View all decisions
            </Button>
          }
        />
      ) : (
        <EmptyState
          artwork="review"
          title="No decisions yet"
          description="Once a reviewer approves or rejects a request, you’ll see the decision here."
          action={
            <Link href="/review" className={buttonVariants({ variant: "outline", className: "rounded-lg" })}>
              Open review queue
            </Link>
          }
        />
      )}

      {pagination && pagination.total > 0 && (
        <RequestPagination
          {...paginationControls}
          itemName="decision"
          pagination={pagination}
          isFetching={history.isFetching}
        />
      )}
    </PageContainer>
  );
}
