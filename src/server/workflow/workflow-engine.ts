import "server-only";

import {
  RequestStatus,
  type PrismaClient,
  type Request as PrismaRequest,
  type WorkflowEvent as PrismaWorkflowEvent,
} from "@prisma/client";
import { ERROR_CODES } from "@/constants/error-codes";
import type { WorkflowAction } from "@/constants/workflow-actions";
import { translateDatabaseError } from "@/server/database/database-error";
import { AppError } from "@/server/errors/app-error";
import { validateTransition } from "@/server/workflow/transition-validator";
import {
  createInvalidTransitionError,
  createWorkflowConflictError,
} from "@/server/workflow/workflow-errors";

export interface ExecuteTransitionInput {
  requestId: string;
  action: WorkflowAction;
  actorId: string;
  expectedStatus: RequestStatus;
  requireOwnerId?: string;
  db: PrismaClient;
}

export interface ExecuteTransitionResult {
  request: PrismaRequest;
  event: PrismaWorkflowEvent;
}

/**
 * Executes an already-authorized workflow transition atomically inside the
 * provided workspace Prisma client.
 *
 * Concurrency guarantee:
 * - Uses conditional `updateMany` guarded by `(id, status = expectedStatus)`
 *   (and `createdBy = requireOwnerId` for Creator-owned actions).
 * - If `count === 0`, distinguishes missing record (404) from stale/competing
 *   state change (409) without recording any event.
 * - Appends the corresponding `WorkflowEvent` inside the exact same transaction;
 *   if event insertion fails, SQLite rolls back the status change atomically.
 */
export async function executeTransition(
  input: ExecuteTransitionInput
): Promise<ExecuteTransitionResult> {
  const validation = validateTransition(input.expectedStatus, input.action);
  if (!validation.valid) {
    throw new AppError(
      validation.statusCode === 400
        ? ERROR_CODES.VALIDATION_ERROR
        : ERROR_CODES.INVALID_TRANSITION,
      validation.message,
      validation.statusCode
    );
  }

  try {
    return await input.db.$transaction(async (tx) => {
      const updateResult = await tx.request.updateMany({
        where: {
          id: input.requestId,
          status: validation.currentStatus,
          ...(input.requireOwnerId ? { createdBy: input.requireOwnerId } : {}),
        },
        data: {
          status: validation.targetStatus,
        },
      });

      if (updateResult.count === 0) {
        const current = await tx.request.findUnique({
          where: { id: input.requestId },
          select: { status: true, createdBy: true },
        });

        if (!current) {
          throw new AppError(
            ERROR_CODES.NOT_FOUND,
            "The requested resource was not found.",
            404
          );
        }

        if (
          input.requireOwnerId &&
          current.createdBy !== input.requireOwnerId
        ) {
          throw new AppError(
            ERROR_CODES.NOT_FOUND,
            "The requested resource was not found.",
            404
          );
        }

        // Re-validate against actual current status for precise conflict messaging
        const currentValidation = validateTransition(
          current.status,
          input.action
        );
        if (!currentValidation.valid) {
          throw createInvalidTransitionError(currentValidation.message);
        }

        throw createWorkflowConflictError(current.status);
      }

      const updatedRequest = await tx.request.findUnique({
        where: { id: input.requestId },
      });

      if (!updatedRequest) {
        throw new AppError(
          ERROR_CODES.NOT_FOUND,
          "The requested resource was not found.",
          404
        );
      }

      const event = await tx.workflowEvent.create({
        data: {
          requestId: input.requestId,
          actorId: input.actorId,
          fromStatus: validation.currentStatus,
          toStatus: validation.targetStatus,
        },
      });

      return { request: updatedRequest, event };
    });
  } catch (error) {
    throw translateDatabaseError(error);
  }
}
