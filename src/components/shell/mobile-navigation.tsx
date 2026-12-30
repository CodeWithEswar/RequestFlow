"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { SidebarHeader } from "@/components/shell/sidebar-header";
import { SidebarNavigation } from "@/components/shell/sidebar-navigation";
import { SidebarFooter } from "@/components/shell/sidebar-footer";
import { appConfig } from "@/config/app.config";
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

interface MobileNavigationProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: AuthenticatedUser;
  workspace: WorkspaceType;
  availability: WorkspaceAvailability;
  groups: NavigationGroup[];
  isActive: (item: Pick<NavigationItem, "href" | "exact">) => boolean;
  summary?: DashboardSummary;
}

export function MobileNavigation({
  open,
  onOpenChange,
  user,
  workspace,
  availability,
  groups,
  isActive,
  summary,
}: MobileNavigationProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const prevRouteKeyRef = useRef(routeKey);

  // Close drawer automatically when navigating to a new route or status filter.
  useEffect(() => {
    if (prevRouteKeyRef.current !== routeKey) {
      prevRouteKeyRef.current = routeKey;
      if (open) {
        onOpenChange(false);
      }
    }
  }, [routeKey, open, onOpenChange]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        className="w-[min(85vw,20rem)] max-w-xs gap-0 bg-sidebar p-0 text-sidebar-foreground sm:max-w-xs"
      >
        <SheetTitle className="sr-only">
          {appConfig.name} navigation menu
        </SheetTitle>
        <SheetDescription className="sr-only">
          Navigate between workspace sections, switch workspaces, or manage your account.
        </SheetDescription>

        <SidebarHeader
          collapsed={false}
          onNavigate={() => onOpenChange(false)}
        />
        <SidebarNavigation
          groups={groups}
          isActive={isActive}
          summary={summary}
          collapsed={false}
          onNavigate={() => onOpenChange(false)}
        />
        <SidebarFooter
          user={user}
          workspace={workspace}
          availability={availability}
          collapsed={false}
          onNavigate={() => onOpenChange(false)}
        />
      </SheetContent>
    </Sheet>
  );
}
