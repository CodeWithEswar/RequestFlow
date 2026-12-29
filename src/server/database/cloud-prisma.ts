import "server-only";

import { PrismaClient } from "@prisma/client";

const globalForCloudPrisma = globalThis as unknown as {
  rfCloudPrisma: PrismaClient | undefined;
};

function getCloudDatabaseUrl(): string {
  return (
    process.env.CLOUD_DATABASE_URL?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    "file:./requestflow.db"
  );
}

/**
 * Dedicated Prisma client for Cloud Workspace data (`requestflow.db`).
 * Never mutates `process.env.DATABASE_URL` and never accesses the Local DB.
 */
export const cloudPrisma =
  globalForCloudPrisma.rfCloudPrisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: getCloudDatabaseUrl(),
      },
    },
    log:
      process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForCloudPrisma.rfCloudPrisma = cloudPrisma;
}
