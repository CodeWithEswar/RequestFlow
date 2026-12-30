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
      className="grid grid-cols-2 overflow-hidden rounded-xl border bg-card md:grid-cols-4"
    >
      <div className="border-r border-b px-3.5 py-3 sm:px-5 sm:py-3.5 md:border-b-0">
        <p className="text-[11px] font-medium text-muted-foreground">
          Healthy components
        </p>
        <p className="mt-1 font-mono text-lg font-semibold tracking-tight text-foreground tabular-nums sm:text-xl">
          {healthyCount}/{activeCount}
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          Active services
        </p>
      </div>

      <div className="border-b px-3.5 py-3 sm:px-5 sm:py-3.5 md:border-r md:border-b-0">
        <p className="text-[11px] font-medium text-muted-foreground">
          Avg probe latency
        </p>
        <p className="mt-1 font-mono text-lg font-semibold tracking-tight text-foreground tabular-nums sm:text-xl">
          {formatLatencyMs(averageLatencyMs)}
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          Latest server check
        </p>
      </div>

      <div className="border-r px-3.5 py-3 sm:px-5 sm:py-3.5">
        <p className="text-[11px] font-medium text-muted-foreground">
          Last scheduled
        </p>
        <p className="mt-1 text-[13px] font-semibold tracking-tight text-foreground tabular-nums sm:text-base">
          {formatTimestampLocal(lastPingAt)}
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {pingCount} execution{pingCount === 1 ? "" : "s"}
        </p>
      </div>

      <div className="px-3.5 py-3 sm:px-5 sm:py-3.5">
        <p className="text-[11px] font-medium text-muted-foreground">
          Next scheduled
        </p>
        <p className="mt-1 text-[13px] font-semibold tracking-tight text-foreground tabular-nums sm:text-base">
          {formatTimestampUtc(nextCronUtc).replace(/^[A-Za-z]+\s+\d+,\s+/, "")}
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {formatTimestampLocal(nextCronUtc)}
        </p>
      </div>
    </section>
  );
}
