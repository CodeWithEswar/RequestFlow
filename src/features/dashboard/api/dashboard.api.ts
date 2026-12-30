import { apiFetch } from "@/lib/api/api-client";
import type { DashboardAnalyticsQuery } from "@/features/dashboard/schemas/dashboard-query.schema";
import type {
  DashboardActivityItem,
  DashboardSummary,
} from "@/server/services/dashboard.service";
import type { DashboardAnalyticsResponse } from "@/types/dashboard";

function buildAnalyticsQuery(query: Partial<DashboardAnalyticsQuery> = {}) {
  const sp = new URLSearchParams();
  sp.set("range", query.range ?? "30d");
  if (query.from) sp.set("from", query.from);
  if (query.to) sp.set("to", query.to);
  return `?${sp.toString()}`;
}

export const dashboardApi = {
  getDashboardSummary(signal?: AbortSignal) {
    return apiFetch<DashboardSummary>("/api/dashboard/summary", { signal });
  },

  getDashboardAnalytics(
    query: Partial<DashboardAnalyticsQuery> = {},
    signal?: AbortSignal
  ) {
    return apiFetch<DashboardAnalyticsResponse>(
      `/api/dashboard/analytics${buildAnalyticsQuery(query)}`,
      { signal }
    );
  },

  getDashboardActivity(limit = 10, signal?: AbortSignal) {
    return apiFetch<{ items: DashboardActivityItem[] }>(
      `/api/dashboard/activity?limit=${encodeURIComponent(String(limit))}`,
      { signal }
    );
  },
};
