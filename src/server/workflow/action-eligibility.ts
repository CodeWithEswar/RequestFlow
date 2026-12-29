import {
  ALL_WORKFLOW_ACTIONS,
  type WorkflowAction,
} from "@/constants/workflow-actions";
import { hasPermission } from "@/lib/permissions";
import { TRANSITION_REGISTRY } from "@/server/workflow/transition-registry";
import { validateTransition } from "@/server/workflow/transition-validator";
import { REQUEST_STATUSES } from "@/constants/request-status";
import type { AuthenticatedUser } from "@/server/auth/auth.types";
import type { RequestAuthContext } from "@/types/authorization";
import type { WorkflowActionEligibility } from "@/types/workflow";

function canUserAccessRequest(
  user: AuthenticatedUser,
  request: RequestAuthContext
): boolean {
  if (user.role === "Creator") {
    return request.createdBy === user.id;
  }
  if (user.role === "Reviewer") {
    if (
      request.status === REQUEST_STATUSES.SUBMITTED ||
      request.status === REQUEST_STATUSES.APPROVED ||
      request.status === REQUEST_STATUSES.REJECTED
    ) {
      return true;
    }
    if (request.status === REQUEST_STATUSES.CANCELLED) {
      return Boolean(
        request.workflowEvents?.some(
          (event) =>
            event.toStatus === REQUEST_STATUSES.SUBMITTED ||
            event.fromStatus === REQUEST_STATUSES.SUBMITTED
        )
      );
    }
    return false;
  }
  return false;
}

/**
 * Computes currently eligible workflow actions for an authenticated user and
 * a specific request by combining workspace availability, RBAC, ownership,
 * visibility, and the authoritative transition registry.
 *
 * Returns an empty list for resources the user is not permitted to access.
 * Always revalidate server-side when executing a mutation.
 */
export function getActionEligibility(
  user: AuthenticatedUser | null | undefined,
  request: RequestAuthContext,
  options?: { workspaceAvailable?: boolean }
): WorkflowActionEligibility[] {
  if (!user || !canUserAccessRequest(user, request)) {
    return [];
  }

  const workspaceAvailable = options?.workspaceAvailable ?? true;

  return ALL_WORKFLOW_ACTIONS.map((action: WorkflowAction) => {
    const def = TRANSITION_REGISTRY[action];

    if (!workspaceAvailable) {
      return {
        action,
        allowed: false,
        targetStatus: def.targetStatus,
        reason: "This workspace is currently unavailable.",
      };
    }

    if (!hasPermission(user.role, def.requiredPermission)) {
      return {
        action,
        allowed: false,
        targetStatus: def.targetStatus,
        reason: "Your role does not permit this action.",
      };
    }

    if (def.requiresOwnership && request.createdBy !== user.id) {
      return {
        action,
        allowed: false,
        targetStatus: def.targetStatus,
        reason: "Only the request creator can perform this action.",
      };
    }

    const validation = validateTransition(request.status, action);
    if (!validation.valid) {
      return {
        action,
        allowed: false,
        targetStatus: def.targetStatus,
        reason: validation.message,
      };
    }

    return {
      action,
      allowed: true,
      targetStatus: def.targetStatus,
    };
  });
}
