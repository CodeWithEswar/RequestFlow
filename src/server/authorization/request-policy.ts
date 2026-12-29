import "server-only";

import { PERMISSIONS } from "@/constants/permissions";
import { hasPermission } from "@/server/authorization/role-policy";
import { hasRequestEnteredReview } from "@/server/authorization/request-visibility";
import type { AuthenticatedUser } from "@/server/auth/auth.types";
import type {
  AuthorizationDecision,
  RequestAuthContext,
} from "@/types/authorization";

const ALLOW: AuthorizationDecision = { allowed: true };

function deny(
  reason: Extract<AuthorizationDecision, { allowed: false }>["reason"]
): AuthorizationDecision {
  return { allowed: false, reason };
}

/**
 * Pure request-level authorization policies.
 * These check ONLY role permissions, ownership, and visibility.
 * Workflow status-transition eligibility belongs to Phase 06.
 */
export function canCreateRequest(
  user: AuthenticatedUser | null | undefined
): AuthorizationDecision {
  if (!user) return deny("UNAUTHENTICATED");
  return hasPermission(user.role, PERMISSIONS.REQUEST_CREATE)
    ? ALLOW
    : deny("PERMISSION_DENIED");
}

export function canReadRequest(
  user: AuthenticatedUser | null | undefined,
  request: RequestAuthContext
): AuthorizationDecision {
  if (!user) return deny("UNAUTHENTICATED");

  if (hasPermission(user.role, PERMISSIONS.REQUEST_READ_OWN)) {
    return request.createdBy === user.id
      ? ALLOW
      : deny("RESOURCE_NOT_OWNED");
  }

  if (hasPermission(user.role, PERMISSIONS.REQUEST_READ_REVIEWABLE)) {
    return hasRequestEnteredReview(request)
      ? ALLOW
      : deny("RESOURCE_NOT_VISIBLE");
  }

  return deny("PERMISSION_DENIED");
}

export function canSubmitRequest(
  user: AuthenticatedUser | null | undefined,
  request: RequestAuthContext
): AuthorizationDecision {
  if (!user) return deny("UNAUTHENTICATED");
  if (!hasPermission(user.role, PERMISSIONS.REQUEST_SUBMIT)) {
    return deny("PERMISSION_DENIED");
  }
  return request.createdBy === user.id ? ALLOW : deny("RESOURCE_NOT_OWNED");
}

export function canCancelRequest(
  user: AuthenticatedUser | null | undefined,
  request: RequestAuthContext
): AuthorizationDecision {
  if (!user) return deny("UNAUTHENTICATED");
  if (!hasPermission(user.role, PERMISSIONS.REQUEST_CANCEL)) {
    return deny("PERMISSION_DENIED");
  }
  return request.createdBy === user.id ? ALLOW : deny("RESOURCE_NOT_OWNED");
}

export function canApproveRequest(
  user: AuthenticatedUser | null | undefined,
  request: RequestAuthContext
): AuthorizationDecision {
  if (!user) return deny("UNAUTHENTICATED");
  if (!hasPermission(user.role, PERMISSIONS.REQUEST_APPROVE)) {
    return deny("PERMISSION_DENIED");
  }
  return hasRequestEnteredReview(request)
    ? ALLOW
    : deny("RESOURCE_NOT_VISIBLE");
}

export function canRejectRequest(
  user: AuthenticatedUser | null | undefined,
  request: RequestAuthContext
): AuthorizationDecision {
  if (!user) return deny("UNAUTHENTICATED");
  if (!hasPermission(user.role, PERMISSIONS.REQUEST_REJECT)) {
    return deny("PERMISSION_DENIED");
  }
  return hasRequestEnteredReview(request)
    ? ALLOW
    : deny("RESOURCE_NOT_VISIBLE");
}

export function canReadWorkflowHistory(
  user: AuthenticatedUser | null | undefined,
  request: RequestAuthContext
): AuthorizationDecision {
  if (!user) return deny("UNAUTHENTICATED");
  if (!hasPermission(user.role, PERMISSIONS.WORKFLOW_HISTORY_READ)) {
    return deny("PERMISSION_DENIED");
  }
  return canReadRequest(user, request);
}
