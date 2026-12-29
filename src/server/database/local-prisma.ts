import "server-only";

import { PrismaClient } from "@prisma/client";

const globalForLocalPrisma = globalThis as unknown as {
  rfLocalPrisma: PrismaClient | undefined;
};

function getLocalDatabaseUrl(): string {
  return (
    process.env.LOCAL_DATABASE_URL?.trim() || "file:./requestflow-demo.db"
  );
}

/**
 * Dedicated Prisma client for Local Workspace data (`requestflow-demo.db`).
 * Never mutates `process.env.DATABASE_URL` and never accesses the Cloud DB.
 */
export const localPrisma =
  globalForLocalPrisma.rfLocalPrisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: getLocalDatabaseUrl(),
      },
    },
    log:
      process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForLocalPrisma.rfLocalPrisma = localPrisma;
}
