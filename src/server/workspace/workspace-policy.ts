import "server-only";

import type { AuthSource } from "@/server/auth/auth.types";
import type { WorkspaceType } from "@/types/workspace";

const EXPECTED_AUTH_SOURCE: Record<WorkspaceType, AuthSource> = {
  cloud: "supabase",
  local: "demo",
};

export function getExpectedAuthSource(workspace: WorkspaceType): AuthSource {
  return EXPECTED_AUTH_SOURCE[workspace];
}

export function isSessionBoundToWorkspace(
  workspace: WorkspaceType,
  authSource: AuthSource
): boolean {
  return EXPECTED_AUTH_SOURCE[workspace] === authSource;
}
