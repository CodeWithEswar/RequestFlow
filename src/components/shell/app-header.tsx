"use client";

import type { RefObject } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Menu01Icon,
  Search01Icon,
  SidebarLeft01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
import { AppBreadcrumbs } from "@/components/shell/app-breadcrumbs";
import type { BreadcrumbItem } from "@/config/navigation.config";

interface AppHeaderProps {
  breadcrumbs: BreadcrumbItem[];
  isSidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  mobileMenuTrigger: RefObject<HTMLButtonElement | null>;
  onOpenMobileMenu: () => void;
  onOpenSearch: () => void;
}

export function AppHeader({
  breadcrumbs,
  isSidebarCollapsed,
  onToggleSidebar,
  mobileMenuTrigger,
  onOpenMobileMenu,
  onOpenSearch,
}: AppHeaderProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-background px-3 sm:px-5">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        {/* Mobile navigation drawer trigger */}
        <Button
          variant="ghost"
          size="icon"
          ref={mobileMenuTrigger}
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          aria-haspopup="dialog"
          className="size-10 shrink-0 lg:hidden"
        >
          <HugeiconsIcon icon={Menu01Icon} size={20} aria-hidden="true" />
        </Button>

        {/* Desktop sidebar collapse toggle */}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onToggleSidebar}
          aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!isSidebarCollapsed}
          aria-controls="workspace-sidebar"
          className="hidden shrink-0 lg:inline-flex"
        >
          <HugeiconsIcon
            icon={SidebarLeft01Icon}
            size={18}
            aria-hidden="true"
          />
        </Button>

        <div className="hidden h-5 w-px shrink-0 bg-border sm:block" aria-hidden="true" />

        <AppBreadcrumbs items={breadcrumbs} />
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {/* Desktop command search trigger */}
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenSearch}
          aria-label="Search requests and navigation (Ctrl+K)"
          className="hidden h-9 min-w-52 justify-between gap-3 rounded-lg bg-muted/40 px-3 text-muted-foreground hover:bg-muted sm:inline-flex"
        >
          <span className="flex items-center gap-2">
            <HugeiconsIcon icon={Search01Icon} size={15} aria-hidden="true" />
            <span className="text-xs font-normal">Search…</span>
          </span>
          <kbd className="pointer-events-none inline-flex items-center gap-0.5 rounded border bg-background px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
            Ctrl K
          </kbd>
        </Button>

        {/* Mobile search icon trigger */}
        <Button
          variant="outline"
          size="icon"
          onClick={onOpenSearch}
          aria-label="Search requests and navigation"
          className="size-10 sm:hidden"
        >
          <HugeiconsIcon icon={Search01Icon} size={18} aria-hidden="true" />
        </Button>

        <ThemeSwitcher />
      </div>
    </header>
  );
}
