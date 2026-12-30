import { describe, expect, it } from "vitest";
import {
  buildDailyAvailabilityBuckets,
  buildServiceBucketsFromDailyRows,
  computeAverageLatencyMs,
  computeNextDailyUtc,
  deriveOverallStatus,
  formatLatencyMs,
  generateUtcDateKeys,
  summarizeAvailabilityRange,
} from "@/lib/status/aggregation";

describe("status aggregation and formatting", () => {
  it("reports operational only when every active service is operational and ignores disabled ones", () => {
    const result = deriveOverallStatus([
      { id: "application", state: "operational" },
      { id: "database", state: "operational" },
      { id: "auth", state: "not_configured" },
      { id: "scheduler", state: "operational" },
    ]);
    expect(result).toEqual({
      overall: "operational",
      title: "All systems operational",
      message: "All 3 monitored components are healthy.",
      healthyCount: 3,
      activeCount: 3,
    });
  });

  it("never reports operational when a service is unknown or expired", () => {
    const result = deriveOverallStatus([
      { id: "application", state: "operational" },
      { id: "database", state: "operational" },
      { id: "scheduler", state: "unknown" },
    ]);
    expect(result.overall).toBe("unavailable");
    expect(result.title).toBe("Status unavailable");
    expect(result.healthyCount).toBe(2);
    expect(result.activeCount).toBe(3);
  });

  it("prioritizes major_outage > partial_outage > degraded > maintenance", () => {
    expect(
      deriveOverallStatus([
        { id: "application", state: "operational" },
        { id: "database", state: "major_outage" },
        { id: "auth", state: "major_outage" },
      ]).overall
    ).toBe("major_outage");

    expect(
      deriveOverallStatus([
        { id: "application", state: "operational" },
        { id: "database", state: "major_outage" },
        { id: "auth", state: "degraded" },
      ]).overall
    ).toBe("partial_outage");

    expect(
      deriveOverallStatus([
        { id: "application", state: "operational" },
        { id: "scheduler", state: "degraded" },
      ]).overall
    ).toBe("degraded");

    expect(
      deriveOverallStatus([
        { id: "application", state: "operational" },
        { id: "database", state: "maintenance" },
      ]).overall
    ).toBe("maintenance");
  });

  it("handles zero active services gracefully", () => {
    const result = deriveOverallStatus([
      { id: "database", state: "not_configured" },
    ]);
    expect(result.overall).toBe("unavailable");
    expect(result.activeCount).toBe(0);
  });

  it("formats latency with thousands separators and calculates rounded average", () => {
    expect(formatLatencyMs(1166)).toBe("1,166 ms");
    expect(formatLatencyMs(null)).toBe("—");
    expect(
      computeAverageLatencyMs([
        { latencyMs: 10 },
        { latencyMs: 30 },
        { latencyMs: null },
      ])
    ).toBe(20);
    expect(computeAverageLatencyMs([{ latencyMs: null }])).toBeNull();
  });

  it("generates exact contiguous UTC calendar dates ending today", () => {
    const now = new Date("2026-12-30T23:55:00.000Z");
    const keys30 = generateUtcDateKeys(now, 30);
    expect(keys30).toHaveLength(30);
    expect(keys30[0]).toBe("2026-12-01");
    expect(keys30[29]).toBe("2026-12-30");

    const keys7 = generateUtcDateKeys(new Date("2026-03-02T01:00:00.000Z"), 7);
    expect(keys7[0]).toBe("2026-02-24");
    expect(keys7[6]).toBe("2026-03-02");
  });

  it("keeps per-service daily buckets independent and calculates exact range summaries", () => {
    const now = new Date("2026-12-30T10:00:00.000Z");
    const serviceBuckets = buildServiceBucketsFromDailyRows(
      now,
      [
        {
          serviceId: "application",
          date: "2026-12-30",
          okChecks: 2,
          failedChecks: 0,
          avgLatencyMs: 95,
        },
        {
          serviceId: "auth",
          date: "2026-12-29",
          okChecks: 0,
          failedChecks: 1,
          avgLatencyMs: 420,
        },
      ],
      7
    );

    expect(serviceBuckets.application[6]).toMatchObject({
      date: "2026-12-30",
      status: "operational",
      okChecks: 2,
      failedChecks: 0,
      uptimePercent: 100,
    });
    expect(serviceBuckets.auth[5]).toMatchObject({
      date: "2026-12-29",
      status: "outage",
      okChecks: 0,
      failedChecks: 1,
      uptimePercent: 0,
    });
    expect(serviceBuckets.auth[6]?.status).toBe("no_data");
    expect(serviceBuckets.database[6]?.status).toBe("no_data");

    expect(summarizeAvailabilityRange(serviceBuckets.application)).toEqual({
      recordedDays: 1,
      healthyDays: 1,
      totalOk: 2,
      totalFailed: 0,
      totalChecks: 2,
      sampledUptimePercent: 100,
      startDate: "2026-12-24",
      endDate: "2026-12-30",
    });
    expect(summarizeAvailabilityRange(serviceBuckets.database)).toMatchObject({
      recordedDays: 0,
      healthyDays: 0,
      sampledUptimePercent: null,
    });
  });

  it("marks days without recorded checks as no_data and computes real daily states", () => {
    const now = new Date("2026-12-30T10:00:00.000Z");
    const { buckets, recordedDays, healthyDays } = buildDailyAvailabilityBuckets(
      now,
      [
        {
          id: "1",
          status: "ok",
          source: "cloudflare-cron",
          latencyMs: 120,
          checkedAt: "2026-12-30T06:00:00.000Z",
        },
        {
          id: "2",
          status: "ok",
          source: "cloudflare-cron",
          latencyMs: 80,
          checkedAt: "2026-12-29T06:00:00.000Z",
        },
        {
          id: "3",
          status: "error",
          source: "cloudflare-cron",
          latencyMs: 500,
          checkedAt: "2026-12-29T06:10:00.000Z",
        },
      ],
      7
    );

    expect(buckets).toHaveLength(7);
    expect(recordedDays).toBe(2);
    expect(healthyDays).toBe(1);
    expect(buckets[0]?.status).toBe("no_data");
    expect(buckets[5]).toMatchObject({
      date: "2026-12-29",
      status: "degraded",
      okChecks: 1,
      failedChecks: 1,
      uptimePercent: 50,
      avgLatencyMs: 290,
    });
    expect(buckets[6]).toMatchObject({
      date: "2026-12-30",
      status: "operational",
      okChecks: 1,
      failedChecks: 0,
      uptimePercent: 100,
      avgLatencyMs: 120,
    });
  });

  it("computes the next daily 06:00 UTC schedule accurately", () => {
    expect(computeNextDailyUtc(new Date("2026-12-30T05:00:00.000Z"))).toBe(
      "2026-12-30T06:00:00.000Z"
    );
    expect(computeNextDailyUtc(new Date("2026-12-30T07:00:00.000Z"))).toBe(
      "2026-12-31T06:00:00.000Z"
    );
  });
});
