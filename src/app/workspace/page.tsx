import { Suspense } from "react";
import { redirect } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { SecurityCheckIcon } from "@hugeicons/core-free-icons";
import { PageContainer } from "@/components/layout";
import { BrandLockup } from "@/components/brand";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkspaceSelector } from "@/features/workspace/components/workspace-selector";
import { getWorkspacePageState } from "@/server/workspace/workspace.service";
import { appConfig } from "@/config/app.config";
import { PATTERN_ASSETS } from "@/lib/assets";

async function WorkspaceContent() {
  const { availability, selectedWorkspace, context } =
    await getWorkspacePageState();

  if (context) {
    redirect("/dashboard");
  }

  return (
    <WorkspaceSelector
      availability={availability}
      selectedWorkspace={selectedWorkspace}
    />
  );
}

export default function WorkspacePage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="relative flex min-h-dvh flex-col bg-background"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{ backgroundImage: `url(${PATTERN_ASSETS.workflowGrid})` }}
      />

      <header className="relative z-10 border-b bg-background/90 backdrop-blur-xs">
        <PageContainer className="flex items-center justify-between gap-4 py-3.5 lg:py-3.5">
          <BrandLockup size="sm" subtitle="Workspace setup" />
          <ThemeSwitcher />
        </PageContainer>
      </header>

      <PageContainer
        size="default"
        className="relative z-10 flex flex-1 flex-col justify-center space-y-10 py-10 lg:py-16"
      >
        <div className="mx-auto max-w-2xl space-y-3 text-center">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
            Your workflow. Your workspace.
          </h1>
          <p className="mx-auto max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
            Choose how you want to experience {appConfig.name}. Each workspace
            uses isolated sessions and separate server-side SQLite storage.
          </p>
        </div>

        <div className="mx-auto w-full max-w-4xl">
          <Suspense
            fallback={
              <div className="grid gap-4 md:grid-cols-2 md:gap-6">
                <Skeleton className="h-96 w-full rounded-2xl motion-reduce:animate-none" />
                <Skeleton className="h-96 w-full rounded-2xl motion-reduce:animate-none" />
              </div>
            }
          >
            <WorkspaceContent />
          </Suspense>
        </div>
      </PageContainer>

      <footer className="relative z-10 border-t bg-background/90 py-5">
        <PageContainer className="flex flex-wrap items-center justify-center gap-2 py-0 text-xs text-muted-foreground lg:py-0">
          <HugeiconsIcon
            icon={SecurityCheckIcon}
            size={15}
            aria-hidden="true"
          />
          <span>Separate workspaces. Secure identities.</span>
        </PageContainer>
      </footer>
    </main>
  );
}
