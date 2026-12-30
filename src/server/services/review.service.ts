import "server-only";

import { RequestStatus, type Prisma } from "@prisma/client";
import { USER_ROLES } from "@/constants/roles";
import {
  calculatePendingAgeMs,
} from "@/features/dashboard/utils/analytics-calculations";
import type {
  ReviewHistoryQuery,
  ReviewQueueQuery,
} from "@/features/review/schemas/review-query.schema";
import { toAuthorizationError } from "@/server/authorization/authorization.service";
import { buildRequestVisibilityWhere } from "@/server/authorization/request-visibility";
import type { WorkspaceContext } from "@/server/workspace/workspace-context";
import type {
  DecisionHistoryItem,
  DecisionHistoryResponse,
  ReviewQueueItem,
  ReviewQueueResponse,
} from "@/types/review";

function requireReviewerRole(context: WorkspaceContext) {
  if (context.user.role !== USER_ROLES.REVIEWER) {
    throw toAuthorizationError({
      allowed: false,
      reason: "ROLE_NOT_ALLOWED",
    });
  }
}

function computeProcessingMs(
  submittedAt: Date | null,
  decidedAt: Date | null
): number | null {
  if (!submittedAt || !decidedAt) return null;
  const diff = decidedAt.getTime() - submittedAt.getTime();
  return Number.isFinite(diff) && diff >= 0 ? diff : null;
}

/**
 * Authorized server-side Review Queue query.
 * - Strictly enforces Reviewer role (`403` for Creators).
 * - Applies centralized `buildRequestVisibilityWhere` BEFORE filtering/counting.
 * - Never exposes private drafts or cancelled requests without confirmed submission.
 * - Single bounded query with minimal `select` projections (zero N+1 queries).
 */
export async function listReviewQueueForWorkspace(
  context: WorkspaceContext,
  query: ReviewQueueQuery,
  now: Date = new Date()
): Promise<ReviewQueueResponse> {
  requireReviewerRole(context);

  const visibilityWhere = buildRequestVisibilityWhere(context.user);
  const clauses: Prisma.RequestWhereInput[] = [visibilityWhere];

  if (query.status !== "all") {
    clauses.push({ status: query.status as RequestStatus });
  }

  const trimmedSearch = query.search?.trim();
  if (trimmedSearch) {
    clauses.push({
      OR: [
        { id: { contains: trimmedSearch } },
        { title: { contains: trimmedSearch } },
        { description: { contains: trimmedSearch } },
        { creator: { name: { contains: trimmedSearch } } },
      ],
    });
  }

  const where: Prisma.RequestWhereInput =
    clauses.length === 1 ? clauses[0]! : { AND: clauses };

  // Fetch matching rows with minimal projections for accurate event-timestamp sorting.
  const rows = await context.db.request.findMany({
    where,
    select: {
      id: true,
      title: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      creator: {
        select: { name: true, avatarUrl: true },
      },
      workflowEvents: {
        select: {
          toStatus: true,
          occurredAt: true,
          actor: { select: { name: true, avatarUrl: true } },
        },
        orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      },
    },
    take: 500,
  });

  const enriched: ReviewQueueItem[] = rows.map((row) => {
    const submittedEvent = row.workflowEvents.find(
      (e) => e.toStatus === RequestStatus.Submitted
    );
    const decisionEvent = row.workflowEvents.find(
      (e) =>
        e.toStatus === RequestStatus.Approved ||
        e.toStatus === RequestStatus.Rejected
    );

    const submittedAtDate = submittedEvent?.occurredAt ?? row.createdAt;
    const waitingMs =
      row.status === RequestStatus.Submitted
        ? calculatePendingAgeMs(submittedAtDate, now)
        : null;

    return {
      id: row.id,
      title: row.title,
      status: row.status,
      creatorName: row.creator.name,
      creatorAvatarUrl: row.creator.avatarUrl,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      submittedAt: submittedAtDate.toISOString(),
      submissionTimestampSource: submittedEvent
        ? ("event" as const)
        : ("created_fallback" as const),
      waitingMs,
      decidedAt: decisionEvent ? decisionEvent.occurredAt.toISOString() : null,
      decidedByName: decisionEvent ? decisionEvent.actor.name : null,
      decidedByAvatarUrl: decisionEvent ? decisionEvent.actor.avatarUrl : null,
      processingTimeMs: computeProcessingMs(
        submittedEvent?.occurredAt ?? null,
        decisionEvent?.occurredAt ?? null
      ),
    };
  });

  // Deterministic allowlisted sorting
  enriched.sort((a, b) => {
    switch (query.sort) {
      case "newestSubmitted":
        return (
          b.submittedAt.localeCompare(a.submittedAt) || b.id.localeCompare(a.id)
        );
      case "recentlyUpdated":
        return (
          b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id)
        );
      case "recentlyDecided": {
        const ad = a.decidedAt ?? "";
        const bd = b.decidedAt ?? "";
        return bd.localeCompare(ad) || b.updatedAt.localeCompare(a.updatedAt);
      }
      case "titleAsc":
        return a.title.localeCompare(b.title) || a.id.localeCompare(b.id);
      case "oldestSubmitted":
      default:
        return (
          a.submittedAt.localeCompare(b.submittedAt) || a.id.localeCompare(b.id)
        );
    }
  });

  const total = enriched.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / query.pageSize);
  const start = (query.page - 1) * query.pageSize;
  const items = enriched.slice(start, start + query.pageSize);

  // Identify oldest pending request in the authorized queue for Review Studio chaining
  const oldestPending = await context.db.request.findFirst({
    where: {
      AND: [visibilityWhere, { status: RequestStatus.Submitted }],
    },
    select: { id: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  return {
    items,
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPreviousPage: query.page > 1 && totalPages > 0,
    },
    nextPendingId: oldestPending?.id ?? null,
  };
}

/**
 * Authorized decision history derived strictly from actual `Approved` / `Rejected`
 * WorkflowEvent records (never solely from current Request.status).
 */
export async function listDecisionHistoryForWorkspace(
  context: WorkspaceContext,
  query: ReviewHistoryQuery
): Promise<DecisionHistoryResponse> {
  requireReviewerRole(context);

  const visibilityWhere = buildRequestVisibilityWhere(context.user);
  const decisionStatuses: RequestStatus[] = query.decision
    ? [query.decision as RequestStatus]
    : [RequestStatus.Approved, RequestStatus.Rejected];

  const where: Prisma.WorkflowEventWhereInput = {
    toStatus: { in: decisionStatuses },
    request: visibilityWhere,
    ...(query.scope === "mine" ? { actorId: context.user.id } : {}),
  };

  const trimmedSearch = query.search?.trim();
  if (trimmedSearch) {
    where.request = {
      AND: [
        visibilityWhere,
        {
          OR: [
            { id: { contains: trimmedSearch } },
            { title: { contains: trimmedSearch } },
            { creator: { name: { contains: trimmedSearch } } },
          ],
        },
      ],
    };
  }

  const skip = (query.page - 1) * query.pageSize;

  const [events, total] = await Promise.all([
    context.db.workflowEvent.findMany({
      where,
      orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
      skip,
      take: query.pageSize,
      select: {
        id: true,
        requestId: true,
        toStatus: true,
        occurredAt: true,
        actor: {
          select: { id: true, name: true, role: true, avatarUrl: true },
        },
        request: {
          select: {
            id: true,
            title: true,
            status: true,
            creator: { select: { name: true, avatarUrl: true } },
            workflowEvents: {
              where: { toStatus: RequestStatus.Submitted },
              select: { occurredAt: true },
              orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
            },
          },
        },
      },
    }),
    context.db.workflowEvent.count({ where }),
  ]);

  const items: DecisionHistoryItem[] = events.map((event) => {
    const priorSubmission =
      event.request.workflowEvents.find(
        (sub) => sub.occurredAt.getTime() <= event.occurredAt.getTime()
      ) ?? null;

    return {
      id: event.id,
      requestId: event.request.id,
      requestTitle: event.request.title,
      requestStatus: event.request.status,
      creatorName: event.request.creator.name,
      creatorAvatarUrl: event.request.creator.avatarUrl,
      decision:
        event.toStatus === RequestStatus.Approved ? "Approved" : "Rejected",
      actor: {
        id: event.actor.id,
        name: event.actor.name,
        role: event.actor.role,
        avatarUrl: event.actor.avatarUrl,
      },
      occurredAt: event.occurredAt.toISOString(),
      processingTimeMs: computeProcessingMs(
        priorSubmission?.occurredAt ?? null,
        event.occurredAt
      ),
    };
  });

  const totalPages = total === 0 ? 0 : Math.ceil(total / query.pageSize);

  return {
    items,
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPreviousPage: query.page > 1 && totalPages > 0,
    },
  };
}
