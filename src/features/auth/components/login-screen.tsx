import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft02Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { getWorkspaceConfig } from "@/config/workspace.config";
import { validateSafeRedirectPath } from "@/config/auth.config";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { publicStatus } from "@/features/workspace/public-status";
import type { WorkspaceType } from "@/types/workspace";
import { AuthBrandPanel } from "./auth-brand-panel";
import { AuthShell, Assurance } from "./auth-shell";
import { GoogleSignInButton } from "./google-sign-in-button";
import { DemoSignInPanel } from "./demo-sign-in-panel";

interface LoginProps {
  workspace: WorkspaceType;
  searchParams?: Promise<{ next?: string }>;
}

async function LoginControls({ workspace, searchParams }: LoginProps) {
  const context = await resolveWorkspaceContext();
  if (context?.workspace === workspace) redirect("/dashboard");

  const status = publicStatus(workspace, getWorkspaceConfig().availability[workspace]);
  if (!status.enabled) {
    return (
      <div className="rf-unavailable">
        <p role="status">{status.message}</p>
        <a className="rf-btn rf-secondary" href={status.guide}>{status.action}</a>
      </div>
    );
  }

  if (workspace === "local") return <DemoSignInPanel />;

  const nextPath = validateSafeRedirectPath((await searchParams)?.next, "/dashboard");
  return (
    <>
      <GoogleSignInButton nextPath={nextPath} />
      <Assurance>Protected by Supabase Authentication</Assurance>
    </>
  );
}

export function LoginScreen(props: LoginProps) {
  const cloud = props.workspace === "cloud";
  return (
    <AuthShell>
      <div className="rf-login">
        <AuthBrandPanel />
        <div className="rf-login-panel">
          <Link className="rf-back" href="/workspace">
            <HugeiconsIcon icon={ArrowLeft02Icon} size={16} aria-hidden />
            Workspaces
          </Link>
          <div className="rf-login-label" data-workspace={props.workspace}>
            <AppIcon name={cloud ? "cloudWorkspace" : "localWorkspace"} size={18} />
            {cloud ? "Cloud Workspace" : "Local Workspace"}
          </div>
          <h1>{cloud ? "Welcome back." : "Choose an account."}</h1>
          <p>{cloud ? "Sign in with Google to access your workspace." : "Try either side of the workflow with a demo account."}</p>
          <Suspense fallback={<div className="rf-login-placeholder" role="status">Checking workspace…</div>}>
            <LoginControls {...props} />
          </Suspense>
        </div>
      </div>
    </AuthShell>
  );
}
