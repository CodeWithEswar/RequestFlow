"use client";

import Link from "next/link";
import { BrandLockup, BrandMark } from "@/components/brand";
import { appConfig } from "@/config/app.config";
import { cn } from "@/lib/utils";

interface SidebarHeaderProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function SidebarHeader({
  collapsed = false,
  onNavigate,
}: SidebarHeaderProps) {
  return (
    <div
      className={cn(
        "flex h-16 shrink-0 items-center border-b border-sidebar-border",
        collapsed ? "justify-center px-2" : "px-4"
      )}
    >
      <Link
        href="/dashboard"
        onClick={onNavigate}
        className={cn(
          "flex min-w-0 items-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
          collapsed && "justify-center"
        )}
        aria-label={`${appConfig.name} home`}
      >
        {collapsed ? (
          <BrandMark size={30} decorative />
        ) : (
          <BrandLockup size="sm" showTagline />
        )}
      </Link>
    </div>
  );
}
