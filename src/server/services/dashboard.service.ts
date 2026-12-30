import "server-only";

import { RequestStatus, type Prisma } from "@prisma/client";
import { USER_ROLES } from "@/constants/roles";
import {
  buildRequestVisibilityWhere,
} from "@/server/authorization/request-visibility";
import {
  getRequestStatusSummary,
} from "@/server/repositories/request.repository";
import type { WorkspaceContext } from "@/server/workspace/workspace-context";

export interface CreatorDashboardSummary {
  role: "Creator";
  workspace: "cloud" | "local";
  total: number;
  byStatus: Record<RequestStatus, number>;
}

export interface ReviewerDashboardSummary {
  role: "Reviewer";
  workspace: "cloud" | "local";
  pendingReview: number;
  visibleTotal: number;
  byStatus: {
    Submitted: number;
    Approved: number;
    Rejected: number;
    Cancelled: number;
  };
  myDecisions: {
    approved: number;
    rejected: number;
  };
}

export type DashboardSummary =
  | CreatorDashboardSummary
  | ReviewerDashboardSummary;

export interface DashboardActivityItem {
  id: string;
  requestId: string;
  requestTitle: string;
  requestStatus: RequestStatus;
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  actor: {
    id: string;
    name: string;
    role: string;
  };
  occurredAt: string;
}

export async function getDashboardSummaryForWorkspace(
  context: WorkspaceContext
): Promise<DashboardSummary> {
  const visibilityWhere = buildRequestVisibilityWhere(context.user);
  const summary = await getRequestStatusSummary(
    { visibilityWhere },
    context.db
  );

  if (context.user.role === USER_ROLES.CREATOR) {
    return {
      role: "Creator",
      workspace: context.workspace,
      total: summary.total,
      byStatus: summary.byStatus,
    };
  }

  // Distinctly calculate decisions made by THIS Reviewer vs global visible totals.
  const myDecisionRows = await context.db.workflowEvent.groupBy({
    by: ["toStatus"],
    where: {
      actorId: context.user.id,
      toStatus: {
        in: [RequestStatus.Approved, RequestStatus.Rejected],
      },
      request: visibilityWhere,
    },
    _count: {
      toStatus: true,
    },
  });

  let approvedByMe = 0;
  let rejectedByMe = 0;
  for (const row of myDecisionRows) {
    if (row.toStatus === RequestStatus.Approved) {
      approvedByMe = row._count.toStatus;
    } else if (row.toStatus === RequestStatus.Rejected) {
      rejectedByMe = row._count.toStatus;
    }
  }

  return {
    role: "Reviewer",
    workspace: context.workspace,
    pendingReview: summary.byStatus.Submitted,
    visibleTotal: summary.total,
    byStatus: {
      Submitted: summary.byStatus.Submitted,
      Approved: summary.byStatus.Approved,
      Rejected: summary.byStatus.Rejected,
      Cancelled: summary.byStatus.Cancelled,
    },
    myDecisions: {
      approved: approvedByMe,
      rejected: rejectedByMe,
    },
  };
}

export async function getDashboardActivityForWorkspace(
  context: WorkspaceContext,
  limit = 10
): Promise<DashboardActivityItem[]> {
  const boundedLimit = Math.min(50, Math.max(1, Math.floor(limit)));
  const visibilityWhere: Prisma.RequestWhereInput =
    buildRequestVisibilityWhere(context.user);

  const events = await context.db.workflowEvent.findMany({
    where: {
      request: visibilityWhere,
    },
    orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
    take: boundedLimit,
    include: {
      actor: {
        select: { id: true, name: true, role: true },
      },
      request: {
        select: { id: true, title: true, status: true },
      },
    },
  });

  return events.map((event) => ({
    id: event.id,
    requestId: event.request.id,
    requestTitle: event.request.title,
    requestStatus: event.request.status,
    fromStatus: event.fromStatus,
    toStatus: event.toStatus,
    actor: {
      id: event.actor.id,
      name: event.actor.name,
      role: event.actor.role,
    },
    occurredAt: event.occurredAt.toISOString(),
  }));
}
