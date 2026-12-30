import type { DashboardAnalyticsQuery } from "@/features/dashboard/schemas/dashboard-query.schema";
import type { WorkspaceType } from "@/types/workspace";

function normalizeAnalyticsQuery(query: Partial<DashboardAnalyticsQuery> = {}) {
  return {
    range: query.range ?? "30d",
    from: query.from ?? null,
    to: query.to ?? null,
  } as const;
}

export const dashboardQueryKeys = {
  scope: (workspace: WorkspaceType, userId: string) =>
    ["workspace", workspace, "user", userId, "dashboard"] as const,
  summary: (workspace: WorkspaceType, userId: string) =>
    [...dashboardQueryKeys.scope(workspace, userId), "summary"] as const,
  analytics: (
    workspace: WorkspaceType,
    userId: string,
    query: Partial<DashboardAnalyticsQuery> = {}
  ) =>
    [
      ...dashboardQueryKeys.scope(workspace, userId),
      "analytics",
      normalizeAnalyticsQuery(query),
    ] as const,
  activity: (workspace: WorkspaceType, userId: string, limit: number) =>
    [
      ...dashboardQueryKeys.scope(workspace, userId),
      "activity",
      { limit },
    ] as const,
};
