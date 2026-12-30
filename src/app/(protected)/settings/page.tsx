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
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeSelector } from "./theme-selector";
import { PreferencesPanel } from "./preferences-panel";
import { SystemStatusPanel } from "./system-status-panel";
import { cn } from "@/lib/utils";

async function SettingsContent() {
  const context = await resolveWorkspaceContext();
  if (!context) {
    redirect("/workspace");
  }

  const { user, workspace } = context;
  const isCloud = workspace === "cloud";
  const workspaceIconName = isCloud ? "cloudWorkspace" : "localWorkspace";

  return (
    <PageContainer size="compact" className="space-y-6">
      <PageHeader
        icon={<HugeiconsIcon icon={Settings01Icon} size={18} aria-hidden="true" />}
        title="Settings"
        description="Manage supported preferences and review your active workspace."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance</CardTitle>
          <CardDescription>
            Choose how RequestFlow looks on this browser. Saved locally in your
            browser preferences.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ThemeSelector />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Workspace preferences</CardTitle>
          <CardDescription>
            Functional layout preferences stored in this browser.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PreferencesPanel role={user.role} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Account & workspace</CardTitle>
          <CardDescription>
            Roles and workspace isolation are enforced by the server.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Name</dt>
              <dd className="mt-1 font-medium">{user.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Email</dt>
              <dd className="mt-1 truncate font-medium">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Assigned role</dt>
              <dd className="mt-1">
                <RoleBadge role={user.role} />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Active workspace</dt>
              <dd className="mt-1 flex items-center gap-1.5 font-medium">
                <AppIcon name={workspaceIconName} size={15} />
                {isCloud
                  ? "Cloud Workspace (Google · Supabase PostgreSQL)"
                  : "Local Workspace (Demo · Isolated SQLite)"}
              </dd>
            </div>
          </dl>

          <div className="border-t pt-4">
            <Link
              href="/workspace"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm", className: "gap-2" })
              )}
            >
              <AppIcon name="workspaceSwitch" size={15} />
              Change workspace
            </Link>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">System status</CardTitle>
          <CardDescription>
            Live server-verified connectivity states for authentication,
            databases, migrations, and the workflow engine.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SystemStatusPanel />
        </CardContent>
      </Card>
    </PageContainer>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <PageContainer size="compact" className="space-y-6">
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
