import "server-only";

import type { PrismaClient, RequestStatus } from "@prisma/client";
import { REQUEST_STATUSES } from "@/constants/request-status";
import { ALL_WORKFLOW_ACTIONS } from "@/constants/workflow-actions";
import { TRANSITION_REGISTRY } from "@/server/workflow/transition-registry";
import { toSerializedWorkflowEvent } from "@/server/mappers/workflow-event.mapper";
import type {
  HistoryConsistencyReport,
  SerializedWorkflowEvent,
} from "@/types/workflow";

function isRegisteredEdge(
  fromStatus: RequestStatus | null,
  toStatus: RequestStatus
): boolean {
  if (fromStatus === null) {
    return toStatus === REQUEST_STATUSES.DRAFT;
  }

  return ALL_WORKFLOW_ACTIONS.some((action) => {
    const def = TRANSITION_REGISTRY[action];
    return (
      def.targetStatus === toStatus &&
      (def.allowedFrom as readonly RequestStatus[]).includes(fromStatus)
    );
  });
}

/**
 * Checks whether a request's chronological workflow event history forms a
 * coherent lifecycle matching the authoritative transition registry.
 * Reports inconsistencies without mutating or rewriting records.
 */
export function checkHistoryConsistency(
  requestId: string,
  currentStatus: RequestStatus,
  events: readonly {
    requestId: string;
    fromStatus: RequestStatus | null;
    toStatus: RequestStatus;
  }[]
): HistoryConsistencyReport {
  const issues: string[] = [];

  if (events.length === 0) {
    return { consistent: true, issues };
  }

  for (let i = 0; i < events.length; i += 1) {
    const event = events[i]!;

    if (event.requestId !== requestId) {
      issues.push(`Event at index ${i} belongs to a different request.`);
    }

    if (!isRegisteredEdge(event.fromStatus, event.toStatus)) {
      issues.push(
        `Event at index ${i} records unregistered transition ${event.fromStatus ?? "null"} -> ${event.toStatus}.`
      );
    }

    if (i > 0) {
      const previous = events[i - 1]!;
      if (event.fromStatus !== previous.toStatus) {
        issues.push(
          `Event chain mismatch at index ${i}: expected fromStatus ${previous.toStatus}, got ${event.fromStatus ?? "null"}.`
        );
      }
    }
  }

  const last = events[events.length - 1]!;
  if (last.toStatus !== currentStatus) {
    issues.push(
      `Latest event status (${last.toStatus}) does not match request status (${currentStatus}).`
    );
  }

  return {
    consistent: issues.length === 0,
    issues,
  };
}

/**
 * Fetches chronological workflow events for a single request with sanitized
 * actor display names in a single DB query (no N+1 lookups, no private fields).
 * Callers must authorize access to the parent request first.
 */
export async function getWorkflowHistoryEvents(
  requestId: string,
  db: PrismaClient
): Promise<SerializedWorkflowEvent[]> {
  const rows = await db.workflowEvent.findMany({
    where: { requestId },
    orderBy: [{ occurredAt: "asc" }, { id: "asc" }],
    include: {
      actor: {
        select: {
          name: true,
          role: true,
          avatarUrl: true,
        },
      },
    },
  });

  return rows.map((row) => ({
    ...toSerializedWorkflowEvent(row),
    actorName: row.actor.name,
    actorRole: row.actor.role,
    actorAvatarUrl: row.actor.avatarUrl,
  }));
}
