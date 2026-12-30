import "server-only";

import { getWorkspaceConfig, isPostgresUrl } from "@/config/workspace.config";
import { getCloudPrisma } from "@/server/database/cloud-prisma";
import {
  buildDailyAvailabilityBuckets,
  buildServiceBucketsFromDailyRows,
  computeAverageLatencyMs,
  computeNextDailyUtc,
  deriveOverallStatus,
  summarizeAvailabilityRange,
  type AggregatedDailyRow,
} from "@/lib/status/aggregation";
import type {
  HeartbeatDayBucket,
  HeartbeatHistoryItem,
  PublicServiceCheck,
  PublicStatusResponse,
} from "@/types/status";

const PROBE_TIMEOUT_MS = 3500;
const SNAPSHOT_TTL_MS = 15_000;
const CRON_SCHEDULE = "0 6 * * *";
const CRON_HOUR_UTC = 6;

let cachedSnapshot: { data: PublicStatusResponse; expiresAt: number } | null = null;
let inFlightPromise: Promise<PublicStatusResponse> | null = null;

interface HeartbeatSummaryRow {
  status: string;
  source: string;
  last_ping_at: Date;
  ping_count: bigint;
}

interface HeartbeatLogRow {
  id: bigint;
  status: string;
  source: string;
  latency_ms: number | null;
  checked_at: Date;
}

interface SqlDailyAggregateRow {
  service_id: PublicServiceCheck["id"];
  day_utc: string;
  ok_checks: bigint;
  failed_checks: bigint;
  avg_latency_ms: number | null;
}

function withTimeout<T>(promise: Promise<T>, ms = PROBE_TIMEOUT_MS): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("probe_timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function probeSupabaseAuth(): Promise<PublicServiceCheck> {
  const config = getWorkspaceConfig();
  if (!config.supabaseUrl || !config.supabasePublishableKey) {
    return {
      id: "auth",
      name: "Authentication",
      description: "Supabase Auth endpoint availability",
      state: "not_configured",
      latencyMs: null,
      detail: "Cloud authentication is not configured in this environment.",
      technicalNote:
        "Requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Endpoint probes do not exercise the full Google OAuth consent flow.",
      historySupport: "sampled_daily",
    };
  }

  const start = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

  try {
    const healthUrl = new URL("/auth/v1/health", config.supabaseUrl);
    const response = await fetch(healthUrl.toString(), {
      method: "GET",
      headers: { apikey: config.supabasePublishableKey },
      signal: controller.signal,
      cache: "no-store",
    });
    const latencyMs = Math.max(1, Math.round(performance.now() - start));

    if (response.ok) {
      return {
        id: "auth",
        name: "Authentication",
        description: "Supabase Auth endpoint availability",
        state: "operational",
        latencyMs,
        detail: "Auth health endpoint responded normally.",
        technicalNote:
          "Verified via GET /auth/v1/health during live probes and daily Cloudflare Cron runs. Confirms reachability only — not the full Google OAuth sign-in flow.",
        historySupport: "sampled_daily",
      };
    }

    return {
      id: "auth",
      name: "Authentication",
      description: "Supabase Auth endpoint availability",
      state: "major_outage",
      latencyMs,
      detail: "Auth health endpoint returned a non-OK status.",
      technicalNote:
        "The Supabase Auth health probe responded with an error status code.",
      historySupport: "sampled_daily",
    };
  } catch {
    return {
      id: "auth",
      name: "Authentication",
      description: "Supabase Auth endpoint availability",
      state: "major_outage",
      latencyMs: null,
      detail: "Unable to reach the authentication service within 3.5s.",
      technicalNote:
        "Timed out or failed to connect to the Supabase Auth health endpoint.",
      historySupport: "sampled_daily",
    };
  } finally {
    clearTimeout(timer);
  }
}

async function probeCloudDatabaseAndHistory(now: Date): Promise<{
  database: PublicServiceCheck;
  scheduler: PublicServiceCheck;
  lastPingAt: string | null;
  lastSuccessfulAt: string | null;
  pingCount: number;
  source: string | null;
  history: HeartbeatHistoryItem[];
  serviceBuckets: Record<PublicServiceCheck["id"], HeartbeatDayBucket[]>;
}> {
  const emptyBuckets = buildServiceBucketsFromDailyRows(now, [], 90);
  const url = process.env.CLOUD_DATABASE_URL?.trim();

  if (!isPostgresUrl(url)) {
    return {
      database: {
        id: "database",
        name: "Cloud database",
        description: "Supabase PostgreSQL connectivity",
        state: "not_configured",
        latencyMs: null,
        detail: "Cloud PostgreSQL is not configured in this environment.",
        technicalNote: "Requires CLOUD_DATABASE_URL with a valid PostgreSQL URI.",
        historySupport: "sampled_daily",
      },
      scheduler: {
        id: "scheduler",
        name: "Scheduled worker",
        description: "Cloudflare keep-alive execution",
        state: "not_configured",
        latencyMs: null,
        detail: "Awaiting Cloud PostgreSQL configuration.",
        technicalNote: "Cron schedule 0 6 * * * (daily at 06:00 UTC).",
        historySupport: "sampled_daily",
      },
      lastPingAt: null,
      lastSuccessfulAt: null,
      pingCount: 0,
      source: null,
      history: [],
      serviceBuckets: emptyBuckets,
    };
  }

  const dbStart = performance.now();
  try {
    const client = getCloudPrisma();
    await withTimeout(client.$queryRaw`SELECT 1`);
    const dbLatencyMs = Math.max(1, Math.round(performance.now() - dbStart));

    let scheduler: PublicServiceCheck = {
      id: "scheduler",
      name: "Scheduled worker",
      description: "Cloudflare keep-alive execution",
      state: "unknown",
      latencyMs: null,
      detail: "No scheduled execution recorded yet.",
      technicalNote:
        "Tracks recorded Cloudflare Cron executions (0 6 * * * UTC) separately from continuous service uptime.",
      historySupport: "sampled_daily",
    };
    let lastPingAt: string | null = null;
    let lastSuccessfulAt: string | null = null;
    let pingCount = 0;
    let source: string | null = null;
    let history: HeartbeatHistoryItem[] = [];
    let serviceBuckets = emptyBuckets;

    try {
      const hbStart = performance.now();
      const [summaryRows, logRows] = await withTimeout(
        Promise.all([
          client.$queryRaw<HeartbeatSummaryRow[]>`
            SELECT status, source, last_ping_at, ping_count
            FROM public.service_heartbeat
            WHERE id = 'primary'
            LIMIT 1
          `,
          client.$queryRaw<HeartbeatLogRow[]>`
            SELECT id, status, source, latency_ms, checked_at
            FROM public.service_heartbeat_log
            ORDER BY checked_at DESC
            LIMIT 90
          `,
        ])
      );
      const hbLatencyMs = Math.max(1, Math.round(performance.now() - hbStart));

      history = logRows.map((row) => ({
        id: row.id.toString(),
        status: row.status,
        source: row.source,
        latencyMs: row.latency_ms,
        checkedAt: row.checked_at.toISOString(),
      }));

      const lastSuccess = history.find((item) => item.status === "ok");
      lastSuccessfulAt = lastSuccess?.checkedAt ?? null;

      const summary = summaryRows[0];
      if (summary) {
        lastPingAt = summary.last_ping_at.toISOString();
        if (!lastSuccessfulAt && summary.status === "ok") {
          lastSuccessfulAt = lastPingAt;
        }
        pingCount = Number(summary.ping_count);
        source = summary.source;

        const ageHours =
          (now.getTime() - summary.last_ping_at.getTime()) / (60 * 60 * 1000);
        const state =
          ageHours <= 36
            ? "operational"
            : ageHours <= 144
              ? "degraded"
              : "unknown";

        scheduler = {
          id: "scheduler",
          name: "Scheduled worker",
          description: "Cloudflare keep-alive execution",
          state,
          latencyMs: hbLatencyMs,
          detail:
            state === "operational"
              ? "Latest scheduled heartbeat is within the expected 36h window."
              : state === "degraded"
                ? "Latest heartbeat is overdue by more than 36 hours."
                : "Last recorded heartbeat is older than 6 days.",
          technicalNote:
            "Persists up to 90 days of sampled daily checks from Cloudflare Cron (0 6 * * * UTC). Does not measure continuous 24/7 uptime.",
          historySupport: "sampled_daily",
        };
      }
    } catch {
      scheduler = {
        id: "scheduler",
        name: "Scheduled worker",
        description: "Cloudflare keep-alive execution",
        state: "unknown",
        latencyMs: null,
        detail: "Heartbeat metadata table could not be read.",
        technicalNote:
          "Unable to query public.service_heartbeat. Verify the heartbeat migration SQL has been applied.",
        historySupport: "sampled_daily",
      };
    }

    // Aggregate per-service checks directly in PostgreSQL by exact UTC calendar day
    // so there is zero row-count truncation across the 90-day window.
    try {
      const aggregatedRows = await withTimeout(
        client.$queryRaw<SqlDailyAggregateRow[]>`
          SELECT
            service_id,
            TO_CHAR((checked_at AT TIME ZONE 'UTC')::date, 'YYYY-MM-DD') AS day_utc,
            COUNT(*) FILTER (WHERE status = 'ok') AS ok_checks,
            COUNT(*) FILTER (WHERE status <> 'ok') AS failed_checks,
            AVG(latency_ms)::float8 AS avg_latency_ms
          FROM public.service_health_history
          WHERE checked_at >= ((NOW() AT TIME ZONE 'UTC')::date - INTERVAL '89 days') AT TIME ZONE 'UTC'
          GROUP BY service_id, (checked_at AT TIME ZONE 'UTC')::date
          ORDER BY day_utc ASC
        `
      );

      const normalized: AggregatedDailyRow[] = aggregatedRows.map((row) => ({
        serviceId: row.service_id,
        date: row.day_utc,
        okChecks: Number(row.ok_checks),
        failedChecks: Number(row.failed_checks),
        avgLatencyMs:
          typeof row.avg_latency_ms === "number" && Number.isFinite(row.avg_latency_ms)
            ? Math.round(row.avg_latency_ms)
            : null,
      }));

      serviceBuckets = buildServiceBucketsFromDailyRows(now, normalized, 90);
    } catch {
      serviceBuckets = {
        ...emptyBuckets,
        scheduler: buildDailyAvailabilityBuckets(now, history, 90).buckets,
      };
    }

    return {
      database: {
        id: "database",
        name: "Cloud database",
        description: "Supabase PostgreSQL connectivity",
        state: "operational",
        latencyMs: dbLatencyMs,
        detail: "PostgreSQL responded to SELECT 1.",
        technicalNote:
          "Checked via Prisma PostgreSQL client using SELECT 1 during live probes and daily Cloudflare Cron runs (90-day sampled retention).",
        historySupport: "sampled_daily",
      },
      scheduler,
      lastPingAt,
      lastSuccessfulAt,
      pingCount,
      source,
      history,
      serviceBuckets,
    };
  } catch {
    return {
      database: {
        id: "database",
        name: "Cloud database",
        description: "Supabase PostgreSQL connectivity",
        state: "major_outage",
        latencyMs: null,
        detail: "Unable to establish a database connection.",
        technicalNote: "SELECT 1 failed or timed out against Cloud PostgreSQL.",
        historySupport: "sampled_daily",
      },
      scheduler: {
        id: "scheduler",
        name: "Scheduled worker",
        description: "Cloudflare keep-alive execution",
        state: "unknown",
        latencyMs: null,
        detail:
          "Cannot read scheduled worker history while the database is unreachable.",
        technicalNote:
          "The Cloudflare worker persists execution logs in Cloud PostgreSQL.",
        historySupport: "sampled_daily",
      },
      lastPingAt: null,
      lastSuccessfulAt: null,
      pingCount: 0,
      source: null,
      history: [],
      serviceBuckets: emptyBuckets,
    };
  }
}

async function computeFreshStatus(): Promise<PublicStatusResponse> {
  const reqStart = performance.now();
  const now = new Date();
  const config = getWorkspaceConfig();

  const [auth, cloud] = await Promise.all([
    probeSupabaseAuth(),
    probeCloudDatabaseAndHistory(now),
  ]);

  const appLatencyMs = Math.max(1, Math.round(performance.now() - reqStart));
  const application: PublicServiceCheck = {
    id: "application",
    name: "Web application",
    description: "RequestFlow frontend and API",
    state: "operational",
    latencyMs: appLatencyMs,
    detail: "Serving requests normally.",
    technicalNote:
      "Measures server-side request execution time during live probes and daily Cloudflare Cron runs (90-day sampled retention).",
    historySupport: "sampled_daily",
  };

  const services: PublicServiceCheck[] = [
    application,
    cloud.database,
    auth,
    cloud.scheduler,
  ];

  const summary = deriveOverallStatus(services);
  const averageLatencyMs = computeAverageLatencyMs(services);
  const schedulerSummary = summarizeAvailabilityRange(
    cloud.serviceBuckets.scheduler
  );

  return {
    overall: summary.overall,
    overallTitle: summary.title,
    overallMessage: summary.message,
    healthyCount: summary.healthyCount,
    activeCount: summary.activeCount,
    checkedAt: now.toISOString(),
    snapshotCached: false,
    averageLatencyMs,
    cronSchedule: CRON_SCHEDULE,
    scheduleLabel: "Daily · 06:00 UTC",
    nextCronUtc: computeNextDailyUtc(now, CRON_HOUR_UTC, 0),
    services,
    localWorkspace: {
      enabled: config.availability.local.enabled,
      note: config.availability.local.enabled
        ? "Enabled on this local loopback instance."
        : "Disabled on hosted deployments by design.",
    },
    heartbeat: {
      lastPingAt: cloud.lastPingAt,
      lastSuccessfulAt: cloud.lastSuccessfulAt,
      pingCount: cloud.pingCount,
      source: cloud.source,
      recordedDays: schedulerSummary.recordedDays,
      healthyDays: schedulerSummary.healthyDays,
    },
    dailyBuckets: cloud.serviceBuckets.scheduler,
    serviceBuckets: cloud.serviceBuckets,
    history: cloud.history.slice(0, 15),
    incidentTrackingEnabled: false,
    incidents: [],
    maintenance: [],
  };
}

/**
 * Returns a sanitized public status snapshot with short in-process caching
 * (15s) and request coalescing so concurrent visitors never trigger unbounded
 * live database probes.
 */
export async function getPublicStatus(): Promise<PublicStatusResponse> {
  const nowMs = Date.now();
  if (cachedSnapshot && cachedSnapshot.expiresAt > nowMs) {
    return { ...cachedSnapshot.data, snapshotCached: true };
  }

  if (!inFlightPromise) {
    inFlightPromise = computeFreshStatus()
      .then((fresh) => {
        cachedSnapshot = {
          data: fresh,
          expiresAt: Date.now() + SNAPSHOT_TTL_MS,
        };
        return fresh;
      })
      .finally(() => {
        inFlightPromise = null;
      });
  }

  return inFlightPromise;
}
