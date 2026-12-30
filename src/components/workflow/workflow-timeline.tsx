import { AppIcon, type AppIconName } from "@/components/icons";
import { StatusBadge } from "@/components/shared/status-badge";
import { REQUEST_STATUSES, type RequestStatus } from "@/constants/request-status";
import type { WorkflowEvent } from "@/types/workflow";

interface WorkflowTimelineProps {
  events: WorkflowEvent[];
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

export function WorkflowTimeline({ events }: WorkflowTimelineProps) {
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
    <ol aria-label="Request activity history" className="space-y-6">
      {sortedEvents.map((event, index) => (
        <li key={event.id} className="relative flex gap-3.5">
          {index < sortedEvents.length - 1 && (
            <div
              aria-hidden="true"
              className="absolute bottom-[-24px] left-[15px] top-8 w-px bg-border"
            />
          )}

          <div
            aria-hidden="true"
            className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted text-foreground"
          >
            <AppIcon name={EVENT_ICONS[event.toStatus]} size={15} />
          </div>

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

            <p className="break-words text-sm text-muted-foreground">
              {event.fromStatus ? "Updated" : "Created"} by{" "}
              <span className="font-medium text-foreground">
                {event.actorName ?? event.actorId}
              </span>
            </p>

            <time
              dateTime={event.occurredAt}
              className="block font-mono text-xs text-muted-foreground"
            >
              {formatTimestamp(event.occurredAt)}
            </time>
          </div>
        </li>
      ))}
    </ol>
  );
}
