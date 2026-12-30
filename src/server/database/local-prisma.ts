import "server-only";

import path from "node:path";
import { PrismaClient as LocalPrismaClient } from "@/generated/prisma-local";

const globalForLocalPrisma = globalThis as unknown as {
  rfLocalPrisma: LocalPrismaClient | undefined;
  rfLocalPrismaUrl: string | undefined;
};

function resolveLocalDatabaseUrl(): string {
  const raw = process.env.LOCAL_DATABASE_URL?.trim();
  if (raw) {
    if (raw.startsWith("file:")) {
      const filePart = raw.slice(5);
      // Preserve absolute paths and relative paths without forcing unexpected cwd shifts
      if (path.isAbsolute(filePart)) {
        return raw;
      }
      // Match prisma/local/schema.prisma relative base when configured as file:../...
      const resolved = path.resolve(process.cwd(), "prisma", "local", filePart);
      return `file:${resolved}`;
    }
    return raw;
  }

  // Default to the existing local demo database in prisma/requestflow-demo.db
  const defaultPath = path.resolve(
    process.cwd(),
    "prisma",
    "requestflow-demo.db"
  );
  return `file:${defaultPath}`;
}

/**
 * Dedicated Prisma client for Local Workspace data (isolated SQLite).
 * Never initializes Cloud PostgreSQL and never mutates `process.env.DATABASE_URL`.
 */
export function getLocalPrisma(): LocalPrismaClient {
  const url = resolveLocalDatabaseUrl();

  if (
    globalForLocalPrisma.rfLocalPrisma &&
    globalForLocalPrisma.rfLocalPrismaUrl === url
  ) {
    return globalForLocalPrisma.rfLocalPrisma;
  }

  const client = new LocalPrismaClient({
    datasources: {
      db: { url },
    },
    log:
      process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

  if (process.env.NODE_ENV !== "production") {
    globalForLocalPrisma.rfLocalPrisma = client;
    globalForLocalPrisma.rfLocalPrismaUrl = url;
  }

  return client;
}

export const localPrisma = getLocalPrisma();

export type { LocalPrismaClient };
