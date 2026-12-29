import "server-only";

import { cookies } from "next/headers";
import {
  assertWorkspaceEnabled,
  getWorkspaceConfig,
} from "@/config/workspace.config";
import { WORKSPACE_COOKIE_NAME, type WorkspaceType } from "@/types/workspace";
import { readWorkspacePreference } from "@/server/workspace/workspace-cookie";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";

export async function getWorkspacePageState() {
  const config = getWorkspaceConfig();
  const cookieStore = await cookies();
  const selectedWorkspace = readWorkspacePreference(
    cookieStore.get(WORKSPACE_COOKIE_NAME)?.value
  );
  const context = await resolveWorkspaceContext();

  return {
    availability: config.availability,
    selectedWorkspace,
    context,
  };
}

export function verifyWorkspaceSelection(workspace: WorkspaceType) {
  const config = getWorkspaceConfig();
  assertWorkspaceEnabled(workspace, config);
  return config;
}
