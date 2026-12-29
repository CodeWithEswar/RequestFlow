import "server-only";

import type {
  Prisma,
  PrismaClient,
  RequestStatus,
} from "@prisma/client";

export type DbClient = PrismaClient | Prisma.TransactionClient;

export interface PaginationOptions {
  page?: number;
  limit?: number;
}

export interface ResolvedPagination {
  page: number;
  limit: number;
  skip: number;
  take: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface RequestStatusSummary {
  total: number;
  byStatus: Record<RequestStatus, number>;
}

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 100;

export function resolvePagination(
  options: PaginationOptions = {}
): ResolvedPagination {
  const rawPage = options.page ?? DEFAULT_PAGE;
  const rawLimit = options.limit ?? DEFAULT_PAGE_LIMIT;

  const page = Number.isFinite(rawPage)
    ? Math.max(1, Math.floor(rawPage))
    : DEFAULT_PAGE;
  const limit = Number.isFinite(rawLimit)
    ? Math.min(MAX_PAGE_LIMIT, Math.max(1, Math.floor(rawLimit)))
    : DEFAULT_PAGE_LIMIT;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    take: limit,
  };
}
