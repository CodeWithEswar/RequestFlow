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
import { getInitials } from "@/lib/avatar";
import { REQUEST_STATUSES } from "@/constants/request-status";
import type { ReviewQueueItem } from "@/types/review";

interface ReviewTableProps {
  items: ReviewQueueItem[];
  onApprove: (item: ReviewQueueItem) => void;
  onReject: (item: ReviewQueueItem) => void;
}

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

export function ReviewTable({
  items,
  onApprove,
  onReject,
}: ReviewTableProps) {
  return (
    <div className="w-full min-w-0 overflow-hidden rounded-xl border bg-card">
      {/* Mobile stacked cards (zero horizontal table overflow on narrow screens) */}
      <ul className="divide-y md:hidden">
        {items.map((item) => {
          const isSubmitted = item.status === REQUEST_STATUSES.SUBMITTED;
          return (
            <li
              key={item.id}
              className="flex items-start justify-between gap-2 p-4"
            >
              <Link
                href={`/review/${encodeURIComponent(item.id)}`}
                className="min-w-0 flex-1 space-y-2 rounded outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={item.status} />
                  {isSubmitted && item.waitingMs !== null ? (
                    <span className="font-mono text-[11px] text-muted-foreground">
                      Waiting {formatDuration(item.waitingMs)}
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {formatDate(item.decidedAt ?? item.updatedAt)}
                    </span>
                  )}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate text-sm font-medium text-foreground">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {item.creatorName} ·{" "}
                    <span className="font-mono text-[11px]">{item.id}</span>
                  </p>
                </div>
              </Link>
              <ReviewRowMenu
                item={item}
                onApprove={onApprove}
                onReject={onReject}
              />
            </li>
          );
        })}
      </ul>

      {/* Desktop semantic table */}
      <div className="hidden w-full min-w-0 overflow-x-auto md:block">
        <table className="w-full min-w-[740px] border-collapse text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs font-medium text-muted-foreground">
              <th scope="col" className="px-4 py-3 font-medium">
                Request
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Creator
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Submitted
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                Wait / Turnaround
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map((item) => {
              const isSubmitted = item.status === REQUEST_STATUSES.SUBMITTED;
              return (
                <tr
                  key={item.id}
                  className="transition-colors hover:bg-muted/30"
                >
                  <td className="max-w-xs px-4 py-3.5">
                    <Link
                      href={`/review/${encodeURIComponent(item.id)}`}
                      className="group flex min-w-0 items-start gap-3 rounded outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted/60 text-foreground"
                      >
                        <AppIcon name="reviewQueue" size={15} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-foreground group-hover:underline">
                          {item.title}
                        </span>
                        <span className="block truncate font-mono text-[11px] text-muted-foreground">
                          {item.id}
                        </span>
                      </span>
                    </Link>
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="flex size-7 shrink-0 items-center justify-center rounded-full border bg-muted text-[10px] font-semibold"
                      >
                        {getInitials(item.creatorName)}
                      </span>
                      <span className="truncate text-sm text-foreground">
                        {item.creatorName}
                      </span>
                    </div>
                  </td>

                  <td className="px-4 py-3.5">
                    <StatusBadge status={item.status} />
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-muted-foreground">
                    <time
                      dateTime={item.submittedAt}
                      title={
                        item.submissionTimestampSource === "created_fallback"
                          ? "Estimated from creation timestamp"
                          : new Date(item.submittedAt).toLocaleString()
                      }
                    >
                      {formatDate(item.submittedAt)}
                    </time>
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs tabular-nums text-muted-foreground">
                    {isSubmitted
                      ? formatDuration(item.waitingMs)
                      : formatDuration(item.processingTimeMs)}
                  </td>

                  <td className="px-4 py-3.5 text-right">
                    <ReviewRowMenu
                      item={item}
                      onApprove={onApprove}
                      onReject={onReject}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
