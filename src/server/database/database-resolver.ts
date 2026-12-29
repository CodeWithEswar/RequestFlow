import "server-only";

import type { PrismaClient } from "@prisma/client";
import { cloudPrisma } from "@/server/database/cloud-prisma";
import { localPrisma } from "@/server/database/local-prisma";
import type { WorkspaceType } from "@/types/workspace";

/**
 * Server-controlled database selector. Never accepts arbitrary URLs,
 * filesystem paths, or untrusted client identifiers.
 */
export function getDatabaseForWorkspace(
  workspace: WorkspaceType
): PrismaClient {
  return workspace === "cloud" ? cloudPrisma : localPrisma;
}
