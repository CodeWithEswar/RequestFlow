import "server-only";

import { ERROR_CODES } from "@/constants/error-codes";
import { AppError } from "@/server/errors/app-error";
import type { AuthorizationDecision } from "@/types/authorization";

export * from "@/server/authorization/role-policy";
export * from "@/server/authorization/request-policy";
export * from "@/server/authorization/request-visibility";

/**
 * Converts a denied AuthorizationDecision into a structured AppError without
 * leaking private resource details.
 *
 * - UNAUTHENTICATED -> 401 UNAUTHORIZED
 * - RESOURCE_NOT_OWNED / RESOURCE_NOT_VISIBLE -> 404 NOT_FOUND (hides existence)
 * - ROLE_NOT_ALLOWED / PERMISSION_DENIED -> 403 FORBIDDEN
 */
export function toAuthorizationError(
  decision: Extract<AuthorizationDecision, { allowed: false }>
): AppError {
  switch (decision.reason) {
    case "UNAUTHENTICATED":
      return new AppError(
        ERROR_CODES.UNAUTHORIZED,
        "Authentication required.",
        401
      );

    case "RESOURCE_NOT_OWNED":
    case "RESOURCE_NOT_VISIBLE":
      return new AppError(
        ERROR_CODES.NOT_FOUND,
        "The requested resource was not found.",
        404
      );

    case "ROLE_NOT_ALLOWED":
    case "PERMISSION_DENIED":
      return new AppError(
        ERROR_CODES.FORBIDDEN,
        "You do not have permission to perform this action.",
        403
      );
  }
}
