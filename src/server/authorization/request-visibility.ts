import "server-only";

import { RequestStatus, type Prisma } from "@prisma/client";
import { USER_ROLES } from "@/constants/roles";
import type { AuthenticatedUser } from "@/server/auth/auth.types";
import type { RequestAuthContext } from "@/types/authorization";

const ALWAYS_REVIEWABLE_STATUSES: RequestStatus[] = [
  RequestStatus.Submitted,
  RequestStatus.Approved,
  RequestStatus.Rejected,
];

/**
 * Determines whether a request has entered the review process.
 * - Submitted / Approved / Rejected: always true.
 * - Draft: always false.
 * - Cancelled: true ONLY when WorkflowEvent history explicitly confirms it
 *   transitioned to or from Submitted. Ambiguous/missing history fails closed.
 */
export function hasRequestEnteredReview(request: RequestAuthContext): boolean {
  if (
    request.status === RequestStatus.Submitted ||
    request.status === RequestStatus.Approved ||
    request.status === RequestStatus.Rejected
  ) {
    return true;
  }

  if (request.status === RequestStatus.Cancelled) {
    if (!request.workflowEvents || request.workflowEvents.length === 0) {
      return false;
    }
    return request.workflowEvents.some(
      (event) =>
        event.toStatus === RequestStatus.Submitted ||
        event.fromStatus === RequestStatus.Submitted
    );
  }

  return false;
}

/**
 * Constructs a Prisma `where` scope enforcing request visibility at the
 * database layer. Fails closed for any unknown role.
 */
export function buildRequestVisibilityWhere(
  user: AuthenticatedUser
): Prisma.RequestWhereInput {
  if (user.role === USER_ROLES.CREATOR) {
    return {
      createdBy: user.id,
    };
  }

  if (user.role === USER_ROLES.REVIEWER) {
    return {
      OR: [
        {
          status: {
            in: ALWAYS_REVIEWABLE_STATUSES,
          },
        },
        {
          AND: [
            { status: RequestStatus.Cancelled },
            {
              workflowEvents: {
                some: {
                  OR: [
                    { toStatus: RequestStatus.Submitted },
                    { fromStatus: RequestStatus.Submitted },
                  ],
                },
              },
            },
          ],
        },
      ],
    };
  }

  // Fail closed for any unrecognized role
  return {
    id: { in: [] },
  };
}

export function buildWorkflowHistoryVisibilityWhere(
  user: AuthenticatedUser,
  requestId: string
): Prisma.WorkflowEventWhereInput {
  return {
    requestId,
    request: buildRequestVisibilityWhere(user),
  };
}
