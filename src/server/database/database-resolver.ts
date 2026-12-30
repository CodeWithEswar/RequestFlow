import "server-only";

import type { PrismaClient } from "@prisma/client";
import { getCloudPrisma } from "@/server/database/cloud-prisma";
import { getLocalPrisma } from "@/server/database/local-prisma";
import type { WorkspaceType } from "@/types/workspace";

/**
 * Server-controlled database selector binding:
 * - "cloud" -> Supabase PostgreSQL (`src/generated/prisma-cloud`)
 * - "local" -> Isolated SQLite (`src/generated/prisma-local`)
 *
 * Both generated Prisma clients expose identical models, enums, and methods
 * for User, DemoSession, Request, and WorkflowEvent. Casting to the shared
 * PrismaClient contract avoids duplicating repositories and services while
 * keeping runtime connections completely isolated.
 *
 * Never accepts arbitrary URLs, filesystem paths, or untrusted client values.
 */
export function getDatabaseForWorkspace(
  workspace: WorkspaceType
): PrismaClient {
  if (workspace === "cloud") {
    return getCloudPrisma() as unknown as PrismaClient;
  }
  return getLocalPrisma() as unknown as PrismaClient;
}
