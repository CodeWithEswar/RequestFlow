import type {
  HeartbeatDayBucket,
  HeartbeatHistoryItem,
  OverallSystemState,
  PublicServiceCheck,
} from "@/types/status";

export interface OverallStatusSummary {
  overall: OverallSystemState;
  title: string;
  message: string;
  healthyCount: number;
  activeCount: number;
}

export interface AggregatedDailyRow {
  serviceId: PublicServiceCheck["id"];
  date: string; // YYYY-MM-DD (UTC)
  okChecks: number;
  failedChecks: number;
  avgLatencyMs: number | null;
}

export interface AvailabilityRangeSummary {
  recordedDays: number;
  healthyDays: number;
  totalOk: number;
  totalFailed: number;
  totalChecks: number;
  sampledUptimePercent: number | null;
  startDate: string | null;
  endDate: string | null;
}

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Generates an exact contiguous array of `days` UTC calendar date keys
 * (`YYYY-MM-DD`), ending on `now`'s UTC date. Immune to DST and sub-day drift.
 */
export function generateUtcDateKeys(now: Date, days: number): string[] {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const day = now.getUTCDate();
  const keys: string[] = [];

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const d = new Date(Date.UTC(year, month, day - offset));
    keys.push(d.toISOString().slice(0, 10));
  }

  return keys;
}

/**
 * Derives overall system state from individual service probes without ever
 * claiming "All systems operational" when an active service is unknown,
 * degraded, in maintenance, or failing. Intentionally disabled services
 * (`not_configured`) are excluded from active counts.
 */
export function deriveOverallStatus(
  services: readonly Pick<PublicServiceCheck, "id" | "state">[]
): OverallStatusSummary {
  const active = services.filter((s) => s.state !== "not_configured");
  const activeCount = active.length;
  const healthyCount = active.filter((s) => s.state === "operational").length;

  if (activeCount === 0) {
    return {
      overall: "unavailable",
      title: "Status unavailable",
      message: "No monitored cloud services are configured in this environment.",
      healthyCount: 0,
      activeCount: 0,
    };
  }

  const majorCount = active.filter((s) => s.state === "major_outage").length;
  const partialCount = active.filter((s) => s.state === "partial_outage").length;
  const degradedCount = active.filter((s) => s.state === "degraded").length;
  const maintenanceCount = active.filter((s) => s.state === "maintenance").length;
  const unknownCount = active.filter((s) => s.state === "unknown").length;

  if (majorCount >= 2 || majorCount === activeCount) {
    return {
      overall: "major_outage",
      title: "Major service outage",
      message: `${majorCount} of ${activeCount} monitored components are currently unavailable.`,
      healthyCount,
      activeCount,
    };
  }

  if (majorCount > 0 || partialCount > 0) {
    const affected = majorCount + partialCount;
    return {
      overall: "partial_outage",
      title: "Partial service outage",
      message: `${affected} of ${activeCount} monitored components are experiencing disruption.`,
      healthyCount,
      activeCount,
    };
  }

  if (degradedCount > 0) {
    return {
      overall: "degraded",
      title: "Degraded performance",
      message: `${degradedCount} of ${activeCount} monitored components are reporting delayed checks.`,
      healthyCount,
      activeCount,
    };
  }

  if (maintenanceCount > 0) {
    return {
      overall: "maintenance",
      title: "Scheduled maintenance",
      message: `${maintenanceCount} of ${activeCount} monitored components are undergoing maintenance.`,
      healthyCount,
      activeCount,
    };
  }

  if (unknownCount > 0) {
    return {
      overall: "unavailable",
      title: "Status unavailable",
      message: `${unknownCount} of ${activeCount} monitored components have unknown or expired check status.`,
      healthyCount,
      activeCount,
    };
  }

  return {
    overall: "operational",
    title: "All systems operational",
    message:
      activeCount === 1
        ? "The monitored component is healthy."
        : `All ${activeCount} monitored components are healthy.`,
    healthyCount,
    activeCount,
  };
}

export function computeAverageLatencyMs(
  services: readonly Pick<PublicServiceCheck, "latencyMs">[]
): number | null {
  const values = services
    .map((s) => s.latencyMs)
    .filter(
      (v): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0
    );

  if (values.length === 0) return null;
  const sum = values.reduce((acc, value) => acc + value, 0);
  return Math.round(sum / values.length);
}

export function formatLatencyMs(latencyMs: number | null): string {
  if (latencyMs === null || !Number.isFinite(latencyMs)) return "—";
  return `${new Intl.NumberFormat("en-US").format(Math.round(latencyMs))} ms`;
}

function toDayBucket(
  dateKey: string,
  okChecks: number,
  failedChecks: number,
  avgLatencyMs: number | null
): HeartbeatDayBucket {
  const totalChecks = okChecks + failedChecks;
  if (totalChecks <= 0) {
    return {
      date: dateKey,
      status: "no_data",
      okChecks: 0,
      failedChecks: 0,
      totalChecks: 0,
      avgLatencyMs: null,
      uptimePercent: null,
    };
  }

  const status =
    failedChecks === 0
      ? "operational"
      : okChecks > 0
        ? "degraded"
        : "outage";

  return {
    date: dateKey,
    status,
    okChecks,
    failedChecks,
    totalChecks,
    avgLatencyMs:
      typeof avgLatencyMs === "number" && Number.isFinite(avgLatencyMs)
        ? Math.round(avgLatencyMs)
        : null,
    uptimePercent: Math.round((okChecks / totalChecks) * 1000) / 10,
  };
}

/**
 * Aggregates real recorded history entries into exact daily UTC buckets.
 * Days with zero recorded checks are always marked `no_data` (never green).
 */
export function buildDailyAvailabilityBuckets(
  now: Date,
  history: readonly HeartbeatHistoryItem[],
  days = 90
): { buckets: HeartbeatDayBucket[]; recordedDays: number; healthyDays: number } {
  const byDay = new Map<
    string,
    { okChecks: number; failedChecks: number; latencySum: number; latencyCount: number }
  >();

  for (const item of history) {
    const dateKey = item.checkedAt.slice(0, 10);
    if (!DATE_KEY_RE.test(dateKey)) continue;

    const entry = byDay.get(dateKey) ?? {
      okChecks: 0,
      failedChecks: 0,
      latencySum: 0,
      latencyCount: 0,
    };
    if (item.status === "ok") {
      entry.okChecks += 1;
    } else {
      entry.failedChecks += 1;
    }
    if (typeof item.latencyMs === "number" && item.latencyMs >= 0) {
      entry.latencySum += item.latencyMs;
      entry.latencyCount += 1;
    }
    byDay.set(dateKey, entry);
  }

  const dateKeys = generateUtcDateKeys(now, days);
  const buckets: HeartbeatDayBucket[] = [];
  let recordedDays = 0;
  let healthyDays = 0;

  for (const dateKey of dateKeys) {
    const entry = byDay.get(dateKey);
    if (!entry) {
      buckets.push(toDayBucket(dateKey, 0, 0, null));
      continue;
    }

    const avgLatency =
      entry.latencyCount > 0 ? entry.latencySum / entry.latencyCount : null;
    const bucket = toDayBucket(dateKey, entry.okChecks, entry.failedChecks, avgLatency);
    recordedDays += 1;
    if (bucket.status === "operational") {
      healthyDays += 1;
    }
    buckets.push(bucket);
  }

  return { buckets, recordedDays, healthyDays };
}

/**
 * Builds independent `days`-length UTC bucket arrays for each service directly
 * from SQL-aggregated daily rows (avoids any row-count truncation).
 */
export function buildServiceBucketsFromDailyRows(
  now: Date,
  rows: readonly AggregatedDailyRow[],
  days = 90
): Record<PublicServiceCheck["id"], HeartbeatDayBucket[]> {
  const dateKeys = generateUtcDateKeys(now, days);
  const serviceIds: PublicServiceCheck["id"][] = [
    "application",
    "database",
    "auth",
    "scheduler",
  ];

  const maps: Record<PublicServiceCheck["id"], Map<string, AggregatedDailyRow>> = {
    application: new Map(),
    database: new Map(),
    auth: new Map(),
    scheduler: new Map(),
  };

  for (const row of rows) {
    if (!DATE_KEY_RE.test(row.date)) continue;
    if (row.serviceId in maps) {
      maps[row.serviceId].set(row.date, row);
    }
  }

  const result = {} as Record<PublicServiceCheck["id"], HeartbeatDayBucket[]>;
  for (const id of serviceIds) {
    const map = maps[id];
    result[id] = dateKeys.map((dateKey) => {
      const row = map.get(dateKey);
      return row
        ? toDayBucket(dateKey, row.okChecks, row.failedChecks, row.avgLatencyMs)
        : toDayBucket(dateKey, 0, 0, null);
    });
  }

  return result;
}

/**
 * Summarizes sampled availability across a slice of buckets without ever
 * counting `no_data` days as healthy or failed.
 */
export function summarizeAvailabilityRange(
  buckets: readonly HeartbeatDayBucket[]
): AvailabilityRangeSummary {
  let recordedDays = 0;
  let healthyDays = 0;
  let totalOk = 0;
  let totalFailed = 0;

  for (const bucket of buckets) {
    if (bucket.status === "no_data") continue;
    recordedDays += 1;
    if (bucket.status === "operational") {
      healthyDays += 1;
    }
    totalOk += bucket.okChecks;
    totalFailed += bucket.failedChecks;
  }

  const totalChecks = totalOk + totalFailed;
  return {
    recordedDays,
    healthyDays,
    totalOk,
    totalFailed,
    totalChecks,
    sampledUptimePercent:
      totalChecks > 0 ? Math.round((totalOk / totalChecks) * 1000) / 10 : null,
    startDate: buckets[0]?.date ?? null,
    endDate: buckets[buckets.length - 1]?.date ?? null,
  };
}

/**
 * Computes the next scheduled UTC execution from the configured daily cron hour.
 */
export function computeNextDailyUtc(
  now: Date,
  hourUtc = 6,
  minuteUtc = 0
): string {
  const next = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      hourUtc,
      minuteUtc,
      0
    )
  );
  if (next.getTime() <= now.getTime()) {
    next.setUTCDate(next.getUTCDate() + 1);
  }
  return next.toISOString();
}
