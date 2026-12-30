"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Settings01Icon, UserCircleIcon } from "@hugeicons/core-free-icons";
import { AppIcon, type AppIconName } from "@/components/icons";
import type { NavIconKey } from "@/config/navigation.config";

const CUSTOM_ICON_MAP: Partial<Record<NavIconKey, AppIconName>> = {
  overview: "overview",
  requests: "requests",
  drafts: "drafts",
  submitted: "submitted",
  reviewQueue: "reviewQueue",
  approved: "approved",
  rejected: "rejected",
  history: "workflowHistory",
  activity: "activity",
  create: "createRequest",
};

interface NavIconProps {
  icon: NavIconKey;
  size?: number;
  className?: string;
}

/**
 * Renders RequestFlow's custom domain SVGs for business concepts and
 * Hugeicons for standard utility controls (e.g. Settings).
 */
export function NavIcon({ icon, size = 18, className }: NavIconProps) {
  const customName = CUSTOM_ICON_MAP[icon];
  if (customName) {
    return <AppIcon name={customName} size={size} className={className} />;
  }

  return (
    <HugeiconsIcon
      icon={icon === "profile" ? UserCircleIcon : Settings01Icon}
      size={size}
      className={className}
      aria-hidden="true"
    />
  );
}
