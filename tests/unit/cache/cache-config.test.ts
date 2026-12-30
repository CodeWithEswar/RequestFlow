import { describe, expect, it } from "vitest";
import {
  CACHE_POLICIES,
  DEFAULT_QUERY_CACHE,
  shouldRetryQuery,
} from "@/config/cache.config";
import { createAppQueryClient } from "@/lib/query/query-client";
import { requestQueryKeys } from "@/features/requests/query-keys";
import { reviewQueryKeys } from "@/features/review/query-keys";
import { dashboardQueryKeys } from "@/features/dashboard/query-keys";

describe("Intelligent caching policies and key isolation (Phase 15-R4)", () => {
  it("keeps action eligibility always stale while caching slower resources", () => {
    expect(CACHE_POLICIES.actionEligibility.staleTime).toBe(0);
    expect(CACHE_POLICIES.reviewQueue.staleTime).toBe(15_000);
    expect(CACHE_POLICIES.dashboardSummary.staleTime).toBe(30_000);
    expect(CACHE_POLICIES.requestList.staleTime).toBe(60_000);
    expect(CACHE_POLICIES.workflowHistory.staleTime).toBe(60_000);
    expect(CACHE_POLICIES.profile.staleTime).toBe(5 * 60_000);
    expect(CACHE_POLICIES.requestList.gcTime).toBeGreaterThan(
      CACHE_POLICIES.requestList.staleTime
    );
  });

  it("never retries 4xx client errors and retries transient 5xx/network errors at most once", () => {
    expect(shouldRetryQuery(0, { status: 400 })).toBe(false);
    expect(shouldRetryQuery(0, { status: 401 })).toBe(false);
    expect(shouldRetryQuery(0, { status: 403 })).toBe(false);
    expect(shouldRetryQuery(0, { status: 404 })).toBe(false);
    expect(shouldRetryQuery(0, { status: 409 })).toBe(false);

    expect(shouldRetryQuery(0, { status: 500 })).toBe(true);
    expect(shouldRetryQuery(0, { status: 503 })).toBe(true);
    expect(shouldRetryQuery(1, { status: 503 })).toBe(false);
    expect(shouldRetryQuery(0, new Error("Network failure"))).toBe(true);
    expect(shouldRetryQuery(1, new Error("Network failure"))).toBe(false);
  });

  it("configures QueryClient with stale-while-revalidate defaults and zero mutation retry", () => {
    const client = createAppQueryClient();
    const defaults = client.getDefaultOptions();
    expect(defaults.queries?.staleTime).toBe(DEFAULT_QUERY_CACHE.staleTime);
    expect(defaults.queries?.gcTime).toBe(DEFAULT_QUERY_CACHE.gcTime);
    expect(defaults.queries?.refetchOnReconnect).toBe(true);
    expect(defaults.mutations?.retry).toBe(false);
  });

  it("isolates query keys strictly by workspace and user identity and normalizes filters", () => {
    const cloudList = requestQueryKeys.list("cloud", "u1", {
      search: "  laptop  ",
    });
    const localList = requestQueryKeys.list("local", "u1", {
      search: "laptop",
    });
    const otherUserList = requestQueryKeys.list("cloud", "u2", {
      search: "laptop",
    });
    const normalizedA = requestQueryKeys.list("cloud", "u1", {
      search: "  laptop ",
      page: 1,
      pageSize: 20,
    });

    expect(cloudList).toEqual(normalizedA);
    expect(cloudList).not.toEqual(localList);
    expect(cloudList).not.toEqual(otherUserList);

    expect(
      requestQueryKeys.detail("cloud", "u1", "same-id")
    ).not.toEqual(requestQueryKeys.detail("local", "u1", "same-id"));

    expect(reviewQueryKeys.queue("cloud", "u1")).not.toEqual(
      reviewQueryKeys.queue("local", "u1")
    );
    expect(dashboardQueryKeys.summary("cloud", "u1")).not.toEqual(
      dashboardQueryKeys.summary("cloud", "u2")
    );
  });

  it("nests history and actions under detail key for targeted invalidation", () => {
    const detail = requestQueryKeys.detail("cloud", "u1", "req-1");
    const history = requestQueryKeys.history("cloud", "u1", "req-1");
    const actions = requestQueryKeys.actions("cloud", "u1", "req-1");
    expect(history.slice(0, detail.length)).toEqual(detail);
    expect(actions.slice(0, detail.length)).toEqual(detail);
  });
});
