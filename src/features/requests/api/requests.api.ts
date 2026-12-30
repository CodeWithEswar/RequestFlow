import { apiFetch } from "@/lib/api/api-client";
import type {
  RequestActionsResponse,
  RequestDetailResponse,
  RequestHistoryResponse,
  RequestListResponse,
  RequestTransitionResponse,
  RequestUpdateResponse,
} from "@/lib/api/api.types";
import type {
  CreateRequestInput,
  UpdateRequestInput,
} from "@/schemas/request.schema";
import type { RequestListQuery } from "@/schemas/request-query.schema";
import type { SerializedRequest } from "@/types/request";

function buildQueryString(params: Partial<RequestListQuery> = {}): string {
  const sp = new URLSearchParams();
  if (params.page !== undefined) sp.set("page", String(params.page));
  if (params.pageSize !== undefined) sp.set("pageSize", String(params.pageSize));
  if (params.search?.trim()) sp.set("search", params.search.trim());
  if (params.status) sp.set("status", params.status);
  if (params.sortBy) sp.set("sortBy", params.sortBy);
  if (params.sortOrder) sp.set("sortOrder", params.sortOrder);
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const requestsApi = {
  createRequest(input: CreateRequestInput, signal?: AbortSignal) {
    return apiFetch<SerializedRequest>("/api/requests", {
      method: "POST",
      body: input,
      signal,
    });
  },

  listRequests(
    query: Partial<RequestListQuery> = {},
    signal?: AbortSignal
  ) {
    return apiFetch<RequestListResponse>(
      `/api/requests${buildQueryString(query)}`,
      { signal }
    );
  },

  getRequest(id: string, signal?: AbortSignal) {
    return apiFetch<RequestDetailResponse>(
      `/api/requests/${encodeURIComponent(id)}`,
      { signal }
    );
  },

  updateDraftRequest(
    id: string,
    input: UpdateRequestInput,
    signal?: AbortSignal
  ) {
    return apiFetch<RequestUpdateResponse>(
      `/api/requests/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: input,
        signal,
      }
    );
  },

  submitRequest(id: string, signal?: AbortSignal) {
    return apiFetch<RequestTransitionResponse>(
      `/api/requests/${encodeURIComponent(id)}/submit`,
      { method: "POST", signal }
    );
  },

  approveRequest(id: string, signal?: AbortSignal) {
    return apiFetch<RequestTransitionResponse>(
      `/api/requests/${encodeURIComponent(id)}/approve`,
      { method: "POST", signal }
    );
  },

  rejectRequest(id: string, signal?: AbortSignal) {
    return apiFetch<RequestTransitionResponse>(
      `/api/requests/${encodeURIComponent(id)}/reject`,
      { method: "POST", signal }
    );
  },

  cancelRequest(id: string, signal?: AbortSignal) {
    return apiFetch<RequestTransitionResponse>(
      `/api/requests/${encodeURIComponent(id)}/cancel`,
      { method: "POST", signal }
    );
  },

  getRequestHistory(id: string, signal?: AbortSignal) {
    return apiFetch<RequestHistoryResponse>(
      `/api/requests/${encodeURIComponent(id)}/history`,
      { signal }
    );
  },

  getRequestActions(id: string, signal?: AbortSignal) {
    return apiFetch<RequestActionsResponse>(
      `/api/requests/${encodeURIComponent(id)}/actions`,
      { signal }
    );
  },
};
