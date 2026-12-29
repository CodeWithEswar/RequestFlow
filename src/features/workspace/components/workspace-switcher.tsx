"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CloudIcon,
  LaptopIcon,
  ArrowLeftRightIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useSwitchWorkspace } from "@/features/workspace/hooks/use-workspace";
import type {
  WorkspaceAvailability,
  WorkspaceType,
} from "@/types/workspace";

interface WorkspaceSwitcherProps {
  currentWorkspace: WorkspaceType;
  availability: WorkspaceAvailability;
}

export function WorkspaceSwitcher({
  currentWorkspace,
  availability,
}: WorkspaceSwitcherProps) {
  const switchWorkspace = useSwitchWorkspace();
  const [confirmTarget, setConfirmTarget] = useState<WorkspaceType | null>(
    null
  );

  const isCloud = currentWorkspace === "cloud";
  const CurrentIcon = isCloud ? CloudIcon : LaptopIcon;
  const targetWorkspace: WorkspaceType = isCloud ? "local" : "cloud";
  const targetAvailable = availability[targetWorkspace].enabled;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="sm"
              className="min-h-10 gap-2 sm:min-h-9"
              aria-label={`Current workspace: ${isCloud ? "Cloud" : "Local"}`}
            />
          }
        >
          <HugeiconsIcon icon={CurrentIcon} size={15} aria-hidden="true" />
          <span>{isCloud ? "Cloud" : "Local"}</span>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="min-w-52">
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              {isCloud ? "Cloud Workspace (Google)" : "Local Workspace (Demo)"}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={!targetAvailable || switchWorkspace.isPending}
              onClick={() => setConfirmTarget(targetWorkspace)}
            >
              <HugeiconsIcon
                icon={ArrowLeftRightIcon}
                size={16}
                aria-hidden="true"
              />
              <span>
                Switch to {targetWorkspace === "cloud" ? "Cloud" : "Local"}
              </span>
            </DropdownMenuItem>
            {!targetAvailable && (
              <div className="px-3 py-2 text-[11px] leading-snug text-muted-foreground">
                {availability[targetWorkspace].reason}
              </div>
            )}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmTarget(null);
        }}
        title={`Switch to ${confirmTarget === "cloud" ? "Cloud" : "Local"} Workspace?`}
        description="Switching workspaces will sign out your current session and clear cached workspace data. Data is not transferred between workspaces."
        confirmLabel="Switch workspace"
        isPending={switchWorkspace.isPending}
        onConfirm={() => {
          if (!confirmTarget) return;
          switchWorkspace.mutate(confirmTarget, {
            onSuccess: () => setConfirmTarget(null),
          });
        }}
      />
    </>
  );
}
