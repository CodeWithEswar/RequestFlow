"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { useSelectWorkspace } from "@/features/workspace/hooks/use-workspace";
import type { WorkspaceType } from "@/types/workspace";

export function WorkspaceAction({ type, current }: { type: WorkspaceType; current?: WorkspaceType }) {
  const select = useSelectWorkspace();
  const opening = select.isPending || select.isSuccess;
  if (current) {
    return (
      <Link href="/dashboard" className="rf-btn rf-secondary">
        {current === type ? "Open Dashboard" : "Switch from dashboard"}
      </Link>
    );
  }
  return (
    <button disabled={opening} aria-busy={opening} aria-live="polite" onClick={() => select.mutate(type)} className="rf-btn rf-secondary">
      {opening ? "Opening…" : type === "cloud" ? "Continue with Cloud" : "Explore Local workspace"}
      <HugeiconsIcon icon={ArrowRight02Icon} size={17} aria-hidden />
    </button>
  );
}
