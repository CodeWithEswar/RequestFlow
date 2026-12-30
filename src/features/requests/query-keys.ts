import type { RequestListQuery } from "@/schemas/request-query.schema";
import type { WorkspaceType } from "@/types/workspace";

export function normalizeListQuery(query: Partial<RequestListQuery> = {}) {
  return {
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 20,
    search: query.search?.trim() || "",
    status: query.status ?? null,
    sortBy: query.sortBy ?? "createdAt",
    sortOrder: query.sortOrder ?? "desc",
  } as const;
}

export const requestQueryKeys = {
  scope: (workspace: WorkspaceType, userId: string) =>
    ["workspace", workspace, "user", userId, "requests"] as const,
  lists: (workspace: WorkspaceType, userId: string) =>
    [...requestQueryKeys.scope(workspace, userId), "list"] as const,
  list: (
    workspace: WorkspaceType,
    userId: string,
    query: Partial<RequestListQuery> = {}
  ) =>
    [
      ...requestQueryKeys.lists(workspace, userId),
      normalizeListQuery(query),
    ] as const,
  details: (workspace: WorkspaceType, userId: string) =>
    [...requestQueryKeys.scope(workspace, userId), "detail"] as const,
  detail: (workspace: WorkspaceType, userId: string, requestId: string) =>
    [...requestQueryKeys.details(workspace, userId), requestId] as const,
  history: (workspace: WorkspaceType, userId: string, requestId: string) =>
    [
      ...requestQueryKeys.detail(workspace, userId, requestId),
      "history",
    ] as const,
  actions: (workspace: WorkspaceType, userId: string, requestId: string) =>
    [
      ...requestQueryKeys.detail(workspace, userId, requestId),
      "actions",
    ] as const,
};
