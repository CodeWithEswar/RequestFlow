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
import { EmptyStateArt } from "@/components/shared/empty-state-art";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DashboardActivityPoint } from "@/types/dashboard";

type SeriesKey = "created" | "submitted" | "approved" | "rejected" | "cancelled";
type ActivityFilter = "core" | "all" | SeriesKey;

const SERIES_META: {
  key: SeriesKey;
  label: string;
  color: string;
}[] = [
  { key: "created", label: "Created", color: "#a1a1aa" },
  { key: "submitted", label: "Submitted", color: "#3b82f6" },
  { key: "approved", label: "Approved", color: "#22c55e" },
  { key: "rejected", label: "Rejected", color: "#ef4444" },
  { key: "cancelled", label: "Cancelled", color: "#71717a" },
];

const FILTER_OPTIONS: {
  value: ActivityFilter;
  label: string;
  color?: string;
}[] = [
  { value: "core", label: "Core flow" },
  { value: "all", label: "All events" },
  { value: "created", label: "Created", color: "#a1a1aa" },
  { value: "submitted", label: "Submitted", color: "#3b82f6" },
  { value: "approved", label: "Approved", color: "#22c55e" },
  { value: "rejected", label: "Rejected", color: "#ef4444" },
  { value: "cancelled", label: "Cancelled", color: "#71717a" },
];

function FilterDot({ value }: { value: ActivityFilter }) {
  if (value === "core") {
    return (
      <span aria-hidden="true" className="inline-flex shrink-0 -space-x-1">
        <span className="size-2 rounded-full bg-[#a1a1aa] ring-1 ring-popover" />
        <span className="size-2 rounded-full bg-[#3b82f6] ring-1 ring-popover" />
        <span className="size-2 rounded-full bg-[#22c55e] ring-1 ring-popover" />
      </span>
    );
  }
  if (value === "all") {
    return (
      <span
        aria-hidden="true"
        className="size-2.5 shrink-0 rounded-full"
        style={{
          background:
            "conic-gradient(#a1a1aa 0 72deg, #3b82f6 72deg 144deg, #22c55e 144deg 216deg, #ef4444 216deg 288deg, #71717a 288deg 360deg)",
        }}
      />
    );
  }
  const color = SERIES_META.find((s) => s.key === value)?.color ?? "#a1a1aa";
  return (
    <span
      aria-hidden="true"
      className="size-2 shrink-0 rounded-full"
      style={{ backgroundColor: color }}
    />
  );
}

const FILTER_LABELS: Record<ActivityFilter, string> = {
  core: "Core flow",
  all: "All events",
  created: "Created",
  submitted: "Submitted",
  approved: "Approved",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

const CORE_SERIES: SeriesKey[] = ["created", "submitted", "approved"];

interface TooltipPayloadItem {
  dataKey?: string;
  name?: string;
  value?: number;
  color?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: TooltipPayloadItem[];
}

function ActivityTooltip({ active, label, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="min-w-[160px] rounded-xl border border-border bg-popover/95 px-3 py-2.5 text-xs text-popover-foreground shadow-xl backdrop-blur-sm">
      <p className="mb-2 border-b border-border/70 pb-1.5 font-medium text-foreground">
        {label}
      </p>
      <ul className="space-y-1.5">
        {payload.map((entry) => (
          <li
            key={String(entry.dataKey)}
            className="flex items-center justify-between gap-4"
          >
            <span className="flex items-center gap-2 text-muted-foreground">
              <span
                aria-hidden="true"
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {Number(entry.value ?? 0)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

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
  const [filter, setFilter] = useState<ActivityFilter>("core");

  const visibleSeries = useMemo(() => {
    if (filter === "all") return SERIES_META;
    if (filter === "core") {
      return SERIES_META.filter((s) => CORE_SERIES.includes(s.key));
    }
    return SERIES_META.filter((s) => s.key === filter);
  }, [filter]);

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

  const activeTotal = useMemo(
    () => visibleSeries.reduce((sum, series) => sum + totals[series.key], 0),
    [visibleSeries, totals]
  );

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-col gap-3 pb-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0 space-y-1">
          <CardTitle className="text-base">Request activity</CardTitle>
          <CardDescription>
            Workflow events by actual occurrence timestamp (
            {rangeLabel.toLowerCase()}).
          </CardDescription>
        </div>

        <Select
          items={FILTER_OPTIONS}
          value={filter}
          onValueChange={(value) => {
            if (typeof value === "string" && value in FILTER_LABELS) {
              setFilter(value as ActivityFilter);
            }
          }}
        >
          <SelectTrigger
            aria-label="Filter activity chart series"
            className="h-9 w-full shrink-0 rounded-xl bg-background text-xs font-medium sm:h-8 sm:w-44"
          >
            <SelectValue placeholder="Filter events">
              <span className="inline-flex items-center gap-2">
                <FilterDot value={filter} />
                <span>{FILTER_LABELS[filter]}</span>
              </span>
            </SelectValue>
          </SelectTrigger>
          <SelectContent
            align="end"
            side="bottom"
            sideOffset={6}
            alignItemWithTrigger={false}
          >
            <SelectGroup>
              {FILTER_OPTIONS.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className="text-xs"
                >
                  <span className="inline-flex items-center gap-2">
                    <FilterDot value={option.value} />
                    <span>{option.label}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-center gap-3 pt-3">
        {!hasEvents || data.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 px-4 py-6 text-center sm:min-h-[260px]">
            <EmptyStateArt artwork="activity" />
            <p className="mt-2 text-sm font-medium text-foreground">
              No workflow events recorded
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Events appear here once requests are created, submitted, approved,
              rejected, or cancelled during the selected range.
            </p>
          </div>
        ) : (
          <div className="flex flex-1 flex-col justify-center gap-2">
            <div className="rf-chart-container h-[240px] w-full min-w-0 overflow-hidden sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={data}
                margin={{ top: 10, right: 10, left: -24, bottom: 0 }}
                style={{ outline: "none" }}
              >
                <defs>
                  {SERIES_META.map((series) => (
                    <linearGradient
                      key={series.key}
                      id={`rf-grad-${series.key}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={series.color}
                        stopOpacity={0.28}
                      />
                      <stop
                        offset="100%"
                        stopColor={series.color}
                        stopOpacity={0}
                      />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                  strokeOpacity={0.7}
                />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={10}
                  minTickGap={22}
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
                  cursor={{
                    stroke: "var(--border)",
                    strokeWidth: 1,
                    strokeDasharray: "3 3",
                  }}
                  content={<ActivityTooltip />}
                />
                {visibleSeries.map((series) => (
                  <Area
                    key={series.key}
                    type="monotone"
                    dataKey={series.key}
                    name={series.label}
                    stroke={series.color}
                    strokeWidth={2}
                    fill={`url(#rf-grad-${series.key})`}
                    activeDot={{
                      r: 4,
                      fill: series.color,
                      stroke: "var(--card)",
                      strokeWidth: 2,
                    }}
                    isAnimationActive={!shouldReduceMotion}
                    animationDuration={250}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
            </div>
            <p className="text-center text-xs text-muted-foreground">
              {FILTER_LABELS[filter]} ·{" "}
              <span className="font-mono font-medium tabular-nums text-foreground">
                {activeTotal}
              </span>{" "}
              {activeTotal === 1 ? "event" : "events"}
            </p>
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
