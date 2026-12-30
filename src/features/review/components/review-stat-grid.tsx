"use client";

import Link from "next/link";
import { AppIcon } from "@/components/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { REQUEST_STATUSES } from "@/constants/request-status";
import type { ReviewerDashboardSummary } from "@/server/services/dashboard.service";

interface ReviewStatGridProps {
  summary: ReviewerDashboardSummary | undefined;
  isLoading: boolean;
}

export function ReviewStatGrid({ summary, isLoading }: ReviewStatGridProps) {
  const myTotal = summary
    ? summary.myDecisions.approved + summary.myDecisions.rejected
    : undefined;

  const cards = [
    {
      label: "Pending review",
      value: summary?.pendingReview,
      hint: "Awaiting decision",
      href: "/review?status=Submitted",
      icon: "reviewQueue" as const,
      color: "var(--status-submitted)",
    },
    {
      label: "Approved",
      value: summary?.byStatus[REQUEST_STATUSES.APPROVED],
      hint: "All visible approved",
      href: "/review?status=Approved",
      icon: "approved" as const,
      color: "var(--status-approved)",
    },
    {
      label: "Rejected",
      value: summary?.byStatus[REQUEST_STATUSES.REJECTED],
      hint: "All visible rejected",
      href: "/review?status=Rejected",
      icon: "rejected" as const,
      color: "var(--status-rejected)",
    },
    {
      label: "My decisions",
      value: myTotal,
      hint: summary
        ? `${summary.myDecisions.approved} approved · ${summary.myDecisions.rejected} rejected`
        : "Decisions made by you",
      href: "/review/history?scope=mine",
      icon: "workflowHistory" as const,
      color: undefined,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {cards.map((card) => (
        <Link
          key={card.label}
          href={card.href}
          className="group rounded-xl border bg-card px-4 py-3.5 transition-colors hover:border-muted-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-medium text-muted-foreground">
              {card.label}
            </span>
            <span
              aria-hidden="true"
              className="text-muted-foreground"
              style={card.color ? { color: card.color } : undefined}
            >
              <AppIcon name={card.icon} size={15} />
            </span>
          </div>
          {isLoading ? (
            <Skeleton className="mt-2 h-7 w-12 motion-reduce:animate-none" />
          ) : (
            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {card.value !== undefined ? card.value : "—"}
            </p>
          )}
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {card.hint}
          </p>
        </Link>
      ))}
    </div>
  );
}
