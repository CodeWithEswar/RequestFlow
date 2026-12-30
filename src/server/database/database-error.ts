import "server-only";

import { Prisma } from "@prisma/client";
import { Prisma as CloudPrisma } from "@/generated/prisma-cloud";
import { Prisma as LocalPrisma } from "@/generated/prisma-local";
import { ERROR_CODES } from "@/constants/error-codes";
import { AppError } from "@/server/errors/app-error";

export interface PrismaKnownErrorLike {
  code: string;
  message: string;
}

export function isPrismaKnownError(
  error: unknown,
  code?: string
): error is PrismaKnownErrorLike {
  const isKnown =
    error instanceof Prisma.PrismaClientKnownRequestError ||
    error instanceof CloudPrisma.PrismaClientKnownRequestError ||
    error instanceof LocalPrisma.PrismaClientKnownRequestError;
  if (!isKnown) {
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
    isPrismaKnownError(error, "P2034") || isPrismaKnownError(error, "P1008")
  );
}

function isPrismaInitOrPanic(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientInitializationError ||
    error instanceof Prisma.PrismaClientRustPanicError ||
    error instanceof CloudPrisma.PrismaClientInitializationError ||
    error instanceof CloudPrisma.PrismaClientRustPanicError ||
    error instanceof LocalPrisma.PrismaClientInitializationError ||
    error instanceof LocalPrisma.PrismaClientRustPanicError
  );
}

/**
 * Translates known Prisma/database errors (across PostgreSQL & SQLite clients)
 * into safe, structured AppError instances without exposing raw SQL, hostnames,
 * credentials, stack traces, or internal constraint details.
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

  if (isPrismaInitOrPanic(error)) {
    return new AppError(
      ERROR_CODES.INTERNAL_ERROR,
      "The database service is currently unavailable.",
      503
    );
  }

  return error;
}
