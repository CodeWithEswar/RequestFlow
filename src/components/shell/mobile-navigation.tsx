"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore, type RefObject } from "react";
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
  triggerRef: RefObject<HTMLButtonElement | null>;
  user: AuthenticatedUser;
  workspace: WorkspaceType;
  availability: WorkspaceAvailability;
  groups: NavigationGroup[];
  isActive: (item: Pick<NavigationItem, "href" | "exact">) => boolean;
  summary?: DashboardSummary;
}

const DESKTOP_QUERY = "(min-width: 64rem)";
const isDesktopViewport = () => window.matchMedia(DESKTOP_QUERY).matches;
const isDesktopOnServer = () => false;

export function MobileNavigation({
  open,
  onOpenChange,
  triggerRef,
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

  const subscribeToDesktop = useCallback((onChange: () => void) => {
    const media = window.matchMedia(DESKTOP_QUERY);
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) onOpenChange(false);
      onChange();
    };
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, [onOpenChange]);
  const desktop = useSyncExternalStore(subscribeToDesktop, isDesktopViewport, isDesktopOnServer);

  // Close drawer automatically when navigating to a new route or status filter.
  useEffect(() => {
    if (prevRouteKeyRef.current !== routeKey) {
      prevRouteKeyRef.current = routeKey;
      if (open) {
        onOpenChange(false);
      }
    }
  }, [routeKey, open, onOpenChange]);

  if (desktop) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        finalFocus={() => triggerRef.current?.offsetWidth ? triggerRef.current : false}
        className="rf-mobile-sidebar gap-0 bg-sidebar p-0 text-sidebar-foreground motion-reduce:transition-none [&_[data-slot=sheet-close]]:top-[calc(env(safe-area-inset-top)+.5rem)] [&_[data-slot=sheet-close]]:right-2 [&_[data-slot=sheet-close]]:size-10"
      >
        <SheetTitle className="sr-only">
          {appConfig.name} navigation menu
        </SheetTitle>
        <SheetDescription className="sr-only">
          Navigate between workspace sections, switch workspaces, or manage your account.
        </SheetDescription>

        <SidebarHeader
          collapsed={false}
          inDrawer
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
