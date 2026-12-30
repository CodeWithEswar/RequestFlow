"use client";

import { REQUEST_STATUSES, type RequestStatus } from "@/constants/request-status";
import type { CreatorDashboardSummary } from "@/server/services/dashboard.service";
import { cn } from "@/lib/utils";

const TABS: { label: string; value: RequestStatus | null }[] = [
  { label: "All", value: null },
  { label: "Draft", value: REQUEST_STATUSES.DRAFT },
  { label: "Submitted", value: REQUEST_STATUSES.SUBMITTED },
  { label: "Approved", value: REQUEST_STATUSES.APPROVED },
  { label: "Rejected", value: REQUEST_STATUSES.REJECTED },
  { label: "Cancelled", value: REQUEST_STATUSES.CANCELLED },
];

interface RequestStatusTabsProps {
  activeStatus: RequestStatus | null;
  summary: CreatorDashboardSummary | undefined;
  onStatusChange: (status: RequestStatus | null) => void;
}

export function RequestStatusTabs({
  activeStatus,
  summary,
  onStatusChange,
}: RequestStatusTabsProps) {
  function countFor(status: RequestStatus | null): number | undefined {
    if (!summary) return undefined;
    if (status === null) return summary.total;
    return summary.byStatus[status];
  }

  return (
    <nav
      aria-label="Filter requests by status"
      className="flex w-full min-w-0 max-w-full gap-1.5 overflow-x-auto pb-1"
    >
      {TABS.map((tab) => {
        const active = activeStatus === tab.value;
        const count = countFor(tab.value);
        return (
          <button
            key={tab.label}
            type="button"
            aria-current={active ? "page" : undefined}
            aria-pressed={active}
            onClick={() => onStatusChange(tab.value)}
            className={cn(
              "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9",
              active
                ? "border-primary bg-primary text-primary-foreground shadow-xs"
                : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <span>{tab.label}</span>
            {count !== undefined && (
              <span
                className={cn(
                  "font-mono text-xs tabular-nums",
                  active ? "opacity-85" : "text-muted-foreground"
                )}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
