import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  getWorkspaceConfig,
  isWorkspaceEnabled,
} from "@/config/workspace.config";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { readWorkspacePreference } from "@/server/workspace/workspace-cookie";
import { WORKSPACE_COOKIE_NAME } from "@/types/workspace";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Sign in",
};

async function LoginRedirect() {
  const context = await resolveWorkspaceContext();
  if (context) {
    redirect("/dashboard");
    return null;
  }

  const config = getWorkspaceConfig();
  const cookieStore = await cookies();
  const preferred = readWorkspacePreference(
    cookieStore.get(WORKSPACE_COOKIE_NAME)?.value
  );

  if (preferred === "cloud" && isWorkspaceEnabled("cloud", config)) {
    redirect("/login/cloud");
    return null;
  }
  if (preferred === "local" && isWorkspaceEnabled("local", config)) {
    redirect("/login/local");
    return null;
  }

  redirect("/workspace");
  return null;
}

export default function LoginIndexPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background">
      <Suspense fallback={<Skeleton className="h-10 w-40 rounded-xl" />}>
        <LoginRedirect />
      </Suspense>
    </main>
  );
}
