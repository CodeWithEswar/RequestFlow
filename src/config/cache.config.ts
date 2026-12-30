/**
 * Centralized client-side TanStack Query cache durations (in milliseconds).
 *
 * Security note:
 * These policies control UI freshness only. Authentication, authorization,
 * ownership, and workflow transitions are ALWAYS validated by the backend.
 */
const SECOND = 1_000;
const MINUTE = 60 * SECOND;

export const CACHE_POLICIES = {
  dashboardSummary: {
    staleTime: 30 * SECOND,
    gcTime: 15 * MINUTE,
  },
  dashboardAnalytics: {
    staleTime: 30 * SECOND,
    gcTime: 15 * MINUTE,
  },
  dashboardActivity: {
    staleTime: 30 * SECOND,
    gcTime: 15 * MINUTE,
  },
  requestList: {
    staleTime: 60 * SECOND,
    gcTime: 20 * MINUTE,
  },
  requestDetail: {
    staleTime: 30 * SECOND,
    gcTime: 20 * MINUTE,
  },
  reviewQueue: {
    staleTime: 15 * SECOND,
    gcTime: 15 * MINUTE,
  },
  workflowHistory: {
    staleTime: 60 * SECOND,
    gcTime: 30 * MINUTE,
  },
  decisionHistory: {
    staleTime: 60 * SECOND,
    gcTime: 30 * MINUTE,
  },
  search: {
    staleTime: 30 * SECOND,
    gcTime: 5 * MINUTE,
  },
  profile: {
    staleTime: 5 * MINUTE,
    gcTime: 30 * MINUTE,
  },
  creatorProfile: {
    staleTime: 60 * SECOND,
    gcTime: 15 * MINUTE,
  },
  staticConfig: {
    staleTime: 30 * MINUTE,
    gcTime: 60 * MINUTE,
  },
  actionEligibility: {
    staleTime: 0,
    gcTime: 5 * MINUTE,
  },
  publicStatus: {
    staleTime: 45 * SECOND,
    gcTime: 10 * MINUTE,
  },
} as const;

export const DEFAULT_QUERY_CACHE = {
  staleTime: 60 * SECOND,
  gcTime: 20 * MINUTE,
  maxTransientRetries: 1,
} as const;

export const SEARCH_CONFIG = {
  debounceMs: 300,
  minQueryLength: 1,
} as const;

/**
 * Shared retry policy: never retry 4xx errors (auth, permission, validation,
 * conflict, not-found). Retry transient network / 5xx read errors at most once.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (error && typeof error === "object" && "status" in error) {
    const status = (error as { status?: unknown }).status;
    if (typeof status === "number" && status >= 400 && status < 500) {
      return false;
    }
  }
  return failureCount < DEFAULT_QUERY_CACHE.maxTransientRetries;
}
