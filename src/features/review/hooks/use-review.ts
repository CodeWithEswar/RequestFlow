"use client";

import { useQuery } from "@tanstack/react-query";
import { reviewApi } from "@/features/review/api/review.api";
import { reviewQueryKeys } from "@/features/review/query-keys";
import type {
  ReviewHistoryQuery,
  ReviewQueueQuery,
} from "@/features/review/schemas/review-query.schema";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { isApiClientError } from "@/lib/api/api-error";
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

  return useQuery({
    queryKey: ready
      ? reviewQueryKeys.queue(workspace!, userId!, query)
      : ["review-queue", "unauthenticated"],
    enabled: ready,
    retry: (count, error) => {
      if (isApiClientError(error) && error.status >= 400 && error.status < 500) {
        return false;
      }
      return count < 1;
    },
    queryFn: ({ signal }) => reviewApi.getQueue(query, signal),
  });
}

export function useDecisionHistory(query: Partial<ReviewHistoryQuery> = {}) {
  const { workspace, userId, ready } = useActiveScope();

  return useQuery({
    queryKey: ready
      ? reviewQueryKeys.history(workspace!, userId!, query)
      : ["review-history", "unauthenticated"],
    enabled: ready,
    retry: (count, error) => {
      if (isApiClientError(error) && error.status >= 400 && error.status < 500) {
        return false;
      }
      return count < 1;
    },
    queryFn: ({ signal }) => reviewApi.getDecisionHistory(query, signal),
  });
}
