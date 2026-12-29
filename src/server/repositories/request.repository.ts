import "server-only";

import {
  RequestStatus,
  type Prisma,
  type Request as PrismaRequest,
  type WorkflowEvent as PrismaWorkflowEvent,
} from "@prisma/client";
import { prisma } from "@/server/database/prisma";
import { translateDatabaseError } from "@/server/database/database-error";
import {
  resolvePagination,
  type DbClient,
  type PaginatedResult,
  type PaginationOptions,
  type RequestStatusSummary,
} from "@/server/database/types";

export interface CreateRequestRecordInput {
  title: string;
  description: string;
  createdBy: string;
}

export interface RequestListFilters {
  createdBy?: string;
  status?: RequestStatus;
  search?: string;
  visibilityWhere?: Prisma.RequestWhereInput;
}

export interface ConditionalStatusUpdateInput {
  id: string;
  expectedStatus: RequestStatus;
  newStatus: RequestStatus;
}

export interface ConditionalStatusUpdateResult {
  updated: boolean;
  count: number;
}

export type RequestWithHistory = PrismaRequest & {
  workflowEvents: PrismaWorkflowEvent[];
};

const DEFAULT_REQUEST_ORDER: Prisma.RequestOrderByWithRelationInput[] = [
  { createdAt: "desc" },
  { id: "desc" },
];

function buildRequestWhere(
  filters: RequestListFilters = {}
): Prisma.RequestWhereInput {
  const clauses: Prisma.RequestWhereInput[] = [];

  if (filters.visibilityWhere) {
    clauses.push(filters.visibilityWhere);
  }

  if (filters.createdBy !== undefined) {
    clauses.push({ createdBy: filters.createdBy });
  }

  if (filters.status !== undefined) {
    clauses.push({ status: filters.status });
  }

  const trimmedSearch = filters.search?.trim();
  if (trimmedSearch) {
    clauses.push({
      OR: [
        { title: { contains: trimmedSearch } },
        { description: { contains: trimmedSearch } },
      ],
    });
  }

  if (clauses.length === 0) {
    return {};
  }
  if (clauses.length === 1) {
    return clauses[0]!;
  }
  return { AND: clauses };
}

/**
 * Always creates requests in Draft status using server-supplied ownership.
 */
export async function createRequest(
  input: CreateRequestRecordInput,
  client: DbClient = prisma
): Promise<PrismaRequest> {
  try {
    return await client.request.create({
      data: {
        title: input.title,
        description: input.description,
        status: RequestStatus.Draft,
        createdBy: input.createdBy,
      },
    });
  } catch (error) {
    throw translateDatabaseError(error);
  }
}

export async function findRequestById(
  id: string,
  client: DbClient = prisma
): Promise<PrismaRequest | null> {
  return client.request.findUnique({
    where: { id },
  });
}

export async function findRequestByIdWithHistory(
  id: string,
  client: DbClient = prisma
): Promise<RequestWithHistory | null> {
  return client.request.findUnique({
    where: { id },
    include: {
      workflowEvents: {
        orderBy: [{ occurredAt: "asc" }, { id: "asc" }],
      },
    },
  });
}

export async function findRequestByIdWithVisibility(
  id: string,
  visibilityWhere: Prisma.RequestWhereInput,
  client: DbClient = prisma
): Promise<RequestWithHistory | null> {
  return client.request.findFirst({
    where: {
      AND: [{ id }, visibilityWhere],
    },
    include: {
      workflowEvents: {
        orderBy: [{ occurredAt: "asc" }, { id: "asc" }],
      },
    },
  });
}

export async function findRequestsByCreator(
  createdBy: string,
  options: PaginationOptions = {},
  client: DbClient = prisma
): Promise<PaginatedResult<PrismaRequest>> {
  return listRequests({ createdBy }, options, client);
}

export async function findRequestsByStatus(
  status: RequestStatus,
  options: PaginationOptions = {},
  client: DbClient = prisma
): Promise<PaginatedResult<PrismaRequest>> {
  return listRequests({ status }, options, client);
}

export async function listRequests(
  filters: RequestListFilters = {},
  options: PaginationOptions = {},
  client: DbClient = prisma
): Promise<PaginatedResult<PrismaRequest>> {
  const where = buildRequestWhere(filters);
  const { page, limit, skip, take } = resolvePagination(options);

  const [items, total] = await Promise.all([
    client.request.findMany({
      where,
      orderBy: DEFAULT_REQUEST_ORDER,
      skip,
      take,
    }),
    client.request.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    limit,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}

export async function countRequests(
  filters: RequestListFilters = {},
  client: DbClient = prisma
): Promise<number> {
  return client.request.count({
    where: buildRequestWhere(filters),
  });
}

export async function getRequestStatusSummary(
  filters: Pick<RequestListFilters, "createdBy" | "visibilityWhere"> = {},
  client: DbClient = prisma
): Promise<RequestStatusSummary> {
  const where = buildRequestWhere(filters);
  const grouped = await client.request.groupBy({
    by: ["status"],
    where,
    _count: {
      status: true,
    },
  });

  const byStatus: Record<RequestStatus, number> = {
    [RequestStatus.Draft]: 0,
    [RequestStatus.Submitted]: 0,
    [RequestStatus.Approved]: 0,
    [RequestStatus.Rejected]: 0,
    [RequestStatus.Cancelled]: 0,
  };

  let total = 0;
  for (const row of grouped) {
    byStatus[row.status] = row._count.status;
    total += row._count.status;
  }

  return { total, byStatus };
}

/**
 * Server-internal optimistic status update primitive.
 * Does NOT authorize the actor or validate workflow transitions (Phases 05 & 06).
 */
export async function conditionalUpdateRequestStatus(
  input: ConditionalStatusUpdateInput,
  client: DbClient = prisma
): Promise<ConditionalStatusUpdateResult> {
  try {
    const result = await client.request.updateMany({
      where: {
        id: input.id,
        status: input.expectedStatus,
      },
      data: {
        status: input.newStatus,
      },
    });

    return {
      updated: result.count === 1,
      count: result.count,
    };
  } catch (error) {
    throw translateDatabaseError(error);
  }
}
