import { z } from "zod";
import { DASHBOARD_RANGES, type DashboardRange } from "@/types/dashboard";

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const dashboardAnalyticsQuerySchema = z
  .object({
    range: z.enum(DASHBOARD_RANGES).default("30d"),
    from: z.string().regex(ISO_DATE_PATTERN, "Use YYYY-MM-DD format.").optional(),
    to: z.string().regex(ISO_DATE_PATTERN, "Use YYYY-MM-DD format.").optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const hasFrom = Boolean(data.from);
    const hasTo = Boolean(data.to);
    if (hasFrom !== hasTo) {
      ctx.addIssue({
        code: "custom",
        path: [hasFrom ? "to" : "from"],
        message: "Both from and to dates are required for a custom range.",
      });
      return;
    }

    if (data.from && data.to) {
      const start = new Date(`${data.from}T00:00:00.000Z`);
      const end = new Date(`${data.to}T00:00:00.000Z`);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        ctx.addIssue({
          code: "custom",
          path: ["from"],
          message: "Invalid date value.",
        });
        return;
      }
      if (start.getTime() > end.getTime()) {
        ctx.addIssue({
          code: "custom",
          path: ["to"],
          message: "End date must be on or after start date.",
        });
        return;
      }
      const spanDays = Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1;
      if (spanDays > 366) {
        ctx.addIssue({
          code: "custom",
          path: ["to"],
          message: "Custom date range cannot exceed 366 days.",
        });
      }
    }
  });

export type DashboardAnalyticsQuery = z.infer<
  typeof dashboardAnalyticsQuerySchema
>;

export const DASHBOARD_RANGE_LABELS: Record<DashboardRange, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  all: "All time",
};
