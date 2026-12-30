import { Suspense } from "react";
import { connection } from "next/server";
import Image from "next/image";
import { getWorkspaceConfig } from "@/config/workspace.config";
import { ILLUSTRATION_ASSETS } from "@/lib/assets";
import { currentWorkspace } from "./entry";
import { publicStatus } from "@/features/workspace/public-status";
import { WorkspaceAction } from "./workspace-actions";
import { Reveal } from "./reveal";

export async function DemoNote() {
  await connection();
  return getWorkspaceConfig().availability.local.enabled
    ? "Try the Local demo without a Google account."
    : "Explore the interactive demo without signing in.";
}

async function Actions({ type }: { type: "cloud" | "local" }) {
  const current = await currentWorkspace();
  const policy = publicStatus(type, getWorkspaceConfig().availability[type]);
  if (!policy.enabled) {
    return (
      <>
        <p className="mb-3 text-sm text-muted-foreground">{policy.message}</p>
        <a className="rf-btn rf-secondary" href={policy.guide}>
          {policy.action}
        </a>
      </>
    );
  }
  return <WorkspaceAction type={type} current={current} />;
}

export function Workspaces() {
  return (
    <Reveal className="rf-workspaces">
      {(["cloud", "local"] as const).map(type => (
        <article key={type}>
          <Image src={type === "cloud" ? ILLUSTRATION_ASSETS.cloudWorkspace : ILLUSTRATION_ASSETS.localWorkspace}
            width={180} height={96} unoptimized alt="" className="rf-workspace-art" />
          <h3>{type === "cloud" ? "Cloud Workspace" : "Local Workspace"}</h3>
          <p className="mt-2 mb-6 text-sm leading-relaxed text-muted-foreground">
            {type === "cloud"
              ? "Sign in with Google to manage requests online. Your role determines which requests you can view and review."
              : "Try creating and reviewing sample requests in a separate local database. No Google account required."}
          </p>
          <div className="mt-auto">
            <Suspense fallback={<a href="/workspace" className="rf-btn rf-secondary">Choose workspace</a>}>
              <Actions type={type} />
            </Suspense>
          </div>
        </article>
      ))}
    </Reveal>
  );
}
