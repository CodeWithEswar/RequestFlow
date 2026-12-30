import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { BrandLockup } from "@/components/brand";
import { getWorkspaceConfig } from "@/config/workspace.config";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
import { AuthBrandPanel } from "@/features/auth/components/auth-brand-panel";
import { DemoSignInPanel } from "@/features/auth/components/demo-sign-in-panel";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { appConfig } from "@/config/app.config";
import { cn } from "@/lib/utils";

async function LocalLoginContent() {
  const context = await resolveWorkspaceContext();
  if (context?.workspace === "local") {
    redirect("/dashboard");
  }

  const config = getWorkspaceConfig();

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="space-y-3 text-center">
        <div className="mx-auto flex items-center gap-2">
          <Badge variant="secondary" className="gap-1.5 px-2.5 py-1">
            <AppIcon name="localWorkspace" size={14} />
            Local Workspace
          </Badge>
        </div>
        <div className="space-y-1.5">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Explore locally
          </CardTitle>
          <CardDescription>
            Choose a seeded demonstration role with isolated local storage.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {config.availability.local.enabled ? (
          <DemoSignInPanel />
        ) : (
          <p
            role="alert"
            className="rounded-lg border border-dashed bg-muted/40 p-4 text-center text-xs text-muted-foreground"
          >
            {config.availability.local.reason ??
              "Local Workspace is unavailable on this server."}
          </p>
        )}

        <div className="border-t pt-4">
          <Link
            href="/workspace"
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "min-h-10 w-full gap-2 sm:min-h-9"
            )}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={15} aria-hidden="true" />
            Change workspace
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function LocalLoginPage() {
  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-2">
      <AuthBrandPanel />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex min-h-dvh flex-col justify-between p-4 sm:p-8"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="lg:hidden">
            <BrandLockup size="sm" />
          </div>
          <div className="ml-auto">
            <ThemeSwitcher />
          </div>
        </div>

        <div className="my-8 flex flex-1 items-center justify-center">
          <Suspense
            fallback={
              <div className="w-full max-w-md space-y-4 rounded-2xl border bg-card p-6">
                <Skeleton className="mx-auto h-6 w-36" />
                <Skeleton className="mx-auto h-7 w-52" />
                <Skeleton className="h-28 w-full" />
              </div>
            }
          >
            <LocalLoginContent />
          </Suspense>
        </div>

        <footer className="text-center text-xs text-muted-foreground">
          {appConfig.name} · Local Workspace
        </footer>
      </main>
    </div>
  );
}
