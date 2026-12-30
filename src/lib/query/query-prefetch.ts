"use client";

import type { QueryClient } from "@tanstack/react-query";
import { CACHE_POLICIES } from "@/config/cache.config";
import { dashboardApi } from "@/features/dashboard/api/dashboard.api";
import { dashboardQueryKeys } from "@/features/dashboard/query-keys";
import { requestsApi } from "@/features/requests/api/requests.api";
import { requestQueryKeys } from "@/features/requests/query-keys";
import { reviewApi } from "@/features/review/api/review.api";
import { reviewQueryKeys } from "@/features/review/query-keys";
import type { RequestStatus } from "@/constants/request-status";
import type { UserRole } from "@/constants/roles";
import type { WorkspaceType } from "@/types/workspace";

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * Respect user data-saver settings and very slow connections before issuing
 * speculative background prefetches.
 */
export function shouldAllowPrefetch(): boolean {
  if (typeof navigator === "undefined") return false;
  const conn = (navigator as Navigator & { connection?: NetworkInformationLike })
    .connection;
  if (!conn) return true;
  if (conn.saveData) return false;
  if (
    conn.effectiveType === "slow-2g" ||
    conn.effectiveType === "2g"
  ) {
    return false;
  }
  return true;
}

/**
 * Parses `/requests?status=Draft` or `/review?status=Submitted` style hrefs so
 * sidebar hover/focus prefetches the exact destination query key.
 */
function parseStatusParam(href: string): RequestStatus | undefined {
  const queryIndex = href.indexOf("?");
  if (queryIndex === -1) return undefined;
  const status = new URLSearchParams(href.slice(queryIndex + 1)).get("status");
  if (
    status === "Draft" ||
    status === "Submitted" ||
    status === "Approved" ||
    status === "Rejected" ||
    status === "Cancelled"
  ) {
    return status;
  }
  return undefined;
}

/**
 * Intent-based, authorized TanStack Query data prefetching for sidebar links.
 * Reuses the exact query keys & stale times of destination screens so cached
 * data renders immediately upon click with zero duplicate in-flight fetches.
 */
export function prefetchNavTargetData(
  queryClient: QueryClient,
  {
    href,
    workspace,
    userId,
    role,
  }: {
    href: string;
    workspace: WorkspaceType;
    userId: string;
    role: UserRole;
  }
): void {
  if (!shouldAllowPrefetch()) return;
  const pathname = href.split("?")[0] ?? href;
  const status = parseStatusParam(href);

  if (pathname === "/dashboard") {
    void queryClient.prefetchQuery({
      queryKey: dashboardQueryKeys.summary(workspace, userId),
      queryFn: ({ signal }) => dashboardApi.getDashboardSummary(signal),
      staleTime: CACHE_POLICIES.dashboardSummary.staleTime,
    });
    void queryClient.prefetchQuery({
      queryKey: dashboardQueryKeys.analytics(workspace, userId, { range: "30d" }),
      queryFn: ({ signal }) =>
        dashboardApi.getDashboardAnalytics({ range: "30d" }, signal),
      staleTime: CACHE_POLICIES.dashboardAnalytics.staleTime,
    });
    return;
  }

  if (pathname === "/requests" && role === "Creator") {
    const query = status ? { status, page: 1 } : { page: 1 };
    void queryClient.prefetchQuery({
      queryKey: requestQueryKeys.list(workspace, userId, query),
      queryFn: ({ signal }) => requestsApi.listRequests(query, signal),
      staleTime: CACHE_POLICIES.requestList.staleTime,
    });
    return;
  }

  if (pathname === "/review" && role === "Reviewer") {
    const query =
      status && status !== "Draft" ? { status, page: 1 } : { page: 1 };
    void queryClient.prefetchQuery({
      queryKey: reviewQueryKeys.queue(workspace, userId, query),
      queryFn: ({ signal }) => reviewApi.getQueue(query, signal),
      staleTime: CACHE_POLICIES.reviewQueue.staleTime,
    });
    return;
  }

  if (pathname === "/review/history" && role === "Reviewer") {
    const query = { page: 1 };
    void queryClient.prefetchQuery({
      queryKey: reviewQueryKeys.history(workspace, userId, query),
      queryFn: ({ signal }) => reviewApi.getDecisionHistory(query, signal),
      staleTime: CACHE_POLICIES.decisionHistory.staleTime,
    });
    return;
  }

  if (pathname === "/activity") {
    void queryClient.prefetchQuery({
      queryKey: dashboardQueryKeys.activity(workspace, userId, 10),
      queryFn: ({ signal }) => dashboardApi.getDashboardActivity(10, signal),
      staleTime: CACHE_POLICIES.dashboardActivity.staleTime,
    });
  }
}

/**
 * Prefetches a single request's details & workflow history on row/card hover.
 */
export function prefetchRequestDetailData(
  queryClient: QueryClient,
  {
    requestId,
    workspace,
    userId,
  }: {
    requestId: string;
    workspace: WorkspaceType;
    userId: string;
  }
): void {
  if (!shouldAllowPrefetch() || !requestId) return;
  void queryClient.prefetchQuery({
    queryKey: requestQueryKeys.detail(workspace, userId, requestId),
    queryFn: ({ signal }) => requestsApi.getRequest(requestId, signal),
    staleTime: CACHE_POLICIES.requestDetail.staleTime,
  });
  void queryClient.prefetchQuery({
    queryKey: requestQueryKeys.history(workspace, userId, requestId),
    queryFn: ({ signal }) => requestsApi.getRequestHistory(requestId, signal),
    staleTime: CACHE_POLICIES.workflowHistory.staleTime,
  });
}
