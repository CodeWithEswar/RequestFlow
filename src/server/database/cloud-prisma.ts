import "server-only";

import { PrismaClient as CloudPrismaClient } from "@/generated/prisma-cloud";
import { ERROR_CODES } from "@/constants/error-codes";
import { AppError } from "@/server/errors/app-error";
import { isPostgresUrl } from "@/config/workspace.config";

const globalForCloudPrisma = globalThis as unknown as {
  rfCloudPrisma: CloudPrismaClient | undefined;
  rfCloudPrismaUrl: string | undefined;
};

/**
 * Returns the lazy singleton Prisma client for Cloud Workspace (Supabase PostgreSQL).
 *
 * Security invariants:
 * - Never initializes during Local-only operations.
 * - Never falls back to SQLite or mutates `process.env.DATABASE_URL`.
 * - Throws a structured 503 AppError when `CLOUD_DATABASE_URL` is missing or invalid.
 */
export function getCloudPrisma(): CloudPrismaClient {
  const url = process.env.CLOUD_DATABASE_URL?.trim();

  if (!isPostgresUrl(url)) {
    throw new AppError(
      ERROR_CODES.INTERNAL_ERROR,
      "Cloud PostgreSQL database is not configured.",
      503
    );
  }

  if (
    globalForCloudPrisma.rfCloudPrisma &&
    globalForCloudPrisma.rfCloudPrismaUrl === url
  ) {
    return globalForCloudPrisma.rfCloudPrisma;
  }

  const client = new CloudPrismaClient({
    datasources: {
      db: { url },
    },
    log:
      process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

  if (process.env.NODE_ENV !== "production") {
    globalForCloudPrisma.rfCloudPrisma = client;
    globalForCloudPrisma.rfCloudPrismaUrl = url;
  }

  return client;
}

export type { CloudPrismaClient };
