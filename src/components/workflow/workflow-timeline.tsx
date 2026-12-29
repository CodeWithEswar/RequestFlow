import { StatusBadge } from "@/components/shared/status-badge";
import type { WorkflowEvent } from "@/types/workflow";

interface WorkflowTimelineProps {
  events: WorkflowEvent[];
}

function formatTimestamp(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return (
    new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "UTC",
    }).format(date) + " UTC"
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
        <li key={event.id} className="relative flex gap-4">
          {index < sortedEvents.length - 1 && (
            <div
              aria-hidden="true"
              className="absolute bottom-[-24px] left-[7px] top-4 w-px bg-border"
            />
          )}

          <div
            aria-hidden="true"
            className="relative z-10 mt-1 size-4 shrink-0 rounded-full border-4 border-background bg-primary ring-1 ring-border"
          />

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {event.fromStatus && (
                <>
                  <StatusBadge status={event.fromStatus} />
                  <span aria-hidden="true">→</span>
                </>
              )}
              <StatusBadge status={event.toStatus} />
            </div>

            <p className="break-all text-sm text-muted-foreground">
              {event.fromStatus ? "Updated" : "Created"} by{" "}
              {event.actorName ?? event.actorId}
            </p>

            <time
              dateTime={event.occurredAt}
              className="block text-xs text-muted-foreground"
            >
              {formatTimestamp(event.occurredAt)}
            </time>
          </div>
        </li>
      ))}
    </ol>
  );
}
