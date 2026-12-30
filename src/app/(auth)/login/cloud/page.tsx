import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { BrandLockup } from "@/components/brand";
import { validateSafeRedirectPath } from "@/config/auth.config";
import { getWorkspaceConfig } from "@/config/workspace.config";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
import { AuthBrandPanel } from "@/features/auth/components/auth-brand-panel";
import { GoogleSignInButton } from "@/features/auth/components/google-sign-in-button";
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

interface CloudLoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

async function CloudLoginContent({ searchParams }: CloudLoginPageProps) {
  const context = await resolveWorkspaceContext();
  if (context?.workspace === "cloud") {
    redirect("/dashboard");
  }

  const config = getWorkspaceConfig();
  const params = await searchParams;
  const nextPath = validateSafeRedirectPath(params.next, "/dashboard");

  return (
    <Card className="w-full max-w-md shadow-sm">
      <CardHeader className="space-y-3 text-center">
        <div className="mx-auto flex items-center gap-2">
          <Badge variant="secondary" className="gap-1.5 px-2.5 py-1">
            <AppIcon name="cloudWorkspace" size={14} />
            Cloud Workspace
          </Badge>
        </div>
        <div className="space-y-1.5">
          <CardTitle className="text-2xl font-semibold tracking-tight">
            Sign in with Google
          </CardTitle>
          <CardDescription>
            Access your authenticated personal workspace on {appConfig.name}.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {config.availability.cloud.enabled ? (
          <>
            <GoogleSignInButton nextPath={nextPath} />
            <p className="text-center text-xs text-muted-foreground">
              Protected by Supabase Authentication
            </p>
          </>
        ) : (
          <p role="alert" className="rounded-lg border border-dashed bg-muted/40 p-4 text-center text-xs text-muted-foreground">
            {config.availability.cloud.reason ??
              "Cloud Workspace is currently unavailable."}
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

export default function CloudLoginPage({ searchParams }: CloudLoginPageProps) {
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
                <Skeleton className="h-11 w-full" />
              </div>
            }
          >
            <CloudLoginContent searchParams={searchParams} />
          </Suspense>
        </div>

        <footer className="text-center text-xs text-muted-foreground">
          {appConfig.name} · Cloud Workspace
        </footer>
      </main>
    </div>
  );
}
