"use client";

import { useQuery } from "@tanstack/react-query";
import { dashboardApi } from "@/features/dashboard/api/dashboard.api";
import { dashboardQueryKeys } from "@/features/dashboard/query-keys";
import type { DashboardAnalyticsQuery } from "@/features/dashboard/schemas/dashboard-query.schema";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { isApiClientError } from "@/lib/api/api-error";
import type { WorkspaceType } from "@/types/workspace";
import type { DashboardAnalyticsResponse } from "@/types/dashboard";

function useActiveScope(): {
  workspace: WorkspaceType | null;
  userId: string | null;
  ready: boolean;
} {
  const { data: user } = useCurrentUser();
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
    ready: Boolean(workspace && user?.id),
  };
}

export function useDashboardSummary() {
  const { workspace, userId, ready } = useActiveScope();

  return useQuery({
    queryKey: ready
      ? dashboardQueryKeys.summary(workspace!, userId!)
      : ["dashboard-summary", "unauthenticated"],
    enabled: ready,
    retry: (count, error) => {
      if (isApiClientError(error) && error.status >= 400 && error.status < 500) {
        return false;
      }
      return count < 1;
    },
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
    placeholderData: (previousData, previousQuery) => {
      // Only keep placeholder data when workspace & user match!
      if (!ready || !previousQuery) return undefined;
      const key = previousQuery.queryKey as readonly unknown[];
      if (key[1] === workspace && key[3] === userId) {
        return previousData;
      }
      return undefined;
    },
    retry: (count, error) => {
      if (isApiClientError(error) && error.status >= 400 && error.status < 500) {
        return false;
      }
      return count < 1;
    },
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
    retry: (count, error) => {
      if (isApiClientError(error) && error.status >= 400 && error.status < 500) {
        return false;
      }
      return count < 1;
    },
    queryFn: ({ signal }) => dashboardApi.getDashboardActivity(limit, signal),
  });
}
