import type { Metadata } from "next";
import { Suspense } from "react";
import { Assurance, AuthShell } from "@/features/auth/components/auth-shell";
import { WorkspaceSelector } from "@/features/workspace/components/workspace-selector";
import { publicStatus } from "@/features/workspace/public-status";
import { getWorkspacePageState } from "@/server/workspace/workspace.service";

export const metadata: Metadata = {
  title: "Choose workspace",
};

async function WorkspaceContent() {
  const { availability, selectedWorkspace, context } = await getWorkspacePageState();

  return (
    <WorkspaceSelector
      availability={{
        cloud: publicStatus("cloud", availability.cloud),
        local: publicStatus("local", availability.local),
      }}
      selectedWorkspace={selectedWorkspace}
      activeWorkspace={context?.workspace ?? null}
    />
  );
}

export default function WorkspacePage() {
  return (
    <AuthShell>
      <div className="rf-choice">
        <div className="rf-auth-heading">
          <p className="rf-eyebrow">Workspace selection</p>
          <h1>Your workflow.<br /><span>Your workspace.</span></h1>
          <p>Choose how you want to experience RequestFlow.</p>
        </div>
        <Suspense fallback={
          <div className="rf-choices" role="status">
            <span className="sr-only">Checking workspaces…</span>
            <div className="rf-choice-card" />
            <div className="rf-choice-card" />
          </div>
        }>
          <WorkspaceContent />
        </Suspense>
        <Assurance>Separate workspaces. Isolated sessions. Protected data.</Assurance>
      </div>
    </AuthShell>
  );
}
