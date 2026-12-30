import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { StatusBadge } from "@/components/shared/status-badge";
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
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-4">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-base">
            {showPendingQueue ? "Pending review queue" : "Recent requests"}
          </CardTitle>
          <CardDescription>
            {showPendingQueue
              ? "Oldest submitted requests awaiting your decision (current queue)."
              : "Your most recently updated approval requests."}
          </CardDescription>
        </div>

        <Link
          href={viewAllHref}
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          View all
          <HugeiconsIcon icon={ArrowRight01Icon} size={13} aria-hidden="true" />
        </Link>
      </CardHeader>

      <CardContent className="p-0">
        {showPendingQueue ? (
          pendingQueue.length === 0 ? (
            <div className="border-t px-6 py-10 text-center">
              <p className="text-sm font-medium text-foreground">
                Queue is clear
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                No submitted requests are currently awaiting review.
              </p>
            </div>
          ) : (
            <ul className="divide-y border-t">
              {pendingQueue.map((item) => (
                <li key={item.id}>
                  <Link
                    href={getRequestDetailHref(role, item.id)}
                    className="flex flex-col gap-2 px-6 py-3.5 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {item.creatorName} ·{" "}
                        <span className="font-mono">{item.id}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <StatusBadge status="Submitted" />
                      <time
                        dateTime={item.submittedAt}
                        title={
                          item.submissionTimestampSource === "created_fallback"
                            ? "Estimated from creation timestamp"
                            : new Date(item.submittedAt).toLocaleString()
                        }
                        className="font-mono text-xs tabular-nums text-muted-foreground"
                      >
                        {formatDuration(item.waitingMs)}
                      </time>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )
        ) : recentRequests.length === 0 ? (
          <div className="border-t px-6 py-10 text-center">
            <p className="text-sm font-medium text-foreground">
              No requests yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Create your first draft request to see it listed here.
            </p>
          </div>
        ) : (
          <ul className="divide-y border-t">
            {recentRequests.map((item) => (
              <li key={item.id}>
                <Link
                  href={getRequestDetailHref(role, item.id)}
                  className="flex flex-col gap-2 px-6 py-3.5 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.title}
                    </p>
                    <p className="truncate font-mono text-[11px] text-muted-foreground">
                      {item.id}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <StatusBadge status={item.status} />
                    <time
                      dateTime={item.updatedAt}
                      title={new Date(item.updatedAt).toLocaleString()}
                      className="min-w-[4.5rem] text-right font-mono text-xs text-muted-foreground"
                    >
                      {formatRelativeTime(item.updatedAt, referenceNow)}
                    </time>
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
