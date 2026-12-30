import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyStateArt } from "@/components/shared/empty-state-art";
import { UserAvatar } from "@/components/shared/user-avatar";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getRequestDetailHref } from "@/config/navigation.config";
import {
  formatDuration,
  formatRelativeTime,
} from "@/features/dashboard/utils/analytics-calculations";
import { USER_ROLES, type UserRole } from "@/constants/roles";
import { cn } from "@/lib/utils";
import type {
  DashboardPendingQueueItem,
  DashboardRecentRequestItem,
} from "@/types/dashboard";

interface RecentRequestsProps {
  role: UserRole;
  recentRequests: DashboardRecentRequestItem[];
  pendingQueue: DashboardPendingQueueItem[];
  referenceNow: Date;
}

export function RecentRequests({
  role,
  recentRequests,
  pendingQueue,
  referenceNow,
}: RecentRequestsProps) {
  const isReviewer = role === USER_ROLES.REVIEWER;
  const viewAllHref = isReviewer ? "/review" : "/requests";
  const showPendingQueue = isReviewer;

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 px-4 pb-3.5 sm:px-6 sm:pb-4">
        <div className="min-w-0 flex-1 space-y-1">
          <CardTitle className="text-base">
            {showPendingQueue ? "Pending review queue" : "Recent requests"}
          </CardTitle>
          <CardDescription>
            {showPendingQueue
              ? "Oldest submitted requests awaiting your decision."
              : "Your most recently updated approval requests."}
          </CardDescription>
        </div>

        <Link
          href={viewAllHref}
          className={cn(
            buttonVariants({ variant: "ghost", size: "xs" }),
            "shrink-0 gap-1 whitespace-nowrap text-muted-foreground hover:text-foreground"
          )}
        >
          View all
          <HugeiconsIcon icon={ArrowRight01Icon} size={13} aria-hidden="true" />
        </Link>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col p-0">
        {showPendingQueue ? (
          pendingQueue.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center border-t px-6 py-8 text-center">
              <EmptyStateArt artwork="review" />
              <p className="mt-2 text-sm font-medium text-foreground">
                Queue is clear
              </p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                No submitted requests are currently awaiting review.
              </p>
            </div>
          ) : (
            <ul className="divide-y border-t">
              {pendingQueue.map((item) => (
                <li key={item.id}>
                  <Link
                    href={getRequestDetailHref(role, item.id)}
                    className="group flex flex-col gap-1.5 px-4 py-3.5 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6"
                  >
                    <div className="flex min-w-0 flex-1 items-start justify-between gap-2 sm:block">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.title}
                      </p>
                      <div className="shrink-0 sm:hidden">
                        <StatusBadge status="Submitted" />
                      </div>
                      <div className="mt-1 hidden min-w-0 items-center gap-1.5 text-xs text-muted-foreground sm:flex">
                        <UserAvatar
                          name={item.creatorName}
                          avatarUrl={item.creatorAvatarUrl}
                          size="xs"
                        />
                        <span className="truncate">{item.creatorName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0 font-mono text-[11px]">
                          {item.id}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:shrink-0 sm:justify-end sm:gap-3">
                      <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground sm:hidden">
                        <UserAvatar
                          name={item.creatorName}
                          avatarUrl={item.creatorAvatarUrl}
                          size="xs"
                        />
                        <span className="truncate">{item.creatorName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate font-mono text-[11px]">
                          {item.id}
                        </span>
                      </span>
                      <div className="hidden sm:block">
                        <StatusBadge status="Submitted" />
                      </div>
                      <time
                        dateTime={item.submittedAt}
                        title={
                          item.submissionTimestampSource === "created_fallback"
                            ? "Estimated from creation timestamp"
                            : new Date(item.submittedAt).toLocaleString()
                        }
                        className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground sm:min-w-[4.5rem] sm:text-right sm:text-xs"
                      >
                        {formatDuration(item.waitingMs)}
                      </time>
                      <HugeiconsIcon
                        icon={ArrowRight01Icon}
                        size={14}
                        className="hidden shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none sm:block"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )
        ) : recentRequests.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center border-t px-6 py-8 text-center">
            <EmptyStateArt artwork="requests" />
            <p className="mt-2 text-sm font-medium text-foreground">
              No requests yet
            </p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              Create your first draft request to see it listed here.
            </p>
          </div>
        ) : (
          <ul className="divide-y border-t">
            {recentRequests.map((item) => (
              <li key={item.id}>
                <Link
                  href={getRequestDetailHref(role, item.id)}
                  className="group flex flex-col gap-1.5 px-4 py-3.5 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6"
                >
                  <div className="flex min-w-0 flex-1 items-start justify-between gap-2 sm:block">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.title}
                    </p>
                    <div className="shrink-0 sm:hidden">
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-0.5 hidden truncate font-mono text-[11px] text-muted-foreground sm:block">
                      {item.id}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 sm:shrink-0 sm:justify-end sm:gap-3">
                    <span className="truncate font-mono text-[11px] text-muted-foreground sm:hidden">
                      {item.id}
                    </span>
                    <div className="hidden sm:block">
                      <StatusBadge status={item.status} />
                    </div>
                    <time
                      dateTime={item.updatedAt}
                      title={new Date(item.updatedAt).toLocaleString()}
                      className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground sm:min-w-[4.5rem] sm:text-right sm:text-xs"
                    >
                      {formatRelativeTime(item.updatedAt, referenceNow)}
                    </time>
                    <HugeiconsIcon
                      icon={ArrowRight01Icon}
                      size={14}
                      className="hidden shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none sm:block"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
