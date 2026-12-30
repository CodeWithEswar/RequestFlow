"use client";

import { ErrorState } from "@/components/shared/error-state";
import { DashboardStatCard } from "@/features/dashboard/components/dashboard-stat-card";
import { DashboardStatGrid } from "@/features/dashboard/components/dashboard-stat-grid";
import { DashboardEmptyState } from "@/features/dashboard/components/dashboard-empty-state";
import { RequestActivityChart } from "@/features/dashboard/components/request-activity-chart";
import { RequestDistributionChart } from "@/features/dashboard/components/request-distribution-chart";
import { WorkflowPerformance } from "@/features/dashboard/components/workflow-performance";
import { WorkflowOverview } from "@/features/dashboard/components/workflow-overview";
import { DashboardActionCenter } from "@/features/dashboard/components/dashboard-action-center";
import { RecentRequests } from "@/features/dashboard/components/recent-requests";
import { RecentActivity } from "@/features/dashboard/components/recent-activity";
import { Skeleton } from "@/components/ui/skeleton";
import { REQUEST_STATUSES } from "@/constants/request-status";
import type {
  DashboardActivityItem,
  ReviewerDashboardSummary,
} from "@/server/services/dashboard.service";
import type { DashboardAnalyticsResponse } from "@/types/dashboard";

interface ReviewerDashboardProps {
  summary: ReviewerDashboardSummary | undefined;
  summaryLoading: boolean;
  analytics: DashboardAnalyticsResponse | undefined;
  analyticsLoading: boolean;
  analyticsError: boolean;
  onRetryAnalytics: () => void;
  activity: DashboardActivityItem[] | undefined;
  activityLoading: boolean;
  activityError: boolean;
  onRetryActivity: () => void;
  referenceNow: Date;
}

export function ReviewerDashboard({
  summary,
  summaryLoading,
  analytics,
  analyticsLoading,
  analyticsError,
  onRetryAnalytics,
  activity,
  activityLoading,
  activityError,
  onRetryActivity,
  referenceNow,
}: ReviewerDashboardProps) {
  const counts = summary?.byStatus;
  const visibleTotal =
    summary?.visibleTotal ?? analytics?.currentTotals.total ?? 0;
  const pendingReview =
    summary?.pendingReview ?? analytics?.processing.pendingCount ?? 0;
  const isEmpty =
    !summaryLoading && !analyticsLoading && visibleTotal === 0;

  return (
    <div className="space-y-6">
      {/* Primary current authorized workload totals */}
      <section aria-label="Current review totals">
        <DashboardStatGrid>
          <DashboardStatCard
            title="Pending review"
            value={summaryLoading ? undefined : pendingReview}
            description="Awaiting decision"
            icon="reviewQueue"
            href="/review?status=Submitted"
            accentColorVar="var(--status-submitted)"
            comparison={analytics?.comparisons?.submitted}
            comparisonLabel="submitted"
            isLoading={summaryLoading}
          />
          <DashboardStatCard
            title="Approved"
            value={counts?.[REQUEST_STATUSES.APPROVED]}
            description="All visible approved"
            icon="approved"
            href="/review?status=Approved"
            accentColorVar="var(--status-approved)"
            isLoading={summaryLoading}
          />
          <DashboardStatCard
            title="Rejected"
            value={counts?.[REQUEST_STATUSES.REJECTED]}
            description="All visible rejected"
            icon="rejected"
            href="/review?status=Rejected"
            accentColorVar="var(--status-rejected)"
            isLoading={summaryLoading}
          />
          <DashboardStatCard
            title="Visible total"
            value={summaryLoading ? undefined : visibleTotal}
            description={
              summary
                ? `You decided ${summary.myDecisions.approved + summary.myDecisions.rejected}`
                : "Authorized queue scope"
            }
            icon="requests"
            href="/review"
            comparison={analytics?.comparisons?.decided}
            comparisonLabel="decided"
            isLoading={summaryLoading}
          />
        </DashboardStatGrid>
      </section>

      {isEmpty && <DashboardEmptyState role="Reviewer" />}

      {/* Analytics charts (partial-failure resilient) */}
      {analyticsError ? (
        <ErrorState
          title="Analytics unavailable"
          description="Your review totals loaded successfully, but historical analytics could not be retrieved."
          onRetry={onRetryAnalytics}
        />
      ) : analyticsLoading || !analytics ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Skeleton className="h-[360px] rounded-xl lg:col-span-2 motion-reduce:animate-none" />
          <Skeleton className="h-[360px] rounded-xl motion-reduce:animate-none" />
        </div>
      ) : (
        <>
          <section
            aria-label="Workflow analytics"
            className="grid grid-cols-1 gap-4 lg:grid-cols-3"
          >
            <div className="min-w-0 lg:col-span-2">
              <RequestActivityChart
                rangeLabel={analytics.dateRange.label}
                data={analytics.activitySeries}
                hasEvents={analytics.dataAvailability.hasPeriodEvents}
              />
            </div>
            <div className="min-w-0">
              <RequestDistributionChart
                role="Reviewer"
                rangeLabel={analytics.dateRange.label}
                total={analytics.statusDistribution.total}
                items={analytics.statusDistribution.items}
              />
            </div>
          </section>

          <section
            aria-label="Performance and action center"
            className="grid grid-cols-1 gap-4 lg:grid-cols-2"
          >
            <WorkflowPerformance role="Reviewer" analytics={analytics} />
            <DashboardActionCenter role="Reviewer" analytics={analytics} />
          </section>

          <WorkflowOverview
            role="Reviewer"
            counts={analytics.currentTotals.byStatus}
          />
        </>
      )}

      {/* Pending queue preview & activity */}
      <section
        aria-label="Pending review queue and activity"
        className="grid grid-cols-1 gap-4 lg:grid-cols-3"
      >
        <div className="min-w-0 lg:col-span-2">
          <RecentRequests
            role="Reviewer"
            recentRequests={[]}
            pendingQueue={analytics?.pendingQueue ?? []}
            referenceNow={referenceNow}
          />
        </div>
        <div className="min-w-0">
          <RecentActivity
            role="Reviewer"
            items={activity}
            isLoading={activityLoading}
            isError={activityError}
            onRetry={onRetryActivity}
            referenceNow={referenceNow}
          />
        </div>
      </section>
    </div>
  );
}
