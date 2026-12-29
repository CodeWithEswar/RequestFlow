import "server-only";

import type { WorkflowEvent as PrismaWorkflowEvent } from "@prisma/client";
import type {
  SerializedWorkflowEvent,
  WorkflowEvent,
} from "@/types/workflow";

export function toDomainWorkflowEvent(
  event: Pick<
    PrismaWorkflowEvent,
    "id" | "fromStatus" | "toStatus" | "actorId" | "occurredAt"
  >
): WorkflowEvent {
  return {
    id: event.id,
    fromStatus: event.fromStatus,
    toStatus: event.toStatus,
    actorId: event.actorId,
    occurredAt: event.occurredAt.toISOString(),
  };
}

export function toSerializedWorkflowEvent(
  event: PrismaWorkflowEvent
): SerializedWorkflowEvent {
  return {
    id: event.id,
    requestId: event.requestId,
    fromStatus: event.fromStatus,
    toStatus: event.toStatus,
    actorId: event.actorId,
    occurredAt: event.occurredAt.toISOString(),
  };
}
