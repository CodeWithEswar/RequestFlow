"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Loading03Icon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";

interface BackgroundRefreshIndicatorProps {
  active: boolean;
  label?: string;
  className?: string;
}

/**
 * Subtle non-blocking indicator shown ONLY while stale cached content is
 * silently refreshing in the background. Never replaces existing data.
 */
export function BackgroundRefreshIndicator({
  active,
  label = "Updating…",
  className,
}: BackgroundRefreshIndicatorProps) {
  if (!active) return null;

  return (
    <span
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground",
        className
      )}
    >
      <HugeiconsIcon
        icon={Loading03Icon}
        size={12}
        className="animate-spin motion-reduce:animate-none"
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}
