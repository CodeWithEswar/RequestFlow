import "server-only";

import {
  RequestStatus,
  type PrismaClient,
  type Request as PrismaRequest,
  type WorkflowEvent as PrismaWorkflowEvent,
} from "@prisma/client";
import { prisma } from "@/server/database/prisma";
import { translateDatabaseError } from "@/server/database/database-error";
import {
  conditionalUpdateRequestStatus,
  createRequest,
  findRequestById,
} from "@/server/repositories/request.repository";
import { appendWorkflowEvent } from "@/server/repositories/workflow-event.repository";

export interface AtomicCreateRequestInput {
  title: string;
  description: string;
  createdBy: string;
}

export interface AtomicCreateRequestResult {
  request: PrismaRequest;
  event: PrismaWorkflowEvent;
}

export interface AtomicStatusTransitionInput {
  requestId: string;
  expectedStatus: RequestStatus;
  newStatus: RequestStatus;
  actorId: string;
}

export type AtomicStatusTransitionResult =
  | {
      status: "updated";
      request: PrismaRequest;
      event: PrismaWorkflowEvent;
    }
  | {
      status: "not_found";
    }
  | {
      status: "conflict";
      currentStatus: RequestStatus;
    };

/**
 * Atomically creates a Draft request and its initial creation WorkflowEvent.
 * Rolls back the request if event insertion fails.
 */
export async function createRequestWithInitialEvent(
  input: AtomicCreateRequestInput,
  client: PrismaClient = prisma
): Promise<AtomicCreateRequestResult> {
  try {
    return await client.$transaction(async (tx) => {
      const request = await createRequest(
        {
          title: input.title,
          description: input.description,
          createdBy: input.createdBy,
        },
        tx
      );

      const event = await appendWorkflowEvent(
        {
          requestId: request.id,
          actorId: input.createdBy,
          fromStatus: null,
          toStatus: RequestStatus.Draft,
          occurredAt: request.createdAt,
        },
        tx
      );

      return { request, event };
    });
  } catch (error) {
    throw translateDatabaseError(error);
  }
}

/**
 * Server-internal atomic persistence primitive for conditional status updates
 * paired with a WorkflowEvent insert in the same transaction.
 *
 * NOTE: A successful update does NOT imply the actor is authorized or the
 * transition is valid per business rules. Authorization (Phase 05) and the
 * centralized workflow engine (Phase 06) must run before calling this primitive.
 */
export async function transitionRequestStatusWithEvent(
  input: AtomicStatusTransitionInput,
  client: PrismaClient = prisma
): Promise<AtomicStatusTransitionResult> {
  try {
    return await client.$transaction(async (tx) => {
      const updateResult = await conditionalUpdateRequestStatus(
        {
          id: input.requestId,
          expectedStatus: input.expectedStatus,
          newStatus: input.newStatus,
        },
        tx
      );

      if (!updateResult.updated) {
        const current = await findRequestById(input.requestId, tx);
        if (!current) {
          return { status: "not_found" } as const;
        }
        return {
          status: "conflict",
          currentStatus: current.status,
        } as const;
      }

      const updatedRequest = await findRequestById(input.requestId, tx);
      if (!updatedRequest) {
        return { status: "not_found" } as const;
      }

      const event = await appendWorkflowEvent(
        {
          requestId: input.requestId,
          actorId: input.actorId,
          fromStatus: input.expectedStatus,
          toStatus: input.newStatus,
        },
        tx
      );

      return {
        status: "updated",
        request: updatedRequest,
        event,
      } as const;
    });
  } catch (error) {
    throw translateDatabaseError(error);
  }
}
