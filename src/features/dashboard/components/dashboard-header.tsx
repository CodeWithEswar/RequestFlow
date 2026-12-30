"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AppIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { CreateRequestDrawer } from "@/features/requests/components/create-request-drawer";
import { formatGreeting } from "@/features/dashboard/utils/analytics-calculations";
import { USER_ROLES, type UserRole } from "@/constants/roles";
import type { WorkspaceType } from "@/types/workspace";
import { cn } from "@/lib/utils";

interface DashboardHeaderProps {
  userName: string;
  role: UserRole;
  workspace: WorkspaceType;
}

const emptySubscribe = () => () => {};

export function DashboardHeader({
  userName,
  role,
  workspace,
}: DashboardHeaderProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isReviewer = role === USER_ROLES.REVIEWER;
  const isCloud = workspace === "cloud";
  const greeting = isMounted ? formatGreeting() : "Welcome back";
  const displayName = userName.trim() || role;

  return (
    <>
      <header className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0 space-y-1 sm:space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Badge variant="outline" className="gap-1.5 px-2 py-0.5 text-[11px]">
              <AppIcon
                name={isCloud ? "cloudWorkspace" : "localWorkspace"}
                size={12}
              />
              {isCloud ? "Cloud workspace" : "Local demo"}
            </Badge>
            <span className="text-[11px] text-muted-foreground sm:text-xs">
              {isReviewer ? "Reviewer overview" : "Creator overview"}
            </span>
          </div>

          <h1 className="min-w-0 font-semibold tracking-tight">
            <span className="block text-xs font-normal text-muted-foreground sm:inline sm:text-3xl sm:font-semibold sm:leading-tight sm:text-foreground">
              {greeting}
              <span className="hidden sm:inline">, </span>
            </span>
            <span className="block break-words text-xl leading-tight sm:inline sm:text-3xl">
              {displayName}
            </span>
          </h1>
          <p className="max-w-xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {isReviewer
              ? "Monitor incoming submissions, review turnaround, and recent decisions."
              : "Track your approval requests from draft creation through resolution."}
          </p>
        </div>

        <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto">
          {isReviewer ? (
            <Link
              href="/review"
              className={cn(
                buttonVariants({
                  className: "min-h-11 w-full gap-2 sm:min-h-9 sm:w-auto",
                })
              )}
            >
              <AppIcon name="reviewQueue" size={16} />
              Open review queue
            </Link>
          ) : (
            <Button
              type="button"
              className="min-h-11 w-full gap-2 sm:min-h-9 sm:w-auto"
              onClick={() => setCreateOpen(true)}
            >
              <AppIcon name="createRequest" size={16} />
              New request
            </Button>
          )}
        </div>
      </header>

      {!isReviewer && (
        <CreateRequestDrawer open={createOpen} onOpenChange={setCreateOpen} />
      )}
    </>
  );
}
