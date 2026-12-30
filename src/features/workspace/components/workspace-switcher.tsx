"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useSwitchWorkspace } from "@/features/workspace/hooks/use-workspace";
import { cn } from "@/lib/utils";
import type {
  WorkspaceAvailability,
  WorkspaceType,
} from "@/types/workspace";

interface WorkspaceSwitcherProps {
  currentWorkspace: WorkspaceType;
  availability: WorkspaceAvailability;
  variant?: "header" | "sidebar" | "collapsed";
  className?: string;
}

export function WorkspaceSwitcher({
  currentWorkspace,
  availability,
  variant = "header",
  className,
}: WorkspaceSwitcherProps) {
  const switchWorkspace = useSwitchWorkspace();
  const [confirmTarget, setConfirmTarget] = useState<WorkspaceType | null>(
    null
  );

  const isCloud = currentWorkspace === "cloud";
  const workspaceIconName = isCloud ? "cloudWorkspace" : "localWorkspace";
  const targetWorkspace: WorkspaceType = isCloud ? "local" : "cloud";
  const targetAvailable = availability[targetWorkspace].enabled;
  const label = isCloud ? "Cloud Workspace" : "Local Workspace";
  const modeHint = isCloud ? "Google account" : "Isolated demo";

  const trigger =
    variant === "collapsed" ? (
      <Tooltip>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              render={
                <Button
                  variant="outline"
                  size="icon"
                  className={cn(
                    "size-11 rounded-lg border-sidebar-border bg-sidebar-accent hover:bg-accent",
                    isCloud ? "text-status-submitted hover:text-status-submitted" : "text-status-approved hover:text-status-approved",
                    className
                  )}
                  aria-label={`Current workspace: ${label}`}
                />
              }
            />
          }
        >
          <AppIcon name={workspaceIconName} size={17} />
        </TooltipTrigger>
        <TooltipContent side="right" sideOffset={8}>
          {label}
        </TooltipContent>
      </Tooltip>
    ) : variant === "sidebar" ? (
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            className={cn(
              "h-auto min-h-11 w-full justify-between gap-2 rounded-lg border-sidebar-border bg-sidebar-accent px-2 py-1.5 text-left hover:bg-accent",
              className
            )}
          />
        }
      >
        <span className="sr-only">Current workspace: </span>
        <span className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-md",
              isCloud ? "bg-status-submitted-bg text-status-submitted" : "bg-status-approved-bg text-status-approved"
            )}
          >
            <AppIcon name={workspaceIconName} size={15} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs leading-tight font-semibold text-sidebar-foreground">
              {label}
            </span>
            <span className="block truncate text-[11px] leading-tight text-muted-foreground">
              {modeHint}
            </span>
          </span>
        </span>
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          size={14}
          className="shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      </DropdownMenuTrigger>
    ) : (
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className={cn("min-h-10 gap-2 sm:min-h-9", className)}
            aria-label={`Current workspace: ${isCloud ? "Cloud" : "Local"}`}
          />
        }
      >
        <AppIcon name={workspaceIconName} size={15} />
        <span>{isCloud ? "Cloud" : "Local"}</span>
      </DropdownMenuTrigger>
    );

  return (
    <>
      <DropdownMenu>
        {trigger}

        <DropdownMenuContent
          side={
            variant === "collapsed"
              ? "right"
              : variant === "sidebar"
                ? "top"
                : "bottom"
          }
          align={
            variant === "collapsed"
              ? "end"
              : variant === "sidebar"
                ? "start"
                : "end"
          }
          sideOffset={8}
          className="min-w-56"
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              {isCloud ? "Cloud Workspace (Google)" : "Local Workspace (Demo)"}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={!targetAvailable || switchWorkspace.isPending}
              onClick={() => setConfirmTarget(targetWorkspace)}
            >
              <AppIcon name="workspaceSwitch" size={16} />
              <span>
                Switch to {targetWorkspace === "cloud" ? "Cloud" : "Local"}
              </span>
            </DropdownMenuItem>
            {!targetAvailable && availability[targetWorkspace].reason && (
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
