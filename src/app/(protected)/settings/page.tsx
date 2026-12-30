import Link from "next/link";
import { redirect } from "next/navigation";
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
import { ThemeSelector } from "./theme-selector";
import { cn } from "@/lib/utils";

export default async function SettingsPage() {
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
        title="Settings"
        description="Manage supported appearance preferences and review your active workspace."
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance</CardTitle>
          <CardDescription>
            Choose how RequestFlow looks on this browser. Stored locally in
            your browser preferences.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ThemeSelector />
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
                  ? "Cloud Workspace (Google)"
                  : "Local Workspace (Demo)"}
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
    </PageContainer>
  );
}
