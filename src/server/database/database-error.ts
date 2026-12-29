import "server-only";

import { Prisma } from "@prisma/client";
import { ERROR_CODES } from "@/constants/error-codes";
import { AppError } from "@/server/errors/app-error";

export function isPrismaKnownError(
  error: unknown,
  code?: string
): error is Prisma.PrismaClientKnownRequestError {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return false;
  }
  return code === undefined ? true : error.code === code;
}

export function isUniqueConstraintError(error: unknown): boolean {
  return isPrismaKnownError(error, "P2002");
}

export function isForeignKeyConstraintError(error: unknown): boolean {
  return isPrismaKnownError(error, "P2003");
}

export function isRecordNotFoundError(error: unknown): boolean {
  return isPrismaKnownError(error, "P2025");
}

export function isWriteConflictError(error: unknown): boolean {
  return (
    isPrismaKnownError(error, "P2034") ||
    isPrismaKnownError(error, "P1008")
  );
}

/**
 * Translates known Prisma/database errors into safe, structured AppError instances
 * without exposing raw SQL, stack traces, or internal constraint details.
 * Unexpected errors are rethrown unchanged so callers can handle or log them.
 */
export function translateDatabaseError(error: unknown): unknown {
  if (error instanceof AppError) {
    return error;
  }

  if (isUniqueConstraintError(error)) {
    return new AppError(
      ERROR_CODES.CONFLICT,
      "A record with this unique value already exists.",
      409
    );
  }

  if (isForeignKeyConstraintError(error)) {
    return new AppError(
      ERROR_CODES.CONFLICT,
      "This operation violates a database relationship constraint.",
      409
    );
  }

  if (isRecordNotFoundError(error)) {
    return new AppError(
      ERROR_CODES.NOT_FOUND,
      "The requested record was not found.",
      404
    );
  }

  if (isWriteConflictError(error)) {
    return new AppError(
      ERROR_CODES.CONFLICT,
      "A concurrent database update occurred. Please try again.",
      409
    );
  }

  if (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientRustPanicError
  ) {
    return new AppError(
      ERROR_CODES.INTERNAL_ERROR,
      "The database service is currently unavailable.",
      503
    );
  }

  return error;
}
