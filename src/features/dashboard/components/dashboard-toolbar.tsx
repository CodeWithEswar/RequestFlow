"use client";

import { useSyncExternalStore } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Loading03Icon, Calendar03Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import {
  DASHBOARD_RANGE_LABELS,
} from "@/features/dashboard/schemas/dashboard-query.schema";
import { DASHBOARD_RANGES, type DashboardRange } from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface DashboardToolbarProps {
  range: DashboardRange;
  onRangeChange: (next: DashboardRange) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  lastUpdatedAt?: string;
}

const emptySubscribe = () => () => {};

export function DashboardToolbar({
  range,
  onRangeChange,
  onRefresh,
  isRefreshing,
  lastUpdatedAt,
}: DashboardToolbarProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const formattedTime =
    mounted && lastUpdatedAt
      ? new Intl.DateTimeFormat("en-US", {
          hour: "numeric",
          minute: "2-digit",
        }).format(new Date(lastUpdatedAt))
      : null;

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card/60 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <span className="hidden items-center gap-1.5 pl-1 text-xs font-medium text-muted-foreground sm:inline-flex">
          <HugeiconsIcon icon={Calendar03Icon} size={14} aria-hidden="true" />
          Analytics range
        </span>
        <div
          role="group"
          aria-label="Analytics date range"
          className="flex flex-wrap items-center gap-1 rounded-lg border bg-background p-0.5"
        >
          {DASHBOARD_RANGES.map((option) => {
            const active = range === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => onRangeChange(option)}
                className={cn(
                  "min-h-8 rounded-md px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-7",
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {DASHBOARD_RANGE_LABELS[option]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 sm:justify-end">
        {formattedTime && (
          <span className="text-[11px] text-muted-foreground">
            Updated {formattedTime}
          </span>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isRefreshing}
          onClick={onRefresh}
          aria-label="Refresh dashboard data"
          className="min-h-9 gap-1.5 sm:min-h-8"
        >
          <HugeiconsIcon
            icon={Loading03Icon}
            size={14}
            className={cn(
              isRefreshing && "animate-spin motion-reduce:animate-none"
            )}
            aria-hidden="true"
          />
          <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
        </Button>
      </div>
    </div>
  );
}
