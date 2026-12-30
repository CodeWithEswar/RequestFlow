"use client";

import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { CACHE_POLICIES, shouldRetryQuery } from "@/config/cache.config";
import { dashboardApi } from "@/features/dashboard/api/dashboard.api";
import { dashboardQueryKeys } from "@/features/dashboard/query-keys";
import type { DashboardAnalyticsQuery } from "@/features/dashboard/schemas/dashboard-query.schema";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import type { WorkspaceType } from "@/types/workspace";
import type { DashboardAnalyticsResponse } from "@/types/dashboard";

const emptySubscribe = () => () => {};

function useActiveScope(): {
  workspace: WorkspaceType | null;
  userId: string | null;
  ready: boolean;
} {
  const { data: user } = useCurrentUser();
  // The shell can populate the summary cache before a streamed page hydrates.
  // Keep the initial query key consistent with the server's loading state.
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const workspace =
    user?.workspace ??
    (user?.authSource === "demo"
      ? "local"
      : user?.authSource === "supabase"
        ? "cloud"
        : null);
  return {
    workspace,
    userId: user?.id ?? null,
    ready: mounted && Boolean(workspace && user?.id),
  };
}

export function useDashboardSummary() {
  const { workspace, userId, ready } = useActiveScope();

  return useQuery({
    queryKey: ready
      ? dashboardQueryKeys.summary(workspace!, userId!)
      : ["dashboard-summary", "unauthenticated"],
    enabled: ready,
    staleTime: CACHE_POLICIES.dashboardSummary.staleTime,
    gcTime: CACHE_POLICIES.dashboardSummary.gcTime,
    retry: shouldRetryQuery,
    queryFn: ({ signal }) => dashboardApi.getDashboardSummary(signal),
  });
}

export function useDashboardAnalytics(
  query: Partial<DashboardAnalyticsQuery> = {}
) {
  const { workspace, userId, ready } = useActiveScope();

  return useQuery<DashboardAnalyticsResponse>({
    queryKey: ready
      ? dashboardQueryKeys.analytics(workspace!, userId!, query)
      : ["dashboard-analytics", "unauthenticated"],
    enabled: ready,
    staleTime: CACHE_POLICIES.dashboardAnalytics.staleTime,
    gcTime: CACHE_POLICIES.dashboardAnalytics.gcTime,
    placeholderData: (previousData, previousQuery) => {
      // Only keep placeholder data when workspace & user match!
      if (!ready || !previousQuery) return undefined;
      const key = previousQuery.queryKey as readonly unknown[];
      if (key[1] === workspace && key[3] === userId) {
        return previousData;
      }
      return undefined;
    },
    retry: shouldRetryQuery,
    queryFn: ({ signal }) => dashboardApi.getDashboardAnalytics(query, signal),
  });
}

export function useDashboardActivity(limit = 10) {
  const { workspace, userId, ready } = useActiveScope();

  return useQuery({
    queryKey: ready
      ? dashboardQueryKeys.activity(workspace!, userId!, limit)
      : ["dashboard-activity", "unauthenticated"],
    enabled: ready,
    staleTime: CACHE_POLICIES.dashboardActivity.staleTime,
    gcTime: CACHE_POLICIES.dashboardActivity.gcTime,
    retry: shouldRetryQuery,
    queryFn: ({ signal }) => dashboardApi.getDashboardActivity(limit, signal),
  });
}
