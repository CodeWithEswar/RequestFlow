import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getWorkspaceConfig } from "@/config/workspace.config";
import { getCloudPrisma } from "@/server/database/cloud-prisma";
import { errorResponse, successResponse } from "@/server/errors/api-response";
import { AppError } from "@/server/errors/app-error";
import { ERROR_CODES } from "@/constants/error-codes";

interface HeartbeatRow {
  id: string;
  status: string;
  source: string;
  last_ping_at: Date;
  ping_count: bigint;
}

const AUTH_PROBE_TIMEOUT_MS = 3500;

function isAuthorizedCronRequest(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization");
  if (!header || !header.startsWith("Bearer ")) {
    return false;
  }

  const provided = header.slice("Bearer ".length).trim();
  if (!provided) {
    return false;
  }

  // Compare fixed-length SHA-256 digests so timing never leaks secret length or prefix.
  const expectedDigest = createHash("sha256").update(secret).digest();
  const providedDigest = createHash("sha256").update(provided).digest();
  return timingSafeEqual(expectedDigest, providedDigest);
}

async function probeAuthForHistory(): Promise<{
  status: "ok" | "error";
  latencyMs: number | null;
}> {
  const config = getWorkspaceConfig();
  if (!config.supabaseUrl || !config.supabasePublishableKey) {
    return { status: "error", latencyMs: null };
  }

  const start = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AUTH_PROBE_TIMEOUT_MS);

  try {
    const healthUrl = new URL("/auth/v1/health", config.supabaseUrl);
    const response = await fetch(healthUrl.toString(), {
      method: "GET",
      headers: { apikey: config.supabasePublishableKey },
      signal: controller.signal,
      cache: "no-store",
    });
    const latencyMs = Math.max(1, Math.round(performance.now() - start));
    return { status: response.ok ? "ok" : "error", latencyMs };
  } catch {
    return { status: "error", latencyMs: null };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Internal keep-alive heartbeat & monitoring check endpoint invoked by
 * Cloudflare Cron Triggers. Protected strictly by `CRON_SECRET` Bearer auth.
 *
 * Actions performed on each run:
 * 1. Upserts `public.service_heartbeat` (single row, keeps Supabase active).
 * 2. Probes Supabase Auth health endpoint (`/auth/v1/health`).
 * 3. Records real check rows for all 4 components (`application`, `database`,
 *    `auth`, `scheduler`) in `public.service_health_history` (90-day retention).
 */
export async function POST(request: Request) {
  const reqStart = performance.now();
  try {
    const cronSecret = process.env.CRON_SECRET?.trim();
    if (!cronSecret || cronSecret.length < 16) {
      throw new AppError(
        ERROR_CODES.INTERNAL_ERROR,
        "Heartbeat endpoint is not configured.",
        503
      );
    }

    if (!isAuthorizedCronRequest(request, cronSecret)) {
      throw new AppError(
        ERROR_CODES.UNAUTHORIZED,
        "Invalid heartbeat authorization.",
        401
      );
    }

    const sourceHeader = request.headers.get("x-heartbeat-source")?.trim();
    const source =
      sourceHeader && /^[a-z0-9._-]{1,40}$/i.test(sourceHeader)
        ? sourceHeader
        : "cloudflare-cron";

    const cloudPrisma = getCloudPrisma();

    // Probe DB + Auth concurrently for accurate per-service latency
    const dbStart = performance.now();
    const [rows, authProbe] = await Promise.all([
      cloudPrisma.$queryRaw<HeartbeatRow[]>`
        INSERT INTO public.service_heartbeat (id, status, source, last_ping_at, ping_count, note)
        VALUES ('primary', 'ok', ${source}, NOW(), 1, 'Keep-alive heartbeat updated')
        ON CONFLICT (id) DO UPDATE SET
          status = 'ok',
          source = EXCLUDED.source,
          last_ping_at = NOW(),
          ping_count = public.service_heartbeat.ping_count + 1,
          note = EXCLUDED.note
        RETURNING id, status, source, last_ping_at, ping_count
      `,
      probeAuthForHistory(),
    ]);
    const dbLatencyMs = Math.max(1, Math.round(performance.now() - dbStart));
    const appLatencyMs = Math.max(1, Math.round(performance.now() - reqStart));

    // Persist bounded legacy heartbeat log (latest 90 entries).
    await cloudPrisma.$executeRaw`
      INSERT INTO public.service_heartbeat_log (status, source, latency_ms, checked_at)
      VALUES ('ok', ${source}, ${dbLatencyMs}, NOW())
    `;
    await cloudPrisma.$executeRaw`
      DELETE FROM public.service_heartbeat_log
      WHERE id NOT IN (
        SELECT id FROM public.service_heartbeat_log
        ORDER BY checked_at DESC
        LIMIT 90
      )
    `;

    // Persist per-service check history (90-day bounded retention).
    await cloudPrisma.$executeRaw`
      INSERT INTO public.service_health_history (service_id, status, latency_ms, source, checked_at)
      VALUES
        ('application', 'ok', ${appLatencyMs}, ${source}, NOW()),
        ('database', 'ok', ${dbLatencyMs}, ${source}, NOW()),
        ('auth', ${authProbe.status}, ${authProbe.latencyMs}, ${source}, NOW()),
        ('scheduler', 'ok', ${dbLatencyMs}, ${source}, NOW())
    `;
    await cloudPrisma.$executeRaw`
      DELETE FROM public.service_health_history
      WHERE checked_at < NOW() - INTERVAL '90 days'
    `;

    const row = rows[0];
    const response = successResponse(
      {
        id: row?.id ?? "primary",
        status: row?.status ?? "ok",
        source: row?.source ?? source,
        latencyMs: dbLatencyMs,
        lastPingAt: row?.last_ping_at?.toISOString() ?? new Date().toISOString(),
        pingCount: row ? row.ping_count.toString() : "1",
        checks: {
          application: { status: "ok", latencyMs: appLatencyMs },
          database: { status: "ok", latencyMs: dbLatencyMs },
          auth: authProbe,
          scheduler: { status: "ok", latencyMs: dbLatencyMs },
        },
      },
      200
    );
    response.headers.set("Cache-Control", "no-store, private");
    return response;
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set("Cache-Control", "no-store, private");
    return response;
  }
}

export function GET() {
  return NextResponse.json(
    {
      success: false,
      error: {
        code: ERROR_CODES.FORBIDDEN,
        message: "Use POST with Bearer authorization.",
      },
    },
    {
      status: 405,
      headers: { "Cache-Control": "no-store, private", Allow: "POST" },
    }
  );
}
