"use client";

import { formatLatencyMs } from "@/lib/status/aggregation";
import { formatTimestampLocal, formatTimestampUtc } from "./status-theme";

interface InfrastructureMetricsProps {
  healthyCount: number;
  activeCount: number;
  averageLatencyMs: number | null;
  lastPingAt: string | null;
  pingCount: number;
  nextCronUtc: string;
}

export function InfrastructureMetrics({
  healthyCount,
  activeCount,
  averageLatencyMs,
  lastPingAt,
  pingCount,
  nextCronUtc,
}: InfrastructureMetricsProps) {
  return (
    <section
      aria-label="Infrastructure metrics"
      className="grid grid-cols-1 overflow-hidden rounded-xl border bg-card divide-y sm:grid-cols-2 md:grid-cols-4 md:divide-x md:divide-y-0"
    >
      <div className="px-4 py-3.5 sm:border-r sm:border-b md:border-r-0 md:border-b-0 sm:px-5">
        <p className="text-[11px] font-medium text-muted-foreground">
          Healthy components
        </p>
        <p className="mt-1 font-mono text-xl font-semibold tracking-tight text-foreground tabular-nums">
          {healthyCount}/{activeCount}
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          Active monitored services
        </p>
      </div>

      <div className="px-4 py-3.5 sm:border-b md:border-b-0 sm:px-5">
        <p className="text-[11px] font-medium text-muted-foreground">
          Average probe latency
        </p>
        <p className="mt-1 font-mono text-xl font-semibold tracking-tight text-foreground tabular-nums">
          {formatLatencyMs(averageLatencyMs)}
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          Latest server-side check
        </p>
      </div>

      <div className="px-4 py-3.5 sm:border-r md:border-r-0 sm:px-5">
        <p className="text-[11px] font-medium text-muted-foreground">
          Last scheduled check
        </p>
        <p className="mt-1 text-base font-semibold tracking-tight text-foreground tabular-nums">
          {formatTimestampLocal(lastPingAt)}
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {pingCount} recorded execution{pingCount === 1 ? "" : "s"}
        </p>
      </div>

      <div className="px-4 py-3.5 sm:px-5">
        <p className="text-[11px] font-medium text-muted-foreground">
          Next scheduled check
        </p>
        <p className="mt-1 text-base font-semibold tracking-tight text-foreground tabular-nums">
          {formatTimestampUtc(nextCronUtc).replace(/^[A-Za-z]+\s+\d+,\s+/, "")}
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {formatTimestampLocal(nextCronUtc)} local
        </p>
      </div>
    </section>
  );
}
