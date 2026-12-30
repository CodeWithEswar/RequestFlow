"use client";

import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CACHE_POLICIES, shouldRetryQuery } from "@/config/cache.config";
import { requestsApi } from "@/features/requests/api/requests.api";
import { requestQueryKeys } from "@/features/requests/query-keys";
import { dashboardQueryKeys } from "@/features/dashboard/query-keys";
import { reviewQueryKeys } from "@/features/review/query-keys";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { isApiClientError } from "@/lib/api/api-error";
import type { RequestListResponse } from "@/lib/api/api.types";
import type {
  CreateRequestInput,
  UpdateRequestInput,
} from "@/schemas/request.schema";
import type { RequestListQuery } from "@/schemas/request-query.schema";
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

export function useRequests(query: Partial<RequestListQuery> = {}) {
  const { workspace, userId, ready } = useActiveScope();

  return useQuery<RequestListResponse>({
    queryKey: ready
      ? requestQueryKeys.list(workspace!, userId!, query)
      : ["requests", "unauthenticated"],
    enabled: ready,
    staleTime: CACHE_POLICIES.requestList.staleTime,
    gcTime: CACHE_POLICIES.requestList.gcTime,
    placeholderData: (previousData, previousQuery) => {
      if (!ready || !previousQuery) return undefined;
      const key = previousQuery.queryKey as readonly unknown[];
      if (key[1] === workspace && key[3] === userId) {
        return previousData;
      }
      return undefined;
    },
    retry: shouldRetryQuery,
    queryFn: ({ signal }) => requestsApi.listRequests(query, signal),
  });
}

export function useRequest(requestId: string | null | undefined) {
  const { workspace, userId, ready } = useActiveScope();

  return useQuery({
    queryKey:
      ready && requestId
        ? requestQueryKeys.detail(workspace!, userId!, requestId)
        : ["request", "disabled"],
    enabled: Boolean(ready && requestId),
    staleTime: CACHE_POLICIES.requestDetail.staleTime,
    gcTime: CACHE_POLICIES.requestDetail.gcTime,
    retry: shouldRetryQuery,
    queryFn: ({ signal }) => requestsApi.getRequest(requestId!, signal),
  });
}

export function useRequestHistory(requestId: string | null | undefined) {
  const { workspace, userId, ready } = useActiveScope();

  return useQuery({
    queryKey:
      ready && requestId
        ? requestQueryKeys.history(workspace!, userId!, requestId)
        : ["request-history", "disabled"],
    enabled: Boolean(ready && requestId),
    staleTime: CACHE_POLICIES.workflowHistory.staleTime,
    gcTime: CACHE_POLICIES.workflowHistory.gcTime,
    retry: shouldRetryQuery,
    queryFn: ({ signal }) => requestsApi.getRequestHistory(requestId!, signal),
  });
}

export function useRequestActions(requestId: string | null | undefined) {
  const { workspace, userId, ready } = useActiveScope();

  return useQuery({
    queryKey:
      ready && requestId
        ? requestQueryKeys.actions(workspace!, userId!, requestId)
        : ["request-actions", "disabled"],
    enabled: Boolean(ready && requestId),
    staleTime: CACHE_POLICIES.actionEligibility.staleTime,
    gcTime: CACHE_POLICIES.actionEligibility.gcTime,
    retry: false,
    queryFn: ({ signal }) => requestsApi.getRequestActions(requestId!, signal),
  });
}

export function useCreateRequest() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { workspace, userId } = useActiveScope();

  return useMutation({
    retry: false,
    mutationFn: (input: CreateRequestInput) => requestsApi.createRequest(input),
    onSuccess: async () => {
      if (workspace && userId) {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: requestQueryKeys.lists(workspace, userId),
          }),
          queryClient.invalidateQueries({
            queryKey: dashboardQueryKeys.scope(workspace, userId),
          }),
        ]);
      }
    },
    onError: (error) => {
      if (isApiClientError(error) && error.isUnauthorized) {
        queryClient.clear();
        router.replace("/workspace");
      }
    },
  });
}

function useWorkflowMutation(
  mutationFn: (requestId: string) => ReturnType<typeof requestsApi.submitRequest>
) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { workspace, userId } = useActiveScope();

  const invalidateAfterChange = async (requestId: string) => {
    if (!workspace || !userId) return;
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: requestQueryKeys.detail(workspace, userId, requestId),
      }),
      queryClient.invalidateQueries({
        queryKey: requestQueryKeys.lists(workspace, userId),
      }),
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.scope(workspace, userId),
      }),
      queryClient.invalidateQueries({
        queryKey: reviewQueryKeys.scope(workspace, userId),
      }),
    ]);
  };

  return useMutation({
    retry: false,
    mutationFn,
    onSuccess: async (_data, requestId) => {
      await invalidateAfterChange(requestId);
    },
    onError: async (error, requestId) => {
      if (isApiClientError(error)) {
        if (error.isUnauthorized) {
          queryClient.clear();
          router.replace("/workspace");
          return;
        }
        if (error.isConflict) {
          // Refresh affected request state after stale/concurrent conflict
          await invalidateAfterChange(requestId);
        }
      }
    },
  });
}

export function useUpdateDraftRequest() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { workspace, userId } = useActiveScope();

  const invalidateAfterChange = async (requestId: string) => {
    if (!workspace || !userId) return;
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: requestQueryKeys.detail(workspace, userId, requestId),
      }),
      queryClient.invalidateQueries({
        queryKey: requestQueryKeys.lists(workspace, userId),
      }),
      queryClient.invalidateQueries({
        queryKey: dashboardQueryKeys.scope(workspace, userId),
      }),
      queryClient.invalidateQueries({
        queryKey: reviewQueryKeys.scope(workspace, userId),
      }),
    ]);
  };

  return useMutation({
    retry: false,
    mutationFn: ({ id, input }: { id: string; input: UpdateRequestInput }) =>
      requestsApi.updateDraftRequest(id, input),
    onSuccess: async (_data, { id }) => {
      await invalidateAfterChange(id);
    },
    onError: async (error, { id }) => {
      if (isApiClientError(error)) {
        if (error.isUnauthorized) {
          queryClient.clear();
          router.replace("/workspace");
          return;
        }
        if (error.isConflict) {
          await invalidateAfterChange(id);
        }
      }
    },
  });
}

export function useSubmitRequest() {
  return useWorkflowMutation((id) => requestsApi.submitRequest(id));
}

export function useApproveRequest() {
  return useWorkflowMutation((id) => requestsApi.approveRequest(id));
}

export function useRejectRequest() {
  return useWorkflowMutation((id) => requestsApi.rejectRequest(id));
}

export function useCancelRequest() {
  return useWorkflowMutation((id) => requestsApi.cancelRequest(id));
}
