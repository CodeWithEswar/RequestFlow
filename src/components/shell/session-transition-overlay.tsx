"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Loading03Icon } from "@hugeicons/core-free-icons";
import { BrandLockup } from "@/components/brand";
import type { SessionTransitionMode } from "@/features/auth/session-transition";

export function SessionTransitionOverlay({
  mode,
}: {
  mode: Exclude<SessionTransitionMode, null>;
}) {
  const isSwitching = mode === "switching-workspace";
  const title = isSwitching ? "Switching workspace…" : "Signing you out…";
  const description = isSwitching
    ? "Clearing your current session before continuing."
    : "Clearing your session securely. Please wait.";

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-live="assertive"
      aria-busy="true"
      aria-label={title}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background/95 px-6 text-center backdrop-blur-sm select-none"
    >
      <div className="flex max-w-xs flex-col items-center gap-4">
        <BrandLockup size="sm" />
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <HugeiconsIcon
            icon={Loading03Icon}
            size={16}
            className="animate-spin text-muted-foreground motion-reduce:animate-none"
            aria-hidden="true"
          />
          <span>{title}</span>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  );
}
