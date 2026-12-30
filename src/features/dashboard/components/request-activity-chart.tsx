"use client";

import { useMemo, useState } from "react";
import { useReducedMotion } from "motion/react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DashboardActivityPoint } from "@/types/dashboard";
import { cn } from "@/lib/utils";

type SeriesKey = "created" | "submitted" | "approved" | "rejected" | "cancelled";

const SERIES_META: {
  key: SeriesKey;
  label: string;
  color: string;
  defaultVisible: boolean;
}[] = [
  { key: "created", label: "Created", color: "#71717a", defaultVisible: true },
  { key: "submitted", label: "Submitted", color: "#3b82f6", defaultVisible: true },
  { key: "approved", label: "Approved", color: "#16a34a", defaultVisible: true },
  { key: "rejected", label: "Rejected", color: "#dc2626", defaultVisible: false },
  { key: "cancelled", label: "Cancelled", color: "#a1a1aa", defaultVisible: false },
];

interface RequestActivityChartProps {
  rangeLabel: string;
  data: DashboardActivityPoint[];
  hasEvents: boolean;
}

export function RequestActivityChart({
  rangeLabel,
  data,
  hasEvents,
}: RequestActivityChartProps) {
  const shouldReduceMotion = useReducedMotion();
  const [visibleSeries, setVisibleSeries] = useState<Set<SeriesKey>>(
    () =>
      new Set(SERIES_META.filter((s) => s.defaultVisible).map((s) => s.key))
  );

  const totals = useMemo(() => {
    const sums: Record<SeriesKey, number> = {
      created: 0,
      submitted: 0,
      approved: 0,
      rejected: 0,
      cancelled: 0,
    };
    for (const point of data) {
      sums.created += point.created;
      sums.submitted += point.submitted;
      sums.approved += point.approved;
      sums.rejected += point.rejected;
      sums.cancelled += point.cancelled;
    }
    return sums;
  }, [data]);

  function toggleSeries(key: SeriesKey) {
    setVisibleSeries((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        if (next.size > 1) next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="space-y-3 pb-2">
        <div className="space-y-1">
          <CardTitle className="text-base">Request activity</CardTitle>
          <CardDescription>
            Workflow events by actual occurrence timestamp ({rangeLabel.toLowerCase()}).
          </CardDescription>
        </div>

        <div
          role="group"
          aria-label="Toggle activity chart series"
          className="flex flex-wrap items-center gap-1.5"
        >
          {SERIES_META.map((series) => {
            const active = visibleSeries.has(series.key);
            return (
              <button
                key={series.key}
                type="button"
                aria-pressed={active}
                onClick={() => toggleSeries(series.key)}
                className={cn(
                  "inline-flex min-h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "border-foreground/25 bg-accent text-foreground"
                    : "border-border bg-background text-muted-foreground opacity-65 hover:opacity-100"
                )}
              >
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full"
                  style={{ backgroundColor: series.color }}
                />
                <span>{series.label}</span>
                <span className="font-mono tabular-nums text-muted-foreground">
                  {totals[series.key]}
                </span>
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between pt-3">
        {!hasEvents || data.length === 0 ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 px-4 text-center">
            <p className="text-sm font-medium text-foreground">
              No workflow events recorded
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Events appear here once requests are created, submitted, approved,
              rejected, or cancelled during the selected range.
            </p>
          </div>
        ) : (
          <div className="h-[260px] w-full min-w-0 sm:h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={20}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--popover)",
                    borderColor: "var(--border)",
                    borderRadius: "0.75rem",
                    color: "var(--popover-foreground)",
                    fontSize: "12px",
                  }}
                />
                {SERIES_META.filter((s) => visibleSeries.has(s.key)).map(
                  (series) => (
                    <Area
                      key={series.key}
                      type="monotone"
                      dataKey={series.key}
                      name={series.label}
                      stroke={series.color}
                      strokeWidth={2}
                      fill={series.color}
                      fillOpacity={0.12}
                      isAnimationActive={!shouldReduceMotion}
                      animationDuration={250}
                    />
                  )
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Screen-reader textual summary of totals */}
        <p className="sr-only">
          Activity summary for {rangeLabel}: {totals.created} created,{" "}
          {totals.submitted} submitted, {totals.approved} approved,{" "}
          {totals.rejected} rejected, and {totals.cancelled} cancelled events.
        </p>
      </CardContent>
    </Card>
  );
}
