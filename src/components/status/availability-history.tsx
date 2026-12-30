"use client";

import { useState } from "react";
import { summarizeAvailabilityRange } from "@/lib/status/aggregation";
import { cn } from "@/lib/utils";
import type { HeartbeatDayBucket, PublicServiceCheck } from "@/types/status";
import { AvailabilityBar } from "./availability-bar";

type RangeDays = 7 | 30 | 90;

interface AvailabilityHistoryProps {
  services: PublicServiceCheck[];
  serviceBuckets: Record<PublicServiceCheck["id"], HeartbeatDayBucket[]>;
}

function formatUtcShortDate(dateKey: string | null): string {
  if (!dateKey) return "—";
  const [y, m, d] = dateKey.split("-").map(Number);
  if (!y || !m || !d) return dateKey;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

export function AvailabilityHistory({
  services,
  serviceBuckets,
}: AvailabilityHistoryProps) {
  const [range, setRange] = useState<RangeDays>(30);

  return (
    <section aria-labelledby="availability-history-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="availability-history-heading"
          className="text-sm font-semibold tracking-tight text-foreground"
        >
          Availability history
        </h2>

        <div
          role="group"
          aria-label="Availability history range"
          className="inline-flex rounded-lg border bg-card p-0.5"
        >
          {([7, 30, 90] as const).map((days) => {
            const active = range === days;
            return (
              <button
                key={days}
                type="button"
                aria-pressed={active}
                onClick={() => setRange(days)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
                  active
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {days}d
              </button>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border bg-card divide-y">
        {services.map((service) => {
          const allBuckets = serviceBuckets[service.id] ?? [];
          const visibleBuckets = allBuckets.slice(-range);
          const stats = summarizeAvailabilityRange(visibleBuckets);

          return (
            <div key={service.id} className="space-y-2 px-4 py-3.5 sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-foreground">
                  {service.name}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {stats.recordedDays > 0
                    ? `${stats.healthyDays}/${stats.recordedDays} sampled ${
                        stats.recordedDays === 1 ? "day" : "days"
                      } healthy${
                        stats.sampledUptimePercent !== null
                          ? ` · ${stats.sampledUptimePercent}%`
                          : ""
                      }`
                    : "No historical data"}
                </span>
              </div>

              <AvailabilityBar
                buckets={visibleBuckets}
                serviceName={service.name}
              />

              <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                <span>{formatUtcShortDate(stats.startDate)}</span>
                <span>{formatUtcShortDate(stats.endDate)} (Today)</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-muted-foreground">
        <div className="flex flex-wrap items-center gap-3.5">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-[var(--status-approved)]" />
            Operational
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-amber-500" />
            Degraded
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-[var(--status-rejected)]" />
            Outage
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-muted-foreground/35" />
            Unknown / no data
          </span>
        </div>
        <span>
          Dates in UTC · Sampled daily checks, not continuous 24/7 uptime.
        </span>
      </div>
    </section>
  );
}
