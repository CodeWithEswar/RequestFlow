import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { AppIcon, type AppIconName } from "@/components/icons";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { getRequestDetailHref } from "@/config/navigation.config";
import { formatRelativeTime } from "@/features/dashboard/utils/analytics-calculations";
import { REQUEST_STATUSES, type RequestStatus } from "@/constants/request-status";
import type { UserRole } from "@/constants/roles";
import type { DashboardActivityItem } from "@/server/services/dashboard.service";

const EVENT_ICONS: Record<RequestStatus, AppIconName> = {
  [REQUEST_STATUSES.DRAFT]: "drafts",
  [REQUEST_STATUSES.SUBMITTED]: "submitted",
  [REQUEST_STATUSES.APPROVED]: "approved",
  [REQUEST_STATUSES.REJECTED]: "rejected",
  [REQUEST_STATUSES.CANCELLED]: "cancelled",
};

const EVENT_VERBS: Record<RequestStatus, string> = {
  [REQUEST_STATUSES.DRAFT]: "created as draft",
  [REQUEST_STATUSES.SUBMITTED]: "submitted for review",
  [REQUEST_STATUSES.APPROVED]: "approved",
  [REQUEST_STATUSES.REJECTED]: "rejected",
  [REQUEST_STATUSES.CANCELLED]: "cancelled",
};

interface RecentActivityProps {
  role: UserRole;
  items: DashboardActivityItem[] | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  referenceNow: Date;
}

export function RecentActivity({
  role,
  items,
  isLoading,
  isError,
  onRetry,
  referenceNow,
}: RecentActivityProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-4">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-base">Recent activity</CardTitle>
          <CardDescription>
            Latest authorized workflow events (all time).
          </CardDescription>
        </div>

        <Link
          href="/activity"
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          View all
          <HugeiconsIcon icon={ArrowRight01Icon} size={13} aria-hidden="true" />
        </Link>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="space-y-3 border-t p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="size-8 rounded-lg motion-reduce:animate-none" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-3/4 motion-reduce:animate-none" />
                  <Skeleton className="h-3 w-1/2 motion-reduce:animate-none" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="border-t p-4">
            <ErrorState
              title="Activity unavailable"
              description="Unable to load recent workflow events right now."
              onRetry={onRetry}
            />
          </div>
        ) : !items || items.length === 0 ? (
          <div className="border-t px-6 py-10 text-center">
            <p className="text-sm font-medium text-foreground">
              No recent activity
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Workflow transitions will appear here chronologically.
            </p>
          </div>
        ) : (
          <ul className="divide-y border-t">
            {items.map((event) => (
              <li key={event.id}>
                <Link
                  href={getRequestDetailHref(role, event.requestId)}
                  className="flex items-start justify-between gap-3 px-6 py-3.5 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted text-foreground"
                    >
                      <AppIcon name={EVENT_ICONS[event.toStatus]} size={15} />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <p className="truncate text-sm font-medium text-foreground">
                        {event.requestTitle}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {EVENT_VERBS[event.toStatus]} · {event.actor.name}
                      </p>
                    </div>
                  </div>
                  <time
                    dateTime={event.occurredAt}
                    title={new Date(event.occurredAt).toLocaleString()}
                    className="mt-0.5 shrink-0 font-mono text-[11px] text-muted-foreground"
                  >
                    {formatRelativeTime(event.occurredAt, referenceNow)}
                  </time>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
