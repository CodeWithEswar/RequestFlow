import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { AppIcon, type AppIconName } from "@/components/icons";
import { EmptyStateArt } from "@/components/shared/empty-state-art";
import { ErrorState } from "@/components/shared/error-state";
import { UserAvatar } from "@/components/shared/user-avatar";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getRequestDetailHref } from "@/config/navigation.config";
import { formatRelativeTime } from "@/features/dashboard/utils/analytics-calculations";
import { REQUEST_STATUSES, type RequestStatus } from "@/constants/request-status";
import type { UserRole } from "@/constants/roles";
import type { DashboardActivityItem } from "@/server/services/dashboard.service";
import { cn } from "@/lib/utils";

const EVENT_ICONS: Record<RequestStatus, AppIconName> = {
  [REQUEST_STATUSES.DRAFT]: "drafts",
  [REQUEST_STATUSES.SUBMITTED]: "submitted",
  [REQUEST_STATUSES.APPROVED]: "approved",
  [REQUEST_STATUSES.REJECTED]: "rejected",
  [REQUEST_STATUSES.CANCELLED]: "cancelled",
};

const EVENT_COLOR_VARS: Record<RequestStatus, string> = {
  [REQUEST_STATUSES.DRAFT]: "var(--status-draft)",
  [REQUEST_STATUSES.SUBMITTED]: "var(--status-submitted)",
  [REQUEST_STATUSES.APPROVED]: "var(--status-approved)",
  [REQUEST_STATUSES.REJECTED]: "var(--status-rejected)",
  [REQUEST_STATUSES.CANCELLED]: "var(--status-cancelled)",
};

const EVENT_VERBS: Record<RequestStatus, string> = {
  [REQUEST_STATUSES.DRAFT]: "Created as draft",
  [REQUEST_STATUSES.SUBMITTED]: "Submitted for review",
  [REQUEST_STATUSES.APPROVED]: "Approved",
  [REQUEST_STATUSES.REJECTED]: "Rejected",
  [REQUEST_STATUSES.CANCELLED]: "Cancelled",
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
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 px-4 pb-3.5 sm:px-5 sm:pb-4">
        <div className="min-w-0 flex-1 space-y-1">
          <CardTitle className="text-base">Recent activity</CardTitle>
          <CardDescription>
            Latest authorized workflow events.
          </CardDescription>
        </div>

        <Link
          href="/activity"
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
        {isLoading ? (
          <div className="space-y-4 border-t p-4 sm:p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3">
                <Skeleton className="size-7 shrink-0 rounded-full motion-reduce:animate-none" />
                <div className="flex-1 space-y-1.5 pt-0.5">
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
          <div className="flex flex-1 flex-col items-center justify-center border-t px-6 py-8 text-center">
            <EmptyStateArt artwork="activity" />
            <p className="mt-2 text-sm font-medium text-foreground">
              No recent activity
            </p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              Workflow transitions will appear here chronologically.
            </p>
          </div>
        ) : (
          <ol
            aria-label="Recent workflow activity timeline"
            className="flex-1 space-y-1 border-t px-3 py-3 sm:px-4"
          >
            {items.map((event, index) => {
              const isLast = index === items.length - 1;
              return (
                <li key={event.id} className="relative">
                  {/* Vertical connecting rail between nodes */}
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-9 bottom-0 left-[22px] w-px -translate-x-1/2 bg-border sm:left-[26px]"
                    />
                  )}
                  <Link
                    href={getRequestDetailHref(role, event.requestId)}
                    className="group flex items-start gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-3"
                  >
                    <span
                      aria-hidden="true"
                      className="relative z-10 mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border bg-background shadow-xs"
                      style={{
                        color: EVENT_COLOR_VARS[event.toStatus],
                        borderColor: `color-mix(in oklch, ${EVENT_COLOR_VARS[event.toStatus]} 35%, var(--border))`,
                      }}
                    >
                      <AppIcon name={EVENT_ICONS[event.toStatus]} size={13} />
                    </span>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                        <p className="min-w-0 truncate text-sm font-medium leading-snug text-foreground group-hover:underline">
                          {event.requestTitle}
                        </p>
                        <time
                          dateTime={event.occurredAt}
                          title={new Date(event.occurredAt).toLocaleString()}
                          className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground"
                        >
                          {formatRelativeTime(event.occurredAt, referenceNow)}
                        </time>
                      </div>
                      <p className="flex flex-wrap items-center gap-1.5 text-xs leading-snug text-muted-foreground">
                        <span>{EVENT_VERBS[event.toStatus]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <UserAvatar
                            name={event.actor.name}
                            avatarUrl={event.actor.avatarUrl}
                            size="xs"
                          />
                          <span className="truncate">{event.actor.name}</span>
                        </span>
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
