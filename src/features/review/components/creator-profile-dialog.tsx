"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, Mail01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { RoleBadge } from "@/components/shared/role-badge";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { EmptyStateArt } from "@/components/shared/empty-state-art";
import { ErrorState } from "@/components/shared/error-state";
import { buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api/api-client";
import { CACHE_POLICIES, shouldRetryQuery } from "@/config/cache.config";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import type { RequestStatus } from "@/constants/request-status";
import type { UserRole } from "@/constants/roles";
import { cn } from "@/lib/utils";

interface CreatorProfileSummary {
  creator: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    avatarUrl: string | null;
    memberSince: string;
  };
  stats: {
    submitted: number;
    approved: number;
    rejected: number;
    cancelled: number;
    total: number;
  };
  recentRequests: {
    id: string;
    title: string;
    status: RequestStatus;
    updatedAt: string;
  }[];
}

interface CreatorProfileDialogProps {
  creatorId: string;
  initialCreator: {
    id: string;
    name: string;
    role: UserRole;
    avatarUrl?: string | null;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function CreatorProfileDialog({
  creatorId,
  initialCreator,
  open,
  onOpenChange,
}: CreatorProfileDialogProps) {
  const { data: currentUser } = useCurrentUser();
  const scopeWorkspace = currentUser?.workspace ?? "cloud";
  const scopeUserId = currentUser?.id ?? "anonymous";

  const profileQuery = useQuery<CreatorProfileSummary>({
    queryKey: [
      "workspace",
      scopeWorkspace,
      "user",
      scopeUserId,
      "review",
      "creator-profile",
      creatorId,
    ],
    queryFn: ({ signal }) =>
      apiFetch<CreatorProfileSummary>(
        `/api/review/creators/${encodeURIComponent(creatorId)}`,
        { signal }
      ),
    enabled: open && Boolean(creatorId) && Boolean(currentUser?.id),
    staleTime: CACHE_POLICIES.creatorProfile.staleTime,
    gcTime: CACHE_POLICIES.creatorProfile.gcTime,
    retry: shouldRetryQuery,
  });

  const data = profileQuery.data;
  const display = data?.creator ?? {
    ...initialCreator,
    email: "",
    avatarUrl: initialCreator.avatarUrl ?? null,
    memberSince: "",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden rounded-2xl border p-0 sm:max-w-md">
        <DialogHeader className="shrink-0 border-b px-5 py-5 sm:px-6">
          <div className="flex items-center gap-3.5 pr-7">
            <UserAvatar
              name={display.name}
              avatarUrl={display.avatarUrl}
              size="lg"
              className="size-14 text-base"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="truncate text-base font-semibold">
                  {display.name}
                </DialogTitle>
                <RoleBadge role={display.role} />
              </div>
              <DialogDescription className="flex items-center gap-1.5 truncate text-xs">
                {display.email ? (
                  <>
                    <HugeiconsIcon
                      icon={Mail01Icon}
                      size={13}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate">{display.email}</span>
                  </>
                ) : (
                  "Request creator profile"
                )}
              </DialogDescription>
              {display.memberSince && (
                <p className="text-[11px] text-muted-foreground">
                  Member since {formatDate(display.memberSince)}
                </p>
              )}
            </div>
          </div>
        </DialogHeader>

        <div className="no-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          {profileQuery.isPending ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton
                    key={i}
                    className="h-16 rounded-xl motion-reduce:animate-none"
                  />
                ))}
              </div>
              <Skeleton className="h-28 w-full rounded-xl motion-reduce:animate-none" />
            </div>
          ) : profileQuery.isError || !data ? (
            <ErrorState
              title="Profile unavailable"
              description="We couldn't load this creator's summary right now."
              onRetry={() => {
                void profileQuery.refetch();
              }}
            />
          ) : (
            <>
              {/* Authorized visible stats (private drafts excluded) */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Visible request summary
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border bg-muted/25 p-3 text-center">
                    <p className="font-mono text-lg font-semibold tabular-nums text-foreground">
                      {data.stats.submitted}
                    </p>
                    <p className="text-[11px] text-muted-foreground">Pending</p>
                  </div>
                  <div className="rounded-xl border bg-muted/25 p-3 text-center">
                    <p
                      className="font-mono text-lg font-semibold tabular-nums"
                      style={{ color: "var(--status-approved)" }}
                    >
                      {data.stats.approved}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Approved
                    </p>
                  </div>
                  <div className="rounded-xl border bg-muted/25 p-3 text-center">
                    <p
                      className="font-mono text-lg font-semibold tabular-nums"
                      style={{ color: "var(--status-rejected)" }}
                    >
                      {data.stats.rejected}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Rejected
                    </p>
                  </div>
                </div>
              </div>

              {/* Recent visible requests */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">
                  Recent submissions
                </p>
                {data.recentRequests.length === 0 ? (
                  <div className="flex flex-col items-center rounded-xl border border-dashed bg-muted/20 px-4 py-6 text-center">
                    <EmptyStateArt artwork="requests" />
                    <p className="mt-1 text-xs text-muted-foreground">
                      No visible submissions from this creator yet.
                    </p>
                  </div>
                ) : (
                  <ul className="divide-y rounded-xl border bg-card">
                    {data.recentRequests.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/review/${encodeURIComponent(item.id)}`}
                          onClick={() => onOpenChange(false)}
                          className="group flex items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground group-hover:underline">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {formatDate(item.updatedAt)}
                            </p>
                          </div>
                          <StatusBadge status={item.status} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>

        <div className="shrink-0 border-t bg-muted/20 px-5 py-3.5 sm:px-6">
          <Link
            href={`/review?search=${encodeURIComponent(display.name)}`}
            onClick={() => onOpenChange(false)}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "min-h-10 w-full justify-between sm:min-h-9"
            )}
          >
            <span className="inline-flex items-center gap-2">
              <AppIcon name="reviewQueue" size={15} />
              View all in review queue
            </span>
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              size={15}
              aria-hidden="true"
            />
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
}
