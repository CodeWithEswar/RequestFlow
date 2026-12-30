"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { AppHeader } from "@/components/shell/app-header";
import { MobileNavigation } from "@/components/shell/mobile-navigation";
import { CommandSearch } from "@/components/shell/command-search";
import { useSidebar } from "@/hooks/use-sidebar";
import { useNavigation } from "@/hooks/use-navigation";
import { useAuthTabSync } from "@/features/auth/hooks/use-auth";
import { useDashboardSummary } from "@/features/dashboard/hooks/use-dashboard";
import type { AuthenticatedUser } from "@/server/auth/auth.types";
import type {
  WorkspaceAvailability,
  WorkspaceType,
} from "@/types/workspace";

interface AppShellProps {
  user: AuthenticatedUser;
  workspace: WorkspaceType;
  availability: WorkspaceAvailability;
  children: ReactNode;
}

export function AppShell({
  user,
  workspace,
  availability,
  children,
}: AppShellProps) {
  useAuthTabSync();

  const { isCollapsed, toggle } = useSidebar();
  const { groups, quickActions, breadcrumbs, isActive } = useNavigation(
    user.role
  );
  const { data: summary } = useDashboardSummary();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const flatNavigationItems = useMemo(
    () => groups.flatMap((group) => group.items),
    [groups]
  );

  return (
    <div className="flex h-dvh w-full max-w-full overflow-hidden bg-background">
      <AppSidebar
        user={user}
        workspace={workspace}
        availability={availability}
        groups={groups}
        isActive={isActive}
        summary={summary}
        collapsed={isCollapsed}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <AppHeader
          breadcrumbs={breadcrumbs}
          isSidebarCollapsed={isCollapsed}
          onToggleSidebar={toggle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="min-h-0 min-w-0 flex-1 overflow-y-auto outline-none [scrollbar-gutter:stable]"
        >
          <div className="w-full min-w-0 max-w-full overflow-x-clip">
            {children}
          </div>
        </main>
      </div>

      <MobileNavigation
        open={mobileMenuOpen}
        onOpenChange={setMobileMenuOpen}
        user={user}
        workspace={workspace}
        availability={availability}
        groups={groups}
        isActive={isActive}
        summary={summary}
      />

      <CommandSearch
        open={searchOpen}
        onOpenChange={setSearchOpen}
        role={user.role}
        navigationItems={flatNavigationItems}
        quickActions={quickActions}
      />
    </div>
  );
}
