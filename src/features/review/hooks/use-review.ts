"use client";

import { useQuery } from "@tanstack/react-query";
import { CACHE_POLICIES, shouldRetryQuery } from "@/config/cache.config";
import { reviewApi } from "@/features/review/api/review.api";
import { reviewQueryKeys } from "@/features/review/query-keys";
import type {
  ReviewHistoryQuery,
  ReviewQueueQuery,
} from "@/features/review/schemas/review-query.schema";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import type {
  DecisionHistoryResponse,
  ReviewQueueResponse,
} from "@/types/review";
import type { WorkspaceType } from "@/types/workspace";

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

export function useReviewQueue(query: Partial<ReviewQueueQuery> = {}) {
  const { workspace, userId, ready } = useActiveScope();

  return useQuery<ReviewQueueResponse>({
    queryKey: ready
      ? reviewQueryKeys.queue(workspace!, userId!, query)
      : ["review-queue", "unauthenticated"],
    enabled: ready,
    staleTime: CACHE_POLICIES.reviewQueue.staleTime,
    gcTime: CACHE_POLICIES.reviewQueue.gcTime,
    placeholderData: (previousData, previousQuery) => {
      if (!ready || !previousQuery) return undefined;
      const key = previousQuery.queryKey as readonly unknown[];
      if (key[1] === workspace && key[3] === userId) {
        return previousData;
      }
      return undefined;
    },
    retry: shouldRetryQuery,
    queryFn: ({ signal }) => reviewApi.getQueue(query, signal),
  });
}

export function useDecisionHistory(query: Partial<ReviewHistoryQuery> = {}) {
  const { workspace, userId, ready } = useActiveScope();

  return useQuery<DecisionHistoryResponse>({
    queryKey: ready
      ? reviewQueryKeys.history(workspace!, userId!, query)
      : ["review-history", "unauthenticated"],
    enabled: ready,
    staleTime: CACHE_POLICIES.decisionHistory.staleTime,
    gcTime: CACHE_POLICIES.decisionHistory.gcTime,
    placeholderData: (previousData, previousQuery) => {
      if (!ready || !previousQuery) return undefined;
      const key = previousQuery.queryKey as readonly unknown[];
      if (key[1] === workspace && key[3] === userId) {
        return previousData;
      }
      return undefined;
    },
    retry: shouldRetryQuery,
    queryFn: ({ signal }) => reviewApi.getDecisionHistory(query, signal),
  });
}
