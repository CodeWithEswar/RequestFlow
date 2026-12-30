import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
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

/**
 * Internal keep-alive heartbeat endpoint invoked by Cloudflare Cron Triggers.
 * Protected strictly by `CRON_SECRET` Bearer authentication.
 * Upserts a single row in `public.service_heartbeat` (RLS enabled, no public grants).
 */
export async function POST(request: Request) {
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
    const rows = await cloudPrisma.$queryRaw<HeartbeatRow[]>`
      INSERT INTO public.service_heartbeat (id, status, source, last_ping_at, ping_count, note)
      VALUES ('primary', 'ok', ${source}, NOW(), 1, 'Keep-alive heartbeat updated')
      ON CONFLICT (id) DO UPDATE SET
        status = 'ok',
        source = EXCLUDED.source,
        last_ping_at = NOW(),
        ping_count = public.service_heartbeat.ping_count + 1,
        note = EXCLUDED.note
      RETURNING id, status, source, last_ping_at, ping_count
    `;

    const row = rows[0];
    const response = successResponse(
      {
        id: row?.id ?? "primary",
        status: row?.status ?? "ok",
        source: row?.source ?? source,
        lastPingAt: row?.last_ping_at?.toISOString() ?? new Date().toISOString(),
        pingCount: row ? row.ping_count.toString() : "1",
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
