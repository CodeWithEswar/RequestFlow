"use client";

import Link from "next/link";
import { BrandLockup, BrandMark } from "@/components/brand";
import { appConfig } from "@/config/app.config";
import { cn } from "@/lib/utils";

interface SidebarHeaderProps {
  collapsed?: boolean;
  inDrawer?: boolean;
  onNavigate?: () => void;
}

export function SidebarHeader({
  collapsed = false,
  inDrawer = false,
  onNavigate,
}: SidebarHeaderProps) {
  return (
    <div
      className={cn(
        "flex h-14 shrink-0 items-center border-b border-sidebar-border",
        collapsed ? "justify-center px-2" : "px-3.5",
        inDrawer && "pr-14"
      )}
    >
      <Link
        href="/dashboard"
        onClick={onNavigate}
        className={cn(
          "flex min-h-10 min-w-0 items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          collapsed && "justify-center"
        )}
        aria-label={`${appConfig.name} home`}
      >
        {collapsed ? (
          <BrandMark size={28} decorative />
        ) : (
          <BrandLockup size="sm" />
        )}
      </Link>
    </div>
  );
}
