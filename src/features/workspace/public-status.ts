import type { WorkspaceModeAvailability, WorkspaceType } from "@/types/workspace";
import { docs, setup } from "@/components/landing/links";

// Keep configuration details on the server, including in streamed component props.
export function publicStatus(type: WorkspaceType, mode: WorkspaceModeAvailability) {
  if (mode.enabled) {
    return { enabled: true, label: type === "cloud" ? "Google sign-in" : "Demo" } as const;
  }

  const cloud = type === "cloud";
  const needsSetup = cloud && mode.reason?.includes("not configured");
  return {
    enabled: false,
    label: needsSetup ? "Setup required" : "Unavailable",
    message: needsSetup
      ? "Cloud sign-in hasn’t been set up yet."
      : `The ${cloud ? "Cloud" : "Local"} workspace is unavailable on this server.`,
    guide: cloud ? docs + "/supabase-setup.md" : setup,
    action: cloud ? "Cloud setup guide" : "Run the demo locally",
  } as const;
}
