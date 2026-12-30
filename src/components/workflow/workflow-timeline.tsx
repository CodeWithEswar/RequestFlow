import { AppIcon, type AppIconName } from "@/components/icons";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { REQUEST_STATUSES, type RequestStatus } from "@/constants/request-status";
import type { WorkflowEvent } from "@/types/workflow";
import { cn } from "@/lib/utils";

interface WorkflowTimelineProps {
  events: WorkflowEvent[];
  compact?: boolean;
}

const EVENT_ICONS: Record<RequestStatus, AppIconName> = {
  [REQUEST_STATUSES.DRAFT]: "drafts",
  [REQUEST_STATUSES.SUBMITTED]: "submitted",
  [REQUEST_STATUSES.APPROVED]: "approved",
  [REQUEST_STATUSES.REJECTED]: "rejected",
  [REQUEST_STATUSES.CANCELLED]: "cancelled",
};

function formatTimestamp(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return (
    new Intl.DateTimeFormat("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(date)
  );
}

export function WorkflowTimeline({ events, compact = false }: WorkflowTimelineProps) {
  const sortedEvents = [...events].sort(
    (a, b) =>
      new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime()
  );

  if (sortedEvents.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center">
        <p className="text-sm font-medium">No recorded activity</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Request activity will appear here when available.
        </p>
      </div>
    );
  }

  return (
    <ol aria-label="Request activity history" className={compact ? "space-y-4" : "space-y-6"}>
      {sortedEvents.map((event, index) => (
        <li key={event.id} className={cn("relative flex", compact ? "gap-3" : "gap-3.5")}>
          {index < sortedEvents.length - 1 && (
            <div
              aria-hidden="true"
              className={cn("absolute left-[15px] top-8 w-px bg-border", compact ? "-bottom-4" : "-bottom-6")}
            />
          )}

          <div
            aria-hidden="true"
            className={cn(
              "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-lg",
              !compact && "border bg-muted text-foreground"
            )}
            style={compact ? {
              color: `var(--status-${event.toStatus.toLowerCase()})`,
              backgroundColor: `var(--status-${event.toStatus.toLowerCase()}-bg)`,
            } : undefined}
          >
            <AppIcon name={EVENT_ICONS[event.toStatus]} size={15} />
          </div>

          {compact ? (
            <div className="@container/event min-w-0 flex-1 pt-0.5">
              <div className="flex flex-col gap-1 @md/event:flex-row @md/event:items-start @md/event:justify-between @md/event:gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-[13px] font-medium leading-snug text-foreground">
                    {event.toStatus === REQUEST_STATUSES.DRAFT
                      ? "Draft created"
                      : event.toStatus}
                  </p>
                  <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                    <UserAvatar
                      name={event.actorName ?? event.actorId}
                      avatarUrl={event.actorAvatarUrl}
                      size="xs"
                    />
                    <span className="truncate">
                      {event.actorName ?? event.actorId}
                    </span>
                  </p>
                </div>
                <time
                  dateTime={event.occurredAt}
                  className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground @md/event:pt-0.5"
                >
                  {formatTimestamp(event.occurredAt)}
                </time>
              </div>
            </div>
          ) : (
            <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
              <div className="flex flex-wrap items-center gap-2">
                {event.fromStatus && (
                  <>
                    <StatusBadge status={event.fromStatus} />
                    <span aria-hidden="true" className="text-muted-foreground">
                      →
                    </span>
                  </>
                )}
                <StatusBadge status={event.toStatus} />
              </div>

              <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                <span>{event.fromStatus ? "Updated" : "Created"} by</span>
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-foreground">
                  <UserAvatar
                    name={event.actorName ?? event.actorId}
                    avatarUrl={event.actorAvatarUrl}
                    size="sm"
                  />
                  <span className="truncate">
                    {event.actorName ?? event.actorId}
                  </span>
                </span>
              </p>

              <time
                dateTime={event.occurredAt}
                className="block font-mono text-xs tabular-nums text-muted-foreground"
              >
                {formatTimestamp(event.occurredAt)}
              </time>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
