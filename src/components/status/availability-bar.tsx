"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatLatencyMs } from "@/lib/status/aggregation";
import { cn } from "@/lib/utils";
import type { HeartbeatDayBucket } from "@/types/status";

function formatUtcDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

const BUCKET_STYLES: Record<HeartbeatDayBucket["status"], string> = {
  operational: "bg-[var(--status-approved)]/85 hover:bg-[var(--status-approved)]",
  degraded: "bg-amber-500/85 hover:bg-amber-500",
  outage: "bg-[var(--status-rejected)]/85 hover:bg-[var(--status-rejected)]",
  no_data: "bg-muted hover:bg-muted-foreground/30",
};

const BUCKET_DOT: Record<HeartbeatDayBucket["status"], string> = {
  operational: "bg-[var(--status-approved)]",
  degraded: "bg-amber-500",
  outage: "bg-[var(--status-rejected)]",
  no_data: "bg-muted-foreground/50",
};

const BUCKET_LABELS: Record<HeartbeatDayBucket["status"], string> = {
  operational: "Operational",
  degraded: "Degraded",
  outage: "Outage",
  no_data: "No data recorded",
};

export function AvailabilityBar({
  buckets,
  serviceName,
}: {
  buckets: readonly HeartbeatDayBucket[];
  serviceName: string;
}) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const selected = selectedDate
    ? buckets.find((b) => b.date === selectedDate) ?? null
    : null;

  return (
    <div className="space-y-2">
      <TooltipProvider delay={80}>
        <div
          className={cn(
            "flex w-full items-stretch",
            buckets.length > 45 ? "gap-px sm:gap-[2px]" : "gap-[2px] sm:gap-[3px]"
          )}
          role="img"
          aria-label={`${serviceName} availability over ${buckets.length} days`}
        >
          {buckets.map((bucket) => {
            const isSelected = selectedDate === bucket.date;
            return (
              <Tooltip key={bucket.date}>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`${serviceName}, ${formatUtcDate(bucket.date)}: ${BUCKET_LABELS[bucket.status]}`}
                      onClick={() =>
                        setSelectedDate((prev) =>
                          prev === bucket.date ? null : bucket.date
                        )
                      }
                      className={cn(
                        "h-7 flex-1 rounded-[2px] transition-all duration-150 outline-none focus-visible:ring-1 focus-visible:ring-ring motion-reduce:transition-none",
                        BUCKET_STYLES[bucket.status],
                        isSelected && "ring-1 ring-foreground/80 ring-offset-1 ring-offset-card"
                      )}
                    />
                  }
                />
                <TooltipContent
                  side="top"
                  sideOffset={6}
                  className="hidden rounded-lg px-2.5 py-2 sm:inline-flex"
                >
                  <div className="space-y-1 text-[11px] leading-snug">
                    <p className="font-semibold">{formatUtcDate(bucket.date)}</p>
                    <p className="opacity-85">{BUCKET_LABELS[bucket.status]}</p>
                    {bucket.status === "no_data" ? (
                      <p className="opacity-70">No monitoring record stored.</p>
                    ) : (
                      <div className="space-y-0.5 pt-0.5 font-mono text-[10px] opacity-90">
                        <p>
                          {bucket.okChecks} passed · {bucket.failedChecks} failed
                        </p>
                        {bucket.uptimePercent !== null && (
                          <p>Sampled: {bucket.uptimePercent}%</p>
                        )}
                        {bucket.avgLatencyMs !== null && (
                          <p>Avg: {formatLatencyMs(bucket.avgLatencyMs)}</p>
                        )}
                      </div>
                    )}
                  </div>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </TooltipProvider>

      {selected && (
        <div
          role="region"
          aria-label={`${serviceName} check details for ${formatUtcDate(selected.date)}`}
          className="rounded-lg border bg-muted/30 px-3 py-2.5 text-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-medium text-foreground">
                  {formatUtcDate(selected.date)}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                  <span
                    className={cn("size-1.5 rounded-full", BUCKET_DOT[selected.status])}
                    aria-hidden="true"
                  />
                  {BUCKET_LABELS[selected.status]}
                </span>
              </div>

              {selected.status === "no_data" ? (
                <p className="text-[11px] text-muted-foreground">
                  No monitoring record stored for this UTC day.
                </p>
              ) : (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                  <span>
                    {selected.okChecks} passed · {selected.failedChecks} failed
                  </span>
                  {selected.uptimePercent !== null && (
                    <span>{selected.uptimePercent}% sampled</span>
                  )}
                  {selected.avgLatencyMs !== null && (
                    <span>Avg {formatLatencyMs(selected.avgLatencyMs)}</span>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              aria-label="Close day details"
              onClick={() => setSelectedDate(null)}
              className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={12} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
