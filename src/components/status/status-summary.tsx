"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";
import type { OverallSystemState } from "@/types/status";
import { OVERALL_STATE_META, formatTimestampLocal } from "./status-theme";
import { StatusRefreshButton } from "./status-refresh-button";

interface StatusSummaryProps {
  overall: OverallSystemState;
  title: string;
  message: string;
  healthyCount: number;
  activeCount: number;
  checkedAt: string;
  isFetching: boolean;
  isStaleError: boolean;
  onRefresh: () => void;
}

export function StatusSummary({
  overall,
  title,
  message,
  healthyCount,
  activeCount,
  checkedAt,
  isFetching,
  isStaleError,
  onRefresh,
}: StatusSummaryProps) {
  const meta = OVERALL_STATE_META[overall];

  return (
    <section
      aria-label="Overall system status"
      className="rounded-xl border bg-card"
    >
      <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-start gap-3">
          <HugeiconsIcon
            icon={meta.icon}
            size={18}
            className={cn("mt-0.5 shrink-0", meta.text)}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p
              role="status"
              aria-live="polite"
              className="text-sm font-semibold tracking-tight text-foreground sm:text-[15px]"
            >
              {title}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
              {message}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3 pl-7 sm:justify-end sm:pl-0">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="font-mono font-medium text-foreground tabular-nums">
              {healthyCount}/{activeCount} healthy
            </span>
          </div>
          <StatusRefreshButton isFetching={isFetching} onRefresh={onRefresh} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2 text-[11px] text-muted-foreground sm:px-5">
        <span>Last checked · {formatTimestampLocal(checkedAt)}</span>
        {isStaleError && (
          <span
            role="alert"
            className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400"
          >
            <HugeiconsIcon icon={Alert02Icon} size={12} aria-hidden="true" />
            Refresh failed — showing previous snapshot
          </span>
        )}
      </div>
    </section>
  );
}
