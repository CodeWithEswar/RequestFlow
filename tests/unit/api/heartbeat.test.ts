import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mockQueryRaw = vi.fn();
const mockExecuteRaw = vi.fn();

vi.mock("@/server/database/cloud-prisma", () => ({
  getCloudPrisma: () => ({
    $queryRaw: mockQueryRaw,
    $executeRaw: mockExecuteRaw,
  }),
}));

import { GET, POST } from "@/app/api/internal/heartbeat/route";

describe("POST /api/internal/heartbeat", () => {
  const originalSecret = process.env.CRON_SECRET;

  beforeEach(() => {
    vi.resetAllMocks();
    process.env.CRON_SECRET = "a".repeat(32);
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = originalSecret;
    }
  });

  it("rejects GET requests with 405", () => {
    const response = GET();
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
  });

  it("returns 503 when CRON_SECRET is missing or too short", async () => {
    delete process.env.CRON_SECRET;
    const missing = await POST(
      new Request("http://localhost:3000/api/internal/heartbeat", {
        method: "POST",
      })
    );
    expect(missing.status).toBe(503);

    process.env.CRON_SECRET = "too-short";
    const weak = await POST(
      new Request("http://localhost:3000/api/internal/heartbeat", {
        method: "POST",
        headers: { authorization: "Bearer too-short" },
      })
    );
    expect(weak.status).toBe(503);
    expect(mockQueryRaw).not.toHaveBeenCalled();
  });

  it("returns 401 for missing or invalid Bearer tokens", async () => {
    const noHeader = await POST(
      new Request("http://localhost:3000/api/internal/heartbeat", {
        method: "POST",
      })
    );
    expect(noHeader.status).toBe(401);

    const wrongToken = await POST(
      new Request("http://localhost:3000/api/internal/heartbeat", {
        method: "POST",
        headers: { authorization: `Bearer ${"b".repeat(32)}` },
      })
    );
    expect(wrongToken.status).toBe(401);
    expect(mockQueryRaw).not.toHaveBeenCalled();
  });

  it("upserts the heartbeat row and returns sanitized metadata when authorized", async () => {
    const now = new Date("2026-12-30T10:00:00.000Z");
    mockQueryRaw.mockResolvedValueOnce([
      {
        id: "primary",
        status: "ok",
        source: "cloudflare-cron",
        last_ping_at: now,
        ping_count: BigInt(4),
      },
    ]);
    mockExecuteRaw.mockResolvedValue(1);

    const response = await POST(
      new Request("http://localhost:3000/api/internal/heartbeat", {
        method: "POST",
        headers: {
          authorization: `Bearer ${"a".repeat(32)}`,
          "x-heartbeat-source": "cloudflare-cron",
        },
      })
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store, private");
    const json = (await response.json()) as {
      success: boolean;
      data: { id: string; status: string; source: string; lastPingAt: string; pingCount: string };
    };
    expect(json.success).toBe(true);
    expect(json.data).toMatchObject({
      id: "primary",
      status: "ok",
      source: "cloudflare-cron",
      lastPingAt: "2026-12-30T10:00:00.000Z",
      pingCount: "4",
    });
    expect(typeof (json.data as { latencyMs?: number }).latencyMs).toBe("number");
    expect(mockQueryRaw).toHaveBeenCalledTimes(1);
    expect(mockExecuteRaw).toHaveBeenCalledTimes(4);
  });
});
