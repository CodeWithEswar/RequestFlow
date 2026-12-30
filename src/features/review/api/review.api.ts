import { apiFetch } from "@/lib/api/api-client";
import type {
  ReviewHistoryQuery,
  ReviewQueueQuery,
} from "@/features/review/schemas/review-query.schema";
import type {
  DecisionHistoryResponse,
  ReviewQueueResponse,
} from "@/types/review";

function buildQueueParams(query: Partial<ReviewQueueQuery> = {}) {
  const sp = new URLSearchParams();
  if (query.status) sp.set("status", query.status);
  if (query.search?.trim()) sp.set("search", query.search.trim());
  if (query.sort) sp.set("sort", query.sort);
  if (query.page !== undefined) sp.set("page", String(query.page));
  if (query.pageSize !== undefined) sp.set("pageSize", String(query.pageSize));
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

function buildHistoryParams(query: Partial<ReviewHistoryQuery> = {}) {
  const sp = new URLSearchParams();
  if (query.scope) sp.set("scope", query.scope);
  if (query.decision) sp.set("decision", query.decision);
  if (query.search?.trim()) sp.set("search", query.search.trim());
  if (query.page !== undefined) sp.set("page", String(query.page));
  if (query.pageSize !== undefined) sp.set("pageSize", String(query.pageSize));
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const reviewApi = {
  getQueue(query: Partial<ReviewQueueQuery> = {}, signal?: AbortSignal) {
    return apiFetch<ReviewQueueResponse>(
      `/api/review/queue${buildQueueParams(query)}`,
      { signal }
    );
  },

  getDecisionHistory(
    query: Partial<ReviewHistoryQuery> = {},
    signal?: AbortSignal
  ) {
    return apiFetch<DecisionHistoryResponse>(
      `/api/review/history${buildHistoryParams(query)}`,
      { signal }
    );
  },
};
