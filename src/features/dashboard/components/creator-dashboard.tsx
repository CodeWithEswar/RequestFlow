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
  CreatorDashboardSummary,
  DashboardActivityItem,
} from "@/server/services/dashboard.service";
import type { DashboardAnalyticsResponse } from "@/types/dashboard";

interface CreatorDashboardProps {
  summary: CreatorDashboardSummary | undefined;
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

export function CreatorDashboard({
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
}: CreatorDashboardProps) {
  const counts = summary?.byStatus ?? analytics?.currentTotals.byStatus;
  const total = summary?.total ?? analytics?.currentTotals.total ?? 0;
  const isEmpty = !summaryLoading && !analyticsLoading && total === 0;

  return (
    <div className="space-y-6">
      {/* Primary current workload totals */}
      <section aria-label="Current request totals">
        <DashboardStatGrid>
          <DashboardStatCard
            title="Total requests"
            value={summaryLoading ? undefined : total}
            description="All owned requests"
            icon="requests"
            href="/requests"
            comparison={analytics?.comparisons?.created}
            comparisonLabel="created"
            isLoading={summaryLoading}
          />
          <DashboardStatCard
            title="Drafts"
            value={counts?.[REQUEST_STATUSES.DRAFT]}
            description="Ready to submit"
            icon="drafts"
            href="/requests?status=Draft"
            accentColorVar="var(--status-draft)"
            isLoading={summaryLoading}
          />
          <DashboardStatCard
            title="Awaiting review"
            value={counts?.[REQUEST_STATUSES.SUBMITTED]}
            description="Submitted requests"
            icon="submitted"
            href="/requests?status=Submitted"
            accentColorVar="var(--status-submitted)"
            comparison={analytics?.comparisons?.submitted}
            comparisonLabel="submitted"
            isLoading={summaryLoading}
          />
          <DashboardStatCard
            title="Approved"
            value={counts?.[REQUEST_STATUSES.APPROVED]}
            description="Successfully resolved"
            icon="approved"
            href="/requests?status=Approved"
            accentColorVar="var(--status-approved)"
            isLoading={summaryLoading}
          />
        </DashboardStatGrid>
      </section>

      {isEmpty && <DashboardEmptyState role="Creator" />}

      {/* Analytics charts (partial-failure resilient) */}
      {analyticsError ? (
        <ErrorState
          title="Analytics unavailable"
          description="Your current totals loaded successfully, but historical analytics could not be retrieved."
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
                role="Creator"
                rangeLabel={analytics.dateRange.label}
                total={analytics.statusDistribution.total}
                items={analytics.statusDistribution.items}
              />
            </div>
          </section>

          <section
            aria-label="Performance and workflow lifecycle"
            className="grid grid-cols-1 gap-4 lg:grid-cols-2"
          >
            <WorkflowPerformance role="Creator" analytics={analytics} />
            <DashboardActionCenter role="Creator" analytics={analytics} />
          </section>

          <WorkflowOverview
            role="Creator"
            counts={analytics.currentTotals.byStatus}
          />
        </>
      )}

      {/* Recent requests & activity */}
      <section
        aria-label="Recent requests and activity"
        className="grid grid-cols-1 gap-4 lg:grid-cols-3"
      >
        <div className="min-w-0 lg:col-span-2">
          <RecentRequests
            role="Creator"
            recentRequests={analytics?.recentRequests ?? []}
            pendingQueue={[]}
            referenceNow={referenceNow}
          />
        </div>
        <div className="min-w-0">
          <RecentActivity
            role="Creator"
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
