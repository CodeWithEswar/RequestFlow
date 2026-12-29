import "server-only";

import { redirect } from "next/navigation";
import type { PrismaClient, Request as PrismaRequest, WorkflowEvent as PrismaWorkflowEvent } from "@prisma/client";
import type { Permission } from "@/constants/permissions";
import type { UserRole } from "@/constants/roles";
import { ERROR_CODES } from "@/constants/error-codes";
import { prisma } from "@/server/database/prisma";
import { AppError } from "@/server/errors/app-error";
import { getCurrentUser, requireUser } from "@/server/auth/current-user";
import type { AuthenticatedUser } from "@/server/auth/auth.types";
import {
  canReadRequest,
  hasPermission,
  toAuthorizationError,
} from "@/server/authorization/authorization.service";
import { findRequestByIdWithHistory } from "@/server/repositories/request.repository";

export type AuthorizedRequestWithHistory = PrismaRequest & {
  workflowEvents: PrismaWorkflowEvent[];
};

export async function requireAuthenticatedUser(): Promise<AuthenticatedUser> {
  return requireUser();
}

export async function requireRole(
  allowedRoles: readonly UserRole[],
  user?: AuthenticatedUser
): Promise<AuthenticatedUser> {
  const current = user ?? (await requireAuthenticatedUser());

  if (!allowedRoles.includes(current.role)) {
    throw toAuthorizationError({
      allowed: false,
      reason: "ROLE_NOT_ALLOWED",
    });
  }

  return current;
}

export async function requirePermission(
  permission: Permission,
  user?: AuthenticatedUser
): Promise<AuthenticatedUser> {
  const current = user ?? (await requireAuthenticatedUser());

  if (!hasPermission(current.role, permission)) {
    throw toAuthorizationError({
      allowed: false,
      reason: "PERMISSION_DENIED",
    });
  }

  return current;
}

/**
 * Loads a request and verifies read authorization. Returns 404 both when the
 * record does not exist AND when it is hidden from the current user (prevents
 * private resource enumeration / IDOR discovery).
 */
export async function requireRequestAccess(
  requestId: string,
  user?: AuthenticatedUser,
  client: PrismaClient = prisma
): Promise<{
  user: AuthenticatedUser;
  request: AuthorizedRequestWithHistory;
}> {
  const current = user ?? (await requireAuthenticatedUser());
  const request = await findRequestByIdWithHistory(requestId, client);

  if (!request) {
    throw new AppError(
      ERROR_CODES.NOT_FOUND,
      "The requested resource was not found.",
      404
    );
  }

  const decision = canReadRequest(current, request);
  if (!decision.allowed) {
    throw toAuthorizationError(decision);
  }

  return { user: current, request };
}

/**
 * Verifies the authenticated user is a Creator AND owns the target request.
 * Returns 403 for Reviewers, 404 when missing or owned by another Creator.
 */
export async function requireRequestOwnership(
  requestId: string,
  user?: AuthenticatedUser,
  client: PrismaClient = prisma
): Promise<{
  user: AuthenticatedUser;
  request: AuthorizedRequestWithHistory;
}> {
  const current = user ?? (await requireAuthenticatedUser());

  if (current.role !== "Creator") {
    throw toAuthorizationError({
      allowed: false,
      reason: "ROLE_NOT_ALLOWED",
    });
  }

  const request = await findRequestByIdWithHistory(requestId, client);
  if (!request || request.createdBy !== current.id) {
    throw new AppError(
      ERROR_CODES.NOT_FOUND,
      "The requested resource was not found.",
      404
    );
  }

  return { user: current, request };
}

/**
 * Server Component helper for role-gated workspace pages.
 * - Unauthenticated guests are redirected to `/login`.
 * - Authenticated users lacking the required role receive `{ allowed: false, user }`
 *   so the page can render `<AccessDenied />` cleanly without redirect loops.
 */
export async function checkPageAccess(
  allowedRoles: readonly UserRole[]
): Promise<
  | { allowed: true; user: AuthenticatedUser }
  | { allowed: false; user: AuthenticatedUser }
> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  if (!allowedRoles.includes(user.role)) {
    return { allowed: false, user };
  }

  return { allowed: true, user };
}
