export type WorkspaceType = "cloud" | "local";

export const WORKSPACE_TYPES: readonly WorkspaceType[] = [
  "cloud",
  "local",
] as const;

export const WORKSPACE_COOKIE_NAME = "rf_workspace";

export interface WorkspaceModeAvailability {
  enabled: boolean;
  reason?: string;
}

export interface WorkspaceAvailability {
  cloud: WorkspaceModeAvailability;
  local: WorkspaceModeAvailability;
}
