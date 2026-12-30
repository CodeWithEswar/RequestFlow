"use client";

import { SidebarHeader } from "@/components/shell/sidebar-header";
import { SidebarNavigation } from "@/components/shell/sidebar-navigation";
import { SidebarFooter } from "@/components/shell/sidebar-footer";
import { designConfig } from "@/config/design.config";
import type {
  NavigationGroup,
  NavigationItem,
} from "@/config/navigation.config";
import type { AuthenticatedUser } from "@/server/auth/auth.types";
import type { DashboardSummary } from "@/server/services/dashboard.service";
import type {
  WorkspaceAvailability,
  WorkspaceType,
} from "@/types/workspace";

interface AppSidebarProps {
  user: AuthenticatedUser;
  workspace: WorkspaceType;
  availability: WorkspaceAvailability;
  groups: NavigationGroup[];
  isActive: (item: Pick<NavigationItem, "href" | "exact">) => boolean;
  summary?: DashboardSummary;
  collapsed: boolean;
}

export function AppSidebar({
  user,
  workspace,
  availability,
  groups,
  isActive,
  summary,
  collapsed,
}: AppSidebarProps) {
  const width = collapsed
    ? `${designConfig.layout.collapsedSidebarWidth}px`
    : `clamp(224px, 19vw, ${designConfig.layout.sidebarWidth}px)`;

  return (
    <aside
      id="workspace-sidebar"
      aria-label="Workspace sidebar"
      style={{ width }}
      className="hidden h-full min-h-0 shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out motion-reduce:transition-none lg:flex"
    >
      <SidebarHeader collapsed={collapsed} />
      <SidebarNavigation
        groups={groups}
        isActive={isActive}
        summary={summary}
        collapsed={collapsed}
      />
      <SidebarFooter
        user={user}
        workspace={workspace}
        availability={availability}
        collapsed={collapsed}
      />
    </aside>
  );
}
