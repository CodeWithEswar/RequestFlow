"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PageContainer } from "@/components/layout";
import { ErrorState } from "@/components/shared/error-state";
import { DashboardHeader } from "@/features/dashboard/components/dashboard-header";
import { DashboardToolbar } from "@/features/dashboard/components/dashboard-toolbar";
import { CreatorDashboard } from "@/features/dashboard/components/creator-dashboard";
import { ReviewerDashboard } from "@/features/dashboard/components/reviewer-dashboard";
import {
  useDashboardActivity,
  useDashboardAnalytics,
  useDashboardSummary,
} from "@/features/dashboard/hooks/use-dashboard";
import { USER_ROLES, type UserRole } from "@/constants/roles";
import { DASHBOARD_RANGES, type DashboardRange } from "@/types/dashboard";
import type { WorkspaceType } from "@/types/workspace";

interface DashboardViewProps {
  userName: string;
  role: UserRole;
  workspace: WorkspaceType;
}

function parseRangeParam(value: string | null): DashboardRange {
  if (value && (DASHBOARD_RANGES as readonly string[]).includes(value)) {
    return value as DashboardRange;
  }
  return "30d";
}

export function DashboardView({
  userName,
  role,
  workspace,
}: DashboardViewProps) {
  const router = useRouter();
  const pathname = usePathname() || "/dashboard";
  const searchParams = useSearchParams();
  const range = parseRangeParam(searchParams.get("range"));

  const summaryQuery = useDashboardSummary();
  const analyticsQuery = useDashboardAnalytics({ range });
  const activityQuery = useDashboardActivity(6);

  const isRefreshing =
    summaryQuery.isFetching ||
    analyticsQuery.isFetching ||
    activityQuery.isFetching;

  const generatedAt = analyticsQuery.data?.generatedAt;
  const referenceNow = useMemo(
    () => (generatedAt ? new Date(generatedAt) : new Date(0)),
    [generatedAt]
  );

  function handleRangeChange(nextRange: DashboardRange) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("range", nextRange);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  function handleRefresh() {
    if (isRefreshing) return;
    void Promise.all([
      summaryQuery.refetch(),
      analyticsQuery.refetch(),
      activityQuery.refetch(),
    ]);
  }

  const allFailed =
    summaryQuery.isError && analyticsQuery.isError && activityQuery.isError;

  return (
    <PageContainer className="space-y-6">
      <DashboardHeader
        userName={userName}
        role={role}
        workspace={workspace}
      />

      <DashboardToolbar
        range={range}
        onRangeChange={handleRangeChange}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        lastUpdatedAt={analyticsQuery.data?.generatedAt}
      />

      {allFailed ? (
        <ErrorState
          title="Unable to load dashboard"
          description="We could not retrieve your workspace statistics right now. Please try again."
          onRetry={handleRefresh}
        />
      ) : role === USER_ROLES.REVIEWER ? (
        <ReviewerDashboard
          summary={
            summaryQuery.data?.role === "Reviewer"
              ? summaryQuery.data
              : undefined
          }
          summaryLoading={summaryQuery.isPending}
          analytics={analyticsQuery.data}
          analyticsLoading={analyticsQuery.isPending}
          analyticsError={analyticsQuery.isError}
          onRetryAnalytics={() => {
            void analyticsQuery.refetch();
          }}
          activity={activityQuery.data?.items}
          activityLoading={activityQuery.isPending}
          activityError={activityQuery.isError}
          onRetryActivity={() => {
            void activityQuery.refetch();
          }}
          referenceNow={referenceNow}
        />
      ) : (
        <CreatorDashboard
          summary={
            summaryQuery.data?.role === "Creator"
              ? summaryQuery.data
              : undefined
          }
          summaryLoading={summaryQuery.isPending}
          analytics={analyticsQuery.data}
          analyticsLoading={analyticsQuery.isPending}
          analyticsError={analyticsQuery.isError}
          onRetryAnalytics={() => {
            void analyticsQuery.refetch();
          }}
          activity={activityQuery.data?.items}
          activityLoading={activityQuery.isPending}
          activityError={activityQuery.isError}
          onRetryActivity={() => {
            void activityQuery.refetch();
          }}
          referenceNow={referenceNow}
        />
      )}
    </PageContainer>
  );
}
