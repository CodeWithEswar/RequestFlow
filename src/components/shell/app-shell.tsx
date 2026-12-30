"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { AppHeader } from "@/components/shell/app-header";
import { MobileNavigation } from "@/components/shell/mobile-navigation";
import { CommandSearch } from "@/components/shell/command-search";
import { SessionTransitionOverlay } from "@/components/shell/session-transition-overlay";
import { useSidebar } from "@/hooks/use-sidebar";
import { useNavigation } from "@/hooks/use-navigation";
import { AUTH_QUERY_KEY, useAuthTabSync } from "@/features/auth/hooks/use-auth";
import { useSessionTransition } from "@/features/auth/session-transition";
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
  const queryClient = useQueryClient();
  const sessionTransition = useSessionTransition();
  useAuthTabSync();

  // Seed verified user immediately so child hooks skip the cold /api/auth/me
  // waterfall, and isolate caches whenever identity or workspace changes.
  useEffect(() => {
    const cached = queryClient.getQueryData<AuthenticatedUser | null>(
      AUTH_QUERY_KEY
    );
    if (
      cached &&
      (cached.id !== user.id || cached.workspace !== workspace)
    ) {
      void queryClient.cancelQueries();
      queryClient.clear();
    }
    queryClient.setQueryData(AUTH_QUERY_KEY, { ...user, workspace });
  }, [queryClient, user, workspace]);

  const { isCollapsed, toggle } = useSidebar();
  const { groups, quickActions, breadcrumbs, isActive } = useNavigation(
    user.role
  );
  const { data: summary } = useDashboardSummary();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const mobileMenuTrigger = useRef<HTMLButtonElement>(null);

  const flatNavigationItems = useMemo(
    () => groups.flatMap((group) => group.items),
    [groups]
  );

  return (
    <>
      <div
        inert={sessionTransition !== null}
        className="flex h-dvh w-full min-w-0 overflow-hidden bg-background"
      >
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
            mobileMenuTrigger={mobileMenuTrigger}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onOpenSearch={() => setSearchOpen(true)}
          />

          <main
            id="main-content"
            tabIndex={0}
            className="rf-shell-scroll min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto focus-visible:outline-offset-[-2px]"
          >
            <div className="w-full min-w-0 max-w-full overflow-x-clip">
              {children}
            </div>
          </main>
        </div>

        <MobileNavigation
          open={mobileMenuOpen}
          onOpenChange={setMobileMenuOpen}
          triggerRef={mobileMenuTrigger}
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

      {sessionTransition && (
        <SessionTransitionOverlay mode={sessionTransition} />
      )}
    </>
  );
}
