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
        "shrink-0 space-y-2 border-t border-sidebar-border",
        collapsed ? "flex flex-col items-center p-2" : "p-3"
      )}
    >
      <WorkspaceSwitcher
        currentWorkspace={workspace}
        availability={availability}
        variant={collapsed ? "collapsed" : "sidebar"}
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
