import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, ArrowRight02Icon } from "@hugeicons/core-free-icons";
import { AppIcon, type AppIconName } from "@/components/icons";
import { StatusBadge } from "@/components/shared/status-badge";
import { UserAvatar } from "@/components/shared/user-avatar";
import { getRequestDetailHref } from "@/config/navigation.config";
import type { RequestStatus } from "@/constants/request-status";
import type { UserRole } from "@/constants/roles";
import type { DashboardActivityItem } from "@/server/services/dashboard.service";

const icons: Record<RequestStatus, AppIconName> = {
  Draft: "drafts",
  Submitted: "submitted",
  Approved: "approved",
  Rejected: "rejected",
  Cancelled: "cancelled",
};

const dateFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short", month: "short", day: "numeric", year: "numeric",
});
const timeFormat = new Intl.DateTimeFormat("en-US", { timeStyle: "short" });

interface ActivityTimelineProps {
  events: DashboardActivityItem[];
  role: UserRole;
}

export function ActivityTimeline({ events, role }: ActivityTimelineProps) {
  // The API orders events newest-first. Group after joining pages so dates
  // stay together even when a page ends in the middle of a local day.
  const groups = new Map<string, DashboardActivityItem[]>();
  for (const event of events) {
    const date = dateFormat.format(new Date(event.occurredAt));
    const group = groups.get(date);
    if (group) group.push(event);
    else groups.set(date, [event]);
  }

  return (
    <div className="space-y-5 pt-1 @2xl:space-y-6">
      {Array.from(groups, ([date, entries]) => (
        <section key={date} aria-label={date}>
          <div className="mb-3 flex items-center gap-2.5">
            <h2 className="text-[13px] font-semibold tracking-tight">{date}</h2>
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground tabular-nums">
              {entries.length} {entries.length === 1 ? "event" : "events"}
            </span>
          </div>
          <ol className="relative space-y-2.5 before:absolute before:inset-y-0 before:left-4 before:w-px before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent @2xl:before:left-[6.5rem]">
            {entries.map((event) => {
              const status = event.toStatus.toLowerCase();
              const time = timeFormat.format(new Date(event.occurredAt));
              return (
                <li key={event.id}>
                  <Link
                    href={getRequestDetailHref(role, event.requestId)}
                    className="group/event relative grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring @2xl:grid-cols-[4.5rem_2rem_minmax(0,1fr)] @2xl:gap-4"
                  >
                    <time
                      dateTime={event.occurredAt}
                      className="hidden text-right text-xs text-muted-foreground tabular-nums @2xl:block"
                    >
                      {time}
                    </time>
                    <span
                      aria-hidden="true"
                      className="grid size-8 place-items-center rounded-full ring-4 ring-background"
                      style={{
                        backgroundColor: `var(--status-${status}-bg)`,
                        color: `var(--status-${status})`,
                      }}
                    >
                      <AppIcon name={icons[event.toStatus]} size={16} />
                    </span>
                    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 rounded-xl border bg-card p-3 transition-colors group-hover/event:border-muted-foreground/40 group-hover/event:bg-muted/70 @2xl:grid-cols-[minmax(0,1fr)_auto_auto] @2xl:gap-4 @2xl:px-4 @2xl:py-3.5">
                      <div className="col-span-full row-start-2 min-w-0 space-y-1.5 @2xl:col-span-1 @2xl:row-start-1">
                        <p className="line-clamp-2 text-sm leading-snug font-semibold tracking-tight [overflow-wrap:anywhere] @2xl:text-[15px]">
                          {event.requestTitle}
                        </p>
                        <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                          <UserAvatar name={event.actor.name} avatarUrl={event.actor.avatarUrl} size="xs" />
                          <span className="truncate">{event.actor.name}</span>
                          <span aria-hidden="true" className="size-0.5 shrink-0 rounded-full bg-muted-foreground" />
                          <span>{event.actor.role}</span>
                        </div>
                      </div>
                      <div className="flex min-w-0 items-center gap-2">
                        {event.fromStatus && (
                          <span className="hidden items-center gap-2 text-xs text-muted-foreground @2xl:inline-flex">
                            {event.fromStatus}
                            <HugeiconsIcon icon={ArrowRight02Icon} size={14} aria-hidden="true" />
                          </span>
                        )}
                        <StatusBadge status={event.toStatus} />
                      </div>
                      <time dateTime={event.occurredAt} className="text-xs text-muted-foreground tabular-nums @2xl:hidden">
                        {time}
                      </time>
                      <HugeiconsIcon
                        icon={ArrowRight01Icon}
                        size={16}
                        aria-hidden="true"
                        className="hidden text-muted-foreground transition-transform motion-safe:group-hover/event:translate-x-0.5 @2xl:block"
                      />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
