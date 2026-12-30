"use client";

import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import {
  getNavItemCount,
  type NavigationGroup,
  type NavigationItem,
} from "@/config/navigation.config";
import type { DashboardSummary } from "@/server/services/dashboard.service";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { prefetchNavTargetData } from "@/lib/query/query-prefetch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { NavIcon } from "@/components/shell/nav-icons";

interface SidebarNavigationProps {
  groups: NavigationGroup[];
  isActive: (item: Pick<NavigationItem, "href" | "exact">) => boolean;
  summary?: DashboardSummary;
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function SidebarNavigation({
  groups,
  isActive,
  summary,
  collapsed = false,
  onNavigate,
}: SidebarNavigationProps) {
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();

  const handlePrefetch = (href: string) => {
    if (!user?.id || !user.workspace) return;
    prefetchNavTargetData(queryClient, {
      href,
      workspace: user.workspace,
      userId: user.id,
      role: user.role,
    });
  };

  return (
    <nav
      aria-label="Primary navigation"
      className={cn(
        "rf-shell-scroll min-h-0 flex-1 overflow-y-auto py-3",
        collapsed ? "px-2" : "px-2.5"
      )}
    >
      <div className="space-y-3">
        {groups.map((group) => (
          <div key={group.id} className="rf-sidebar-group space-y-1">
            {!collapsed ? (
              <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-[.08em] text-muted-foreground uppercase">
                {group.label}
              </p>
            ) : (
              <span className="sr-only">{group.label}</span>
            )}

            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(item);
                const count = getNavItemCount(item.countKey, summary);
                const showCount = count !== undefined && count > 0;

                const link = (
                  <Link
                    href={item.href}
                    prefetch={true}
                    onMouseEnter={() => handlePrefetch(item.href)}
                    onFocus={() => handlePrefetch(item.href)}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rf-sidebar-link group relative flex min-h-11 items-center rounded-lg border border-transparent text-[.8125rem] font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sidebar-ring motion-reduce:transition-none lg:min-h-9",
                      collapsed
                        ? "justify-center px-0"
                        : "justify-between gap-2.5 px-2.5",
                      active
                        ? "border-sidebar-border/80 bg-sidebar-accent font-semibold text-sidebar-accent-foreground"
                        : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <NavIcon
                        icon={item.icon}
                        size={17}
                        className={cn(
                          "shrink-0",
                          active
                            ? "text-status-submitted"
                            : "text-muted-foreground group-hover:text-sidebar-foreground"
                        )}
                      />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>

                    {!collapsed && showCount && (
                      <span
                        className={cn(
                          "shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[11px] tabular-nums",
                          active ? "text-foreground" : "text-muted-foreground"
                        )}
                      >
                        {count}
                      </span>
                    )}

                    {collapsed && <span className="sr-only">{item.label}</span>}
                  </Link>
                );

                return (
                  <li key={item.id}>
                    {collapsed ? (
                      <Tooltip>
                        <TooltipTrigger render={link} />
                        <TooltipContent side="right" sideOffset={8}>
                          <span>{item.label}</span>
                          {showCount && (
                            <span className="ml-1.5 font-mono tabular-nums opacity-75">
                              {count}
                            </span>
                          )}
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      link
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
