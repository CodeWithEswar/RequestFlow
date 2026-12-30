import type {
  ReviewHistoryQuery,
  ReviewQueueQuery,
} from "@/features/review/schemas/review-query.schema";
import type { WorkspaceType } from "@/types/workspace";

function normalizeQueueQuery(query: Partial<ReviewQueueQuery> = {}) {
  return {
    status: query.status ?? "Submitted",
    search: query.search?.trim() || "",
    sort: query.sort ?? "oldestSubmitted",
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 20,
  } as const;
}

function normalizeHistoryQuery(query: Partial<ReviewHistoryQuery> = {}) {
  return {
    scope: query.scope ?? "all",
    decision: query.decision ?? null,
    search: query.search?.trim() || "",
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 20,
  } as const;
}

export const reviewQueryKeys = {
  scope: (workspace: WorkspaceType, userId: string) =>
    ["workspace", workspace, "user", userId, "review"] as const,
  queues: (workspace: WorkspaceType, userId: string) =>
    [...reviewQueryKeys.scope(workspace, userId), "queue"] as const,
  queue: (
    workspace: WorkspaceType,
    userId: string,
    query: Partial<ReviewQueueQuery> = {}
  ) =>
    [
      ...reviewQueryKeys.queues(workspace, userId),
      normalizeQueueQuery(query),
    ] as const,
  histories: (workspace: WorkspaceType, userId: string) =>
    [...reviewQueryKeys.scope(workspace, userId), "history"] as const,
  history: (
    workspace: WorkspaceType,
    userId: string,
    query: Partial<ReviewHistoryQuery> = {}
  ) =>
    [
      ...reviewQueryKeys.histories(workspace, userId),
      normalizeHistoryQuery(query),
    ] as const,
};
