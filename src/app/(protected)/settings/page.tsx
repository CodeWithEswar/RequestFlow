import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { Settings01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { PageContainer } from "@/components/layout";
import { PageHeader } from "@/components/shared/page-header";
import { RoleBadge } from "@/components/shared/role-badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeSelector } from "./theme-selector";
import { PreferencesPanel } from "./preferences-panel";

export const metadata: Metadata = {
  title: "Settings",
};
import { SystemStatusPanel } from "./system-status-panel";
import { UserAvatar } from "@/components/shared/user-avatar";

async function SettingsContent() {
  const context = await resolveWorkspaceContext();
  if (!context) {
    redirect("/workspace");
  }

  const { user, workspace } = context;
  const isCloud = workspace === "cloud";
  const workspaceIconName = isCloud ? "cloudWorkspace" : "localWorkspace";

  return (
    <PageContainer className="@container space-y-4 py-4 sm:space-y-5 sm:py-6 lg:py-8">
      <PageHeader
        compactMobile
        icon={<HugeiconsIcon icon={Settings01Icon} size={18} aria-hidden="true" />}
        title="Settings"
        description="Personalize your workspace and check your connections."
      />
      <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-2 @5xl:gap-5">
        <div className="grid min-w-0 gap-4 @3xl:row-span-2 @3xl:grid-rows-subgrid @5xl:gap-5">
          <Card size="sm" className="rounded-xl @4xl:px-1 @4xl:py-5">
            <CardHeader className="gap-1">
              <h2 className="text-base font-semibold tracking-tight">Appearance</h2>
              <CardDescription className="text-[13px]">
                Choose a theme or follow your device.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ThemeSelector />
            </CardContent>
          </Card>

          <Card size="sm" className="self-start rounded-xl @4xl:px-1 @4xl:py-5">
            <CardHeader className="gap-1">
              <h2 className="text-base font-semibold tracking-tight">Workspace preferences</h2>
              <CardDescription className="text-[13px]">
                Changes save automatically in this browser.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PreferencesPanel role={user.role} />
            </CardContent>
          </Card>
        </div>

        <div className="grid min-w-0 gap-4 @3xl:row-span-2 @3xl:grid-rows-subgrid @5xl:gap-5">
          <Card size="sm" className="rounded-xl @4xl:px-1 @4xl:py-5">
            <CardHeader>
              <h2 className="text-base font-semibold tracking-tight">Account &amp; workspace</h2>
            </CardHeader>
            <CardContent className="@container/account space-y-4">
              <div className="flex items-center gap-3">
                <UserAvatar name={user.name} avatarUrl={user.avatarUrl} size="lg" className="size-10" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium [overflow-wrap:anywhere]">{user.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground [overflow-wrap:anywhere]">{user.email}</p>
                </div>
              </div>
              <div className="space-y-3 border-t pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] text-muted-foreground">Assigned role</span>
                  <RoleBadge role={user.role} />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted">
                      <AppIcon name={workspaceIconName} size={17} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium">{isCloud ? "Cloud workspace" : "Local workspace"}</p>
                      <p className="text-xs text-muted-foreground">
                        {isCloud ? "Google · PostgreSQL" : "Demo · SQLite"}
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/workspace"
                    aria-label="Change workspace"
                    className={buttonVariants({ variant: "outline", className: "rounded-lg px-2.5 text-xs" })}
                  >
                    <AppIcon name="workspaceSwitch" size={15} />
                    <span>Change<span className="hidden @sm/account:inline"> workspace</span></span>
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card size="sm" className="rounded-xl @4xl:px-1 @4xl:py-5">
            <CardContent>
              <SystemStatusPanel />
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <PageContainer className="space-y-6">
          <Skeleton className="h-12 w-48 motion-reduce:animate-none" />
          <Skeleton className="h-44 w-full rounded-xl motion-reduce:animate-none" />
          <Skeleton className="h-44 w-full rounded-xl motion-reduce:animate-none" />
        </PageContainer>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}
