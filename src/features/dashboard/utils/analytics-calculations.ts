import { RequestStatus } from "@/constants/request-status";
import type {
  DashboardActivityPoint,
  DashboardComparisonMetric,
  DashboardRange,
} from "@/types/dashboard";

const MS_PER_DAY = 86_400_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_MINUTE = 60_000;

export interface ResolvedDateBounds {
  key: DashboardRange | "custom";
  label: string;
  /** Inclusive UTC start boundary, or null for all time. */
  start: Date | null;
  /** Exclusive UTC end boundary, or null for all time. */
  end: Date | null;
  /** Preceding equivalent period start (null for all time). */
  previousStart: Date | null;
  /** Preceding equivalent period end (exclusive, null for all time). */
  previousEnd: Date | null;
  bucketInterval: "day" | "week" | "month";
}

function startOfUtcDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

function addUtcDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

/**
 * Resolves inclusive start and exclusive end UTC boundaries for dashboard analytics.
 */
export function resolveDateRangeBounds(
  range: DashboardRange,
  now: Date = new Date(),
  customFrom?: string,
  customTo?: string
): ResolvedDateBounds {
  if (customFrom && customTo) {
    const start = new Date(`${customFrom}T00:00:00.000Z`);
    const endInclusive = new Date(`${customTo}T00:00:00.000Z`);
    const end = addUtcDays(endInclusive, 1);
    const spanMs = Math.max(MS_PER_DAY, end.getTime() - start.getTime());
    const spanDays = Math.round(spanMs / MS_PER_DAY);

    return {
      key: "custom",
      label: `${customFrom} to ${customTo}`,
      start,
      end,
      previousStart: new Date(start.getTime() - spanMs),
      previousEnd: start,
      bucketInterval:
        spanDays <= 35 ? "day" : spanDays <= 120 ? "week" : "month",
    };
  }

  if (range === "all") {
    return {
      key: "all",
      label: "All time",
      start: null,
      end: null,
      previousStart: null,
      previousEnd: null,
      bucketInterval: "month",
    };
  }

  const days = range === "7d" ? 7 : range === "30d" ? 30 : 90;
  const end = addUtcDays(startOfUtcDay(now), 1);
  const start = addUtcDays(end, -days);
  const previousEnd = start;
  const previousStart = addUtcDays(start, -days);

  return {
    key: range,
    label: `Last ${days} days`,
    start,
    end,
    previousStart,
    previousEnd,
    bucketInterval: days <= 35 ? "day" : "week",
  };
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Approved / (Approved + Rejected) * 100.
 * Excludes Cancelled, Draft, and Submitted. Returns null when denominator is 0.
 */
export function calculateApprovalRate(
  approved: number,
  rejected: number
): number | null {
  const safeApproved = Math.max(0, approved);
  const safeRejected = Math.max(0, rejected);
  const total = safeApproved + safeRejected;
  if (total === 0) return null;
  return roundToOneDecimal((safeApproved / total) * 100);
}

/**
 * Rejected / (Approved + Rejected) * 100.
 * Excludes Cancelled, Draft, and Submitted. Returns null when denominator is 0.
 */
export function calculateRejectionRate(
  approved: number,
  rejected: number
): number | null {
  const safeApproved = Math.max(0, approved);
  const safeRejected = Math.max(0, rejected);
  const total = safeApproved + safeRejected;
  if (total === 0) return null;
  return roundToOneDecimal((safeRejected / total) * 100);
}

export interface DecisionDurationSample {
  submittedAt: Date | string | null | undefined;
  decidedAt: Date | string | null | undefined;
}

/**
 * Calculates average decision turnaround time (decidedAt - submittedAt) in milliseconds.
 * Safely ignores missing, unparseable, or negative durations.
 */
export function calculateAverageDecisionTimeMs(
  samples: readonly DecisionDurationSample[]
): { averageMs: number | null; sampleCount: number } {
  let totalMs = 0;
  let sampleCount = 0;

  for (const sample of samples) {
    if (!sample.submittedAt || !sample.decidedAt) continue;
    const submittedMs = new Date(sample.submittedAt).getTime();
    const decidedMs = new Date(sample.decidedAt).getTime();
    if (!Number.isFinite(submittedMs) || !Number.isFinite(decidedMs)) continue;
    const diff = decidedMs - submittedMs;
    if (diff < 0) continue;
    totalMs += diff;
    sampleCount += 1;
  }

  if (sampleCount === 0) {
    return { averageMs: null, sampleCount: 0 };
  }

  return {
    averageMs: Math.round(totalMs / sampleCount),
    sampleCount,
  };
}

/**
 * Calculates non-negative age in milliseconds for a pending submitted request.
 */
export function calculatePendingAgeMs(
  submittedAt: Date | string | null | undefined,
  now: Date = new Date()
): number | null {
  if (!submittedAt) return null;
  const submittedMs = new Date(submittedAt).getTime();
  if (!Number.isFinite(submittedMs)) return null;
  return Math.max(0, now.getTime() - submittedMs);
}

/**
 * Builds a safe comparison metric against the preceding equivalent period.
 * Returns null `percentChange` when previous value is null or 0 (never Infinity).
 */
export function calculateComparison(
  current: number,
  previous: number | null
): DashboardComparisonMetric {
  if (previous === null) {
    return {
      current,
      previous: null,
      delta: null,
      percentChange: null,
    };
  }

  const delta = current - previous;
  const percentChange =
    previous === 0 ? null : roundToOneDecimal((delta / previous) * 100);

  return {
    current,
    previous,
    delta,
    percentChange,
  };
}

export function calculatePercentage(part: number, total: number): number {
  if (total <= 0 || part <= 0) return 0;
  return roundToOneDecimal((part / total) * 100);
}

export function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms < 0) {
    return "—";
  }
  if (ms < MS_PER_MINUTE) {
    return "<1m";
  }
  if (ms < MS_PER_HOUR) {
    return `${Math.round(ms / MS_PER_MINUTE)}m`;
  }
  if (ms < MS_PER_DAY) {
    return `${roundToOneDecimal(ms / MS_PER_HOUR)}h`;
  }
  return `${roundToOneDecimal(ms / MS_PER_DAY)}d`;
}

export function formatRelativeTime(
  isoString: string,
  now: Date = new Date()
): string {
  const targetMs = new Date(isoString).getTime();
  if (!Number.isFinite(targetMs)) return "—";
  const diffMs = Math.max(0, now.getTime() - targetMs);

  if (diffMs < MS_PER_MINUTE) return "Just now";
  if (diffMs < MS_PER_HOUR) {
    const mins = Math.floor(diffMs / MS_PER_MINUTE);
    return `${mins}m ago`;
  }
  if (diffMs < MS_PER_DAY) {
    const hours = Math.floor(diffMs / MS_PER_HOUR);
    return `${hours}h ago`;
  }
  const days = Math.floor(diffMs / MS_PER_DAY);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d ago`;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(new Date(targetMs));
}

export function formatGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export interface TimelineEventInput {
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  occurredAt: Date;
}

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function formatBucketLabel(
  key: string,
  interval: "day" | "week" | "month"
): string {
  const date = new Date(`${key}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return key;
  if (interval === "month") {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      year: "2-digit",
      timeZone: "UTC",
    }).format(date);
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function bucketKeyForDate(
  date: Date,
  interval: "day" | "week" | "month"
): string {
  if (interval === "month") {
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`;
  }
  if (interval === "week") {
    const start = startOfUtcDay(date);
    const day = start.getUTCDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    return toUtcDateKey(addUtcDays(start, diffToMonday));
  }
  return toUtcDateKey(startOfUtcDay(date));
}

/**
 * Aggregates workflow events strictly by their authoritative `occurredAt` timestamps.
 * Never infers historical submissions or decisions from the current Request status.
 */
export function buildActivitySeries(
  events: readonly TimelineEventInput[],
  bounds: ResolvedDateBounds
): DashboardActivityPoint[] {
  const buckets = new Map<string, DashboardActivityPoint>();

  const ensureBucket = (key: string): DashboardActivityPoint => {
    const existing = buckets.get(key);
    if (existing) return existing;
    const created: DashboardActivityPoint = {
      date: key,
      label: formatBucketLabel(key, bounds.bucketInterval),
      created: 0,
      submitted: 0,
      approved: 0,
      rejected: 0,
      cancelled: 0,
    };
    buckets.set(key, created);
    return created;
  };

  // Pre-seed empty buckets for bounded ranges so gaps render honestly at 0.
  if (bounds.start && bounds.end) {
    let cursor = new Date(bounds.start.getTime());
    const maxIterations = 400;
    let count = 0;
    while (cursor.getTime() < bounds.end.getTime() && count < maxIterations) {
      ensureBucket(bucketKeyForDate(cursor, bounds.bucketInterval));
      cursor = addUtcDays(cursor, 1);
      count += 1;
    }
  }

  for (const event of events) {
    if (bounds.start && event.occurredAt.getTime() < bounds.start.getTime()) {
      continue;
    }
    if (bounds.end && event.occurredAt.getTime() >= bounds.end.getTime()) {
      continue;
    }

    const bucket = ensureBucket(
      bucketKeyForDate(event.occurredAt, bounds.bucketInterval)
    );

    if (event.fromStatus === null && event.toStatus === "Draft") {
      bucket.created += 1;
    } else if (event.toStatus === "Submitted") {
      bucket.submitted += 1;
    } else if (event.toStatus === "Approved") {
      bucket.approved += 1;
    } else if (event.toStatus === "Rejected") {
      bucket.rejected += 1;
    } else if (event.toStatus === "Cancelled") {
      bucket.cancelled += 1;
    }
  }

  return Array.from(buckets.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );
}
