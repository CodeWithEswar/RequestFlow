import { ERROR_CODES } from "@/constants/error-codes";
import { AppError } from "@/server/errors/app-error";
import type { RequestStatus } from "@/constants/request-status";

export function createInvalidTransitionError(message: string): AppError {
  return new AppError(ERROR_CODES.INVALID_TRANSITION, message, 409);
}

export function createWorkflowConflictError(
  currentStatus: RequestStatus
): AppError {
  return new AppError(
    ERROR_CODES.CONFLICT,
    `Request state changed concurrently and is now ${currentStatus}. Please refresh and try again.`,
    409
  );
}

export function createUnknownActionError(): AppError {
  return new AppError(
    ERROR_CODES.VALIDATION_ERROR,
    "The requested workflow action is not supported.",
    400
  );
}
