import Image from "next/image";
import { redirect } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CloudIcon,
  LaptopIcon,
  Database01Icon,
  SecurityCheckIcon,
} from "@hugeicons/core-free-icons";
import { getWorkspaceConfig } from "@/config/workspace.config";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { PageContainer, PageSection, ResponsiveGrid } from "@/components/layout";
import { PageHeader } from "@/components/shared/page-header";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
import { RoleBadge } from "@/components/shared/role-badge";
import { CapabilityList } from "@/components/shared/capability-list";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { WorkspaceSwitcher } from "@/features/workspace/components/workspace-switcher";
import { appConfig } from "@/config/app.config";
import { USER_ROLES } from "@/constants/roles";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "RF";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

function isAllowedNextImageUrl(url: string | null): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "lh3.googleusercontent.com"
    );
  } catch {
    return false;
  }
}

export default async function DashboardPage() {
  // Always revalidate workspace context + identity inside the page boundary.
  const context = await resolveWorkspaceContext();
  if (!context) {
    redirect("/workspace");
  }

  const config = getWorkspaceConfig();
  const { user, workspace } = context;
  const isCloud = workspace === "cloud";
  const isReviewer = user.role === USER_ROLES.REVIEWER;
  const WorkspaceIcon = isCloud ? CloudIcon : LaptopIcon;

  const welcomeDescription = isCloud
    ? "Manage requests associated with your authenticated account."
    : "Explore RequestFlow safely using an isolated local demonstration identity.";

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="min-h-dvh min-w-0 bg-background"
    >
      <PageContainer className="space-y-8">
        <PageHeader
          title={appConfig.name}
          description={`${isCloud ? "Cloud Workspace" : "Local Workspace"} / Dashboard`}
          actions={
            <>
              <WorkspaceSwitcher
                currentWorkspace={workspace}
                availability={config.availability}
              />
              <ThemeSwitcher />
              <LogoutButton />
            </>
          }
        />

        <Card className="shadow-sm">
          <CardHeader>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-4">
                {isAllowedNextImageUrl(user.avatarUrl) ? (
                  <Image
                    src={user.avatarUrl}
                    alt={`${user.name} avatar`}
                    width={56}
                    height={56}
                    className="size-14 shrink-0 rounded-full border object-cover"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex size-14 shrink-0 items-center justify-center rounded-full border bg-muted text-lg font-semibold"
                  >
                    {getInitials(user.name)}
                  </div>
                )}

                <div className="min-w-0 space-y-1">
                  <CardTitle className="truncate text-xl">
                    Welcome, {user.name}
                  </CardTitle>
                  <CardDescription className="truncate">
                    {user.email}
                  </CardDescription>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {welcomeDescription}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <RoleBadge role={user.role} />
                <Badge variant="outline" className="gap-1.5 px-2.5 py-1">
                  <HugeiconsIcon
                    icon={WorkspaceIcon}
                    size={13}
                    aria-hidden="true"
                  />
                  {isCloud ? "Cloud" : "Local"}
                </Badge>
              </div>
            </div>
          </CardHeader>

          <CardContent className="border-t pt-5">
            <ResponsiveGrid variant="stats">
              <div className="rounded-xl border bg-background p-4">
                <p className="text-xs text-muted-foreground">Authentication</p>
                <p className="mt-1 text-sm font-semibold">
                  {isCloud ? "Google (Supabase)" : "Local demo session"}
                </p>
              </div>
              <div className="rounded-xl border bg-background p-4">
                <p className="text-xs text-muted-foreground">Data source</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                  <HugeiconsIcon
                    icon={Database01Icon}
                    size={15}
                    aria-hidden="true"
                  />
                  {isCloud ? "Cloud workspace DB" : "Local demo DB"}
                </p>
              </div>
              <div className="rounded-xl border bg-background p-4">
                <p className="text-xs text-muted-foreground">Current role</p>
                <p className="mt-1 text-sm font-semibold">{user.role}</p>
              </div>
              <div className="rounded-xl border bg-background p-4">
                <p className="text-xs text-muted-foreground">Workspace</p>
                <p className="mt-1 text-sm font-semibold">
                  {isCloud ? "Personal" : "Isolated demo"}
                </p>
              </div>
            </ResponsiveGrid>
          </CardContent>
        </Card>

        <PageSection
          title="Available capabilities"
          description={`${isReviewer ? "Reviewer" : "Creator"} permissions inside ${isCloud ? "Cloud Workspace" : "Local Workspace"}`}
        >
          <CapabilityList role={user.role} />
        </PageSection>

        <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-4">
          <HugeiconsIcon
            icon={SecurityCheckIcon}
            size={18}
            className="mt-0.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Sessions are strictly bound to their workspace and database. Cloud
            and Local workspaces share the exact same RBAC policies with zero
            data sharing between databases.
          </p>
        </div>
      </PageContainer>
    </main>
  );
}
