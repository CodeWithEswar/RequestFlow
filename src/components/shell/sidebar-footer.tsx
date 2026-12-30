"use client";

import { WorkspaceSwitcher } from "@/features/workspace/components/workspace-switcher";
import { ProfileMenu } from "@/components/shell/profile-menu";
import { cn } from "@/lib/utils";
import type { AuthenticatedUser } from "@/server/auth/auth.types";
import type {
  WorkspaceAvailability,
  WorkspaceType,
} from "@/types/workspace";

interface SidebarFooterProps {
  user: AuthenticatedUser;
  workspace: WorkspaceType;
  availability: WorkspaceAvailability;
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function SidebarFooter({
  user,
  workspace,
  availability,
  collapsed = false,
  onNavigate,
}: SidebarFooterProps) {
  return (
    <div
      className={cn(
        "rf-sidebar-footer flex shrink-0 flex-col gap-1.5 border-t border-sidebar-border",
        collapsed && "items-center"
      )}
    >
      <WorkspaceSwitcher
        currentWorkspace={workspace}
        availability={availability}
        variant={collapsed ? "collapsed" : "sidebar"}
        className={collapsed ? undefined : "rf-sidebar-workspace"}
      />
      <ProfileMenu
        user={user}
        workspace={workspace}
        collapsed={collapsed}
        onNavigate={onNavigate}
      />
    </div>
  );
}
