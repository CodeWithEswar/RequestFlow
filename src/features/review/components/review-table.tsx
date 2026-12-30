"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  MoreHorizontalIcon,
} from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDuration } from "@/features/dashboard/utils/analytics-calculations";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { RequestsViewMode } from "@/hooks/use-requests-view";
import { REQUEST_STATUSES } from "@/constants/request-status";
import type { DecisionHistoryItem, ReviewQueueItem } from "@/types/review";

type ReviewTableProps = { viewMode: RequestsViewMode } & (
  | { history: true; items: DecisionHistoryItem[] }
  | {
      history?: false;
      items: ReviewQueueItem[];
      onApprove: (item: ReviewQueueItem) => void;
      onReject: (item: ReviewQueueItem) => void;
    }
);

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

function ReviewRowMenu({
  item,
  onApprove,
  onReject,
}: {
  item: ReviewQueueItem;
  onApprove: (item: ReviewQueueItem) => void;
  onReject: (item: ReviewQueueItem) => void;
}) {
  const isSubmitted = item.status === REQUEST_STATUSES.SUBMITTED;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="relative z-10 size-9 rounded-lg @3xl:size-8"
            aria-label={`Actions for ${item.title}`}
          />
        }
      >
        <HugeiconsIcon
          icon={MoreHorizontalIcon}
          size={16}
          aria-hidden="true"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Review actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            render={<Link href={`/review/${encodeURIComponent(item.id)}`} />}
          >
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              size={15}
              aria-hidden="true"
            />
            <span>{isSubmitted ? "Open review" : "View details"}</span>
          </DropdownMenuItem>

          {isSubmitted && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onApprove(item)}>
                <AppIcon name="approveRequest" size={15} />
                <span>Approve</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onClick={() => onReject(item)}
              >
                <AppIcon name="rejectRequest" size={15} />
                <span>Reject</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Person({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <UserAvatar name={name} avatarUrl={avatarUrl} />
      <span className="truncate" title={name}>{name}</span>
    </span>
  );
}

function describeItem(item: ReviewQueueItem | DecisionHistoryItem) {
  const decision = "decision" in item;
  const pending = !decision && item.status === REQUEST_STATUSES.SUBMITTED;
  const date = decision ? item.occurredAt : item.submittedAt;
  const estimated = !decision && item.submissionTimestampSource === "created_fallback";
  const id = decision ? item.requestId : item.id;
  return {
    href: `/review/${encodeURIComponent(id)}`,
    id,
    title: decision ? item.requestTitle : item.title,
    status: decision ? item.decision : item.status,
    reviewer: decision ? item.actor.name : item.decidedByName,
    reviewerAvatarUrl: decision ? item.actor.avatarUrl : item.decidedByAvatarUrl,
    duration: formatDuration(pending ? item.waitingMs : item.processingTimeMs),
    durationLabel: pending ? "Waiting" : "Turnaround",
    timestamp: (
      <time
        dateTime={date}
        title={estimated ? "Estimated from creation time" : new Date(date).toLocaleString()}
        className="whitespace-nowrap text-xs text-muted-foreground tabular-nums"
      >
        {estimated && "≈ "}{formatDate(date)}
        {decision && (
          <span className="ml-1 @2xl:ml-0 @2xl:block">
            {new Date(date).toLocaleTimeString("en-US", { timeStyle: "short" })}
          </span>
        )}
      </time>
    ),
  };
}

export function ReviewTable(props: ReviewTableProps) {
  const grid = props.viewMode === "grid";
  const rows = props.items.map(item => ({
    ...describeItem(item),
    key: item.id,
    creator: item.creatorName,
    creatorAvatarUrl: item.creatorAvatarUrl,
    menu: !props.history && "status" in item ? (
      <ReviewRowMenu item={item} onApprove={props.onApprove} onReject={props.onReject} />
    ) : null,
  }));

  return (
    <>
      <ul className={cn(
        "grid grid-cols-1 gap-3",
        grid ? "@2xl:grid-cols-2 @2xl:gap-4 @min-[60rem]:grid-cols-3" : "@2xl:hidden"
      )}>
        {rows.map(row => (
          <li key={row.key} className="min-w-0">
            <Card size="sm" className="relative h-full gap-0 rounded-xl py-0 transition-shadow hover:ring-foreground/20">
              <div className={cn("flex flex-1 flex-col", grid ? "gap-3 p-4" : "gap-1.5 px-3.5 py-2.5")}>
                <div className="flex items-center justify-between gap-1">
                  <StatusBadge status={row.status} />
                  {props.history ? (
                    <span className="text-xs text-muted-foreground">{row.durationLabel} {row.duration}</span>
                  ) : row.menu}
                </div>
                <h2 className={cn("leading-snug font-semibold tracking-tight", grid ? "text-base" : "text-sm")}>
                  <Link
                    href={row.href}
                    className="rounded outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-ring"
                  >
                    <span className="line-clamp-2 [overflow-wrap:anywhere]">{row.title}</span>
                  </Link>
                </h2>
                {grid && <span className="truncate font-mono text-[11px] text-muted-foreground">{row.id}</span>}
                <dl className="mt-auto grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 text-xs">
                  <dt className="text-muted-foreground">Creator</dt>
                  <dd><Person name={row.creator} avatarUrl={row.creatorAvatarUrl} /></dd>
                  {row.reviewer && (
                    <>
                      <dt className="text-muted-foreground">Reviewer</dt>
                      <dd><Person name={row.reviewer} avatarUrl={row.reviewerAvatarUrl} /></dd>
                    </>
                  )}
                </dl>
              </div>
              <div className="flex items-center justify-between gap-1 border-t bg-muted/25 px-3.5 py-2.5 text-xs sm:px-4">
                {props.history ? (
                  <>
                    {row.timestamp}
                    <span className="inline-flex items-center gap-1 font-medium">Details <HugeiconsIcon icon={ArrowRight01Icon} size={14} aria-hidden="true" /></span>
                  </>
                ) : (
                  <>
                    <span className="text-muted-foreground"><span className="sr-only">Submitted </span>{row.timestamp}</span>
                    <span>{row.durationLabel} {row.duration}</span>
                  </>
                )}
              </div>
            </Card>
          </li>
        ))}
      </ul>

      {!grid && (
        <Card size="sm" className="hidden rounded-xl py-0 @2xl:block">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
              <tr className="*:px-3 *:py-3 *:font-medium">
                <th scope="col" className="pl-4!">Request</th>
                <th scope="col" className={cn("w-[19%]", props.history && "hidden @4xl:table-cell")}>Creator</th>
                <th scope="col" className="w-32">{props.history ? "Decision" : "Status"}</th>
                {props.history && <th scope="col" className="w-40 @4xl:w-[18%]">Reviewer</th>}
                <th scope="col" className="w-27 @4xl:w-30">{props.history ? "Decided" : "Submitted"}</th>
                <th scope="col" className="w-24 @4xl:w-29">{props.history ? "Turnaround" : "Review time"}</th>
                {!props.history && <th scope="col" className="w-14"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map(row => (
                <tr key={row.key} className="transition-colors hover:bg-muted/30 *:px-3 *:py-3.5">
                  <td className="pl-4!">
                    <Link href={row.href} className="group block rounded outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      <span className="block truncate font-medium group-hover:underline" title={row.title}>{row.title}</span>
                      <span className={cn("block truncate font-mono text-[11px] text-muted-foreground", props.history && "hidden @4xl:block")} title={row.id}>{row.id}</span>
                      {props.history && (
                        <span className="block truncate text-xs text-muted-foreground @4xl:hidden" title={row.id}>
                          By {row.creator}
                        </span>
                      )}
                    </Link>
                  </td>
                  <td className={props.history ? "hidden @4xl:table-cell" : undefined}>
                    <Person name={row.creator} avatarUrl={row.creatorAvatarUrl} />
                  </td>
                  <td><StatusBadge status={row.status} /></td>
                  {props.history && <td><Person name={row.reviewer ?? ""} avatarUrl={row.reviewerAvatarUrl} /></td>}
                  <td>{row.timestamp}</td>
                  <td className="text-xs tabular-nums">
                    {!props.history && <span className="block text-muted-foreground">{row.durationLabel}</span>}
                    {row.duration}
                  </td>
                  {!props.history && <td>{row.menu}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </>
  );
}
