import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { getWorkspaceConfig } from "@/config/workspace.config";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { AppShell, ShellSkeleton } from "@/components/shell";
import "@/components/shell/shell.css";

export const metadata = { robots: { index: false, follow: false } };

async function ShellGate({ children }: { children: ReactNode }) {
  const context = await resolveWorkspaceContext();
  if (!context) {
    redirect("/workspace");
  }

  const config = getWorkspaceConfig();
  const safeUser = {
    id: context.user.id,
    name: context.user.name,
    email: context.user.email,
    avatarUrl: context.user.avatarUrl,
    role: context.user.role,
    authSource: context.user.authSource,
    workspace: context.workspace,
  };

  return (
    <AppShell
      user={safeUser}
      workspace={context.workspace}
      availability={config.availability}
    >
      {children}
    </AppShell>
  );
}

export default function ProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <ShellGate>{children}</ShellGate>
    </Suspense>
  );
}
