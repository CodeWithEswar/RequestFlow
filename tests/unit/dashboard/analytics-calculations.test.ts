import { describe, expect, it } from "vitest";
import { RequestStatus } from "@prisma/client";
import {
  buildActivitySeries,
  calculateApprovalRate,
  calculateAverageDecisionTimeMs,
  calculateComparison,
  calculatePendingAgeMs,
  calculatePercentage,
  calculateRejectionRate,
  formatDuration,
  formatRelativeTime,
  resolveDateRangeBounds,
} from "@/features/dashboard/utils/analytics-calculations";
import { dashboardAnalyticsQuerySchema } from "@/features/dashboard/schemas/dashboard-query.schema";

describe("dashboard analytics calculation engine", () => {
  it("calculates approval and rejection rates safely (excluding cancellations)", () => {
    expect(calculateApprovalRate(10, 3)).toBe(76.9);
    expect(calculateRejectionRate(10, 3)).toBe(23.1);
    expect(calculateApprovalRate(0, 0)).toBeNull();
    expect(calculateRejectionRate(0, 0)).toBeNull();
    expect(calculateApprovalRate(5, 0)).toBe(100);
    expect(calculateRejectionRate(5, 0)).toBe(0);
    expect(calculatePercentage(0, 0)).toBe(0);
    expect(calculatePercentage(2, 8)).toBe(25);
  });

  it("calculates average decision turnaround while skipping missing and invalid durations", () => {
    const result = calculateAverageDecisionTimeMs([
      {
        submittedAt: "2026-12-01T10:00:00.000Z",
        decidedAt: "2026-12-01T12:00:00.000Z", // 2h
      },
      {
        submittedAt: "2026-12-02T10:00:00.000Z",
        decidedAt: "2026-12-02T14:00:00.000Z", // 4h
      },
      {
        submittedAt: null,
        decidedAt: "2026-12-02T14:00:00.000Z", // skipped
      },
      {
        submittedAt: "2026-12-03T10:00:00.000Z",
        decidedAt: "2026-12-03T09:00:00.000Z", // negative -> skipped
      },
      {
        submittedAt: "not-a-date",
        decidedAt: "2026-12-03T12:00:00.000Z", // invalid -> skipped
      },
    ]);

    expect(result.sampleCount).toBe(2);
    expect(result.averageMs).toBe(3 * 3_600_000); // 3h
    expect(calculateAverageDecisionTimeMs([])).toEqual({
      averageMs: null,
      sampleCount: 0,
    });
  });

  it("calculates non-negative pending age and human-readable durations", () => {
    const now = new Date("2026-12-10T12:00:00.000Z");
    expect(calculatePendingAgeMs("2026-12-10T10:00:00.000Z", now)).toBe(
      2 * 3_600_000
    );
    expect(calculatePendingAgeMs("2026-12-10T15:00:00.000Z", now)).toBe(0);
    expect(calculatePendingAgeMs(null, now)).toBeNull();

    expect(formatDuration(null)).toBe("—");
    expect(formatDuration(30_000)).toBe("<1m");
    expect(formatDuration(15 * 60_000)).toBe("15m");
    expect(formatDuration(4.2 * 3_600_000)).toBe("4.2h");
    expect(formatDuration(2.5 * 86_400_000)).toBe("2.5d");
  });

  it("computes comparisons safely without Infinity", () => {
    expect(calculateComparison(10, 5)).toEqual({
      current: 10,
      previous: 5,
      delta: 5,
      percentChange: 100,
    });
    expect(calculateComparison(3, 0)).toEqual({
      current: 3,
      previous: 0,
      delta: 3,
      percentChange: null,
    });
    expect(calculateComparison(4, null)).toEqual({
      current: 4,
      previous: null,
      delta: null,
      percentChange: null,
    });
  });

  it("resolves inclusive start / exclusive end boundaries cleanly across year boundaries", () => {
    const now = new Date("2027-01-03T15:30:00.000Z");
    const bounds7 = resolveDateRangeBounds("7d", now);
    expect(bounds7.start?.toISOString()).toBe("2026-12-28T00:00:00.000Z");
    expect(bounds7.end?.toISOString()).toBe("2027-01-04T00:00:00.000Z");
    expect(bounds7.previousStart?.toISOString()).toBe("2026-12-21T00:00:00.000Z");
    expect(bounds7.previousEnd?.toISOString()).toBe("2026-12-28T00:00:00.000Z");
    expect(bounds7.bucketInterval).toBe("day");

    const allBounds = resolveDateRangeBounds("all", now);
    expect(allBounds.start).toBeNull();
    expect(allBounds.end).toBeNull();
    expect(allBounds.previousStart).toBeNull();
    expect(allBounds.bucketInterval).toBe("month");

    const custom = resolveDateRangeBounds("30d", now, "2026-12-01", "2026-12-05");
    expect(custom.key).toBe("custom");
    expect(custom.start?.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(custom.end?.toISOString()).toBe("2026-12-06T00:00:00.000Z");
  });

  it("buckets activity series by actual event occurrence timestamps", () => {
    const bounds = resolveDateRangeBounds(
      "7d",
      new Date("2026-12-07T12:00:00.000Z")
    );
    const series = buildActivitySeries(
      [
        {
          fromStatus: null,
          toStatus: RequestStatus.Draft,
          occurredAt: new Date("2026-12-02T09:00:00.000Z"),
        },
        {
          fromStatus: RequestStatus.Draft,
          toStatus: RequestStatus.Submitted,
          occurredAt: new Date("2026-12-03T10:00:00.000Z"),
        },
        {
          fromStatus: RequestStatus.Submitted,
          toStatus: RequestStatus.Approved,
          occurredAt: new Date("2026-12-05T14:00:00.000Z"),
        },
        {
          // Outside range (before Dec 1)
          fromStatus: null,
          toStatus: RequestStatus.Draft,
          occurredAt: new Date("2026-11-29T09:00:00.000Z"),
        },
      ],
      bounds
    );

    expect(series).toHaveLength(7);
    const dec2 = series.find((b) => b.date === "2026-12-02");
    const dec3 = series.find((b) => b.date === "2026-12-03");
    const dec5 = series.find((b) => b.date === "2026-12-05");
    expect(dec2?.created).toBe(1);
    expect(dec3?.submitted).toBe(1);
    expect(dec5?.approved).toBe(1);
    expect(series.reduce((s, b) => s + b.created, 0)).toBe(1);
  });

  it("formats relative times deterministically", () => {
    const now = new Date("2026-12-10T12:00:00.000Z");
    expect(formatRelativeTime("2026-12-10T11:59:45.000Z", now)).toBe("Just now");
    expect(formatRelativeTime("2026-12-10T11:45:00.000Z", now)).toBe("15m ago");
    expect(formatRelativeTime("2026-12-10T09:00:00.000Z", now)).toBe("3h ago");
    expect(formatRelativeTime("2026-12-09T12:00:00.000Z", now)).toBe("Yesterday");
  });

  it("validates dashboard query schema strictly", () => {
    expect(dashboardAnalyticsQuerySchema.safeParse({ range: "30d" }).success).toBe(true);
    expect(
      dashboardAnalyticsQuerySchema.safeParse({
        range: "30d",
        from: "2026-12-10",
        to: "2026-12-05",
      }).success
    ).toBe(false);
    expect(
      dashboardAnalyticsQuerySchema.safeParse({
        range: "30d",
        from: "2026-12-01",
      }).success
    ).toBe(false);
    expect(
      dashboardAnalyticsQuerySchema.safeParse({
        range: "30d",
        from: "2025-01-01",
        to: "2026-12-01",
      }).success
    ).toBe(false);
    expect(
      dashboardAnalyticsQuerySchema.safeParse({
        range: "invalid",
      }).success
    ).toBe(false);
    expect(
      dashboardAnalyticsQuerySchema.safeParse({
        range: "7d",
        extra: "nope",
      }).success
    ).toBe(false);
  });
});
