"use client";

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

const BUCKET_LABELS: Record<HeartbeatDayBucket["status"], string> = {
  operational: "Operational",
  degraded: "Degraded",
  outage: "Failed",
  no_data: "No data recorded",
};

export function AvailabilityBar({
  buckets,
  serviceName,
}: {
  buckets: readonly HeartbeatDayBucket[];
  serviceName: string;
}) {
  return (
    <TooltipProvider delay={80}>
      <div
        className="flex w-full items-stretch gap-[2px] sm:gap-[3px]"
        role="img"
        aria-label={`${serviceName} availability over ${buckets.length} days`}
      >
        {buckets.map((bucket) => (
          <Tooltip key={bucket.date}>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label={`${serviceName}, ${formatUtcDate(bucket.date)}: ${BUCKET_LABELS[bucket.status]}`}
                  className={cn(
                    "h-6 flex-1 rounded-[2px] transition-colors duration-150 outline-none focus-visible:ring-1 focus-visible:ring-ring sm:h-7 motion-reduce:transition-none",
                    BUCKET_STYLES[bucket.status]
                  )}
                />
              }
            />
            <TooltipContent side="top" sideOffset={6} className="rounded-lg px-2.5 py-2">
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
        ))}
      </div>
    </TooltipProvider>
  );
}
