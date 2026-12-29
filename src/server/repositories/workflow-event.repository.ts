import "server-only";

import type {
  Prisma,
  RequestStatus,
  WorkflowEvent as PrismaWorkflowEvent,
} from "@prisma/client";
import { prisma } from "@/server/database/prisma";
import { translateDatabaseError } from "@/server/database/database-error";
import type { DbClient } from "@/server/database/types";

export interface CreateWorkflowEventInput {
  requestId: string;
  actorId: string;
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  occurredAt?: Date;
}

export async function appendWorkflowEvent(
  input: CreateWorkflowEventInput,
  client: DbClient = prisma
): Promise<PrismaWorkflowEvent> {
  try {
    return await client.workflowEvent.create({
      data: {
        requestId: input.requestId,
        actorId: input.actorId,
        fromStatus: input.fromStatus,
        toStatus: input.toStatus,
        ...(input.occurredAt ? { occurredAt: input.occurredAt } : {}),
      },
    });
  } catch (error) {
    throw translateDatabaseError(error);
  }
}

export async function findWorkflowEventsByRequestId(
  requestId: string,
  client: DbClient = prisma
): Promise<PrismaWorkflowEvent[]> {
  return client.workflowEvent.findMany({
    where: { requestId },
    orderBy: [{ occurredAt: "asc" }, { id: "asc" }],
  });
}

export async function findVisibleWorkflowEvents(
  where: Prisma.WorkflowEventWhereInput,
  client: DbClient = prisma
): Promise<PrismaWorkflowEvent[]> {
  return client.workflowEvent.findMany({
    where,
    orderBy: [{ occurredAt: "asc" }, { id: "asc" }],
  });
}

export async function countWorkflowEventsByRequestId(
  requestId: string,
  client: DbClient = prisma
): Promise<number> {
  return client.workflowEvent.count({
    where: { requestId },
  });
}
