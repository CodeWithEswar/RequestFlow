"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { EmptyStateArt } from "@/components/shared/empty-state-art";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { STATUS_COLORS, type RequestStatus } from "@/constants/request-status";
import { USER_ROLES, type UserRole } from "@/constants/roles";
import type { DashboardStatusDatum } from "@/types/dashboard";
import { cn } from "@/lib/utils";

interface DistributionTooltipProps {
  active?: boolean;
  total: number;
  payload?: { name?: string; value?: number; payload?: DashboardStatusDatum }[];
}

function DistributionTooltip({
  active,
  total,
  payload,
}: DistributionTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const item = payload[0];
  const status = item.payload?.status;
  const count = Number(item.value ?? 0);
  const pct = total > 0 ? Math.round((count / total) * 1000) / 10 : 0;
  const color = status ? STATUS_COLORS[status] : "#71717a";

  return (
    <div className="min-w-[140px] rounded-xl border border-border bg-popover/95 px-3 py-2 text-xs text-popover-foreground shadow-xl backdrop-blur-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 font-medium text-foreground">
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full"
            style={{ backgroundColor: color }}
          />
          {String(item.name ?? "")}
        </span>
        <span className="font-mono font-semibold tabular-nums text-foreground">
          {count}
        </span>
      </div>
      <p className="mt-1 pl-4 font-mono text-[11px] tabular-nums text-muted-foreground">
        {pct}% of total
      </p>
    </div>
  );
}

interface RequestDistributionChartProps {
  role: UserRole;
  rangeLabel: string;
  total: number;
  items: DashboardStatusDatum[];
}

export function RequestDistributionChart({
  role,
  rangeLabel,
  total,
  items,
}: RequestDistributionChartProps) {
  const shouldReduceMotion = useReducedMotion();
  const [hiddenStatuses, setHiddenStatuses] = useState<Set<RequestStatus>>(
    () => new Set()
  );

  const visibleData = useMemo(
    () =>
      items.filter(
        (item) => item.count > 0 && !hiddenStatuses.has(item.status)
      ),
    [items, hiddenStatuses]
  );

  const visibleTotal = useMemo(
    () => visibleData.reduce((sum, item) => sum + item.count, 0),
    [visibleData]
  );

  function toggleStatus(status: RequestStatus) {
    setHiddenStatuses((prev) => {
      const next = new Set(prev);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  }

  const baseHref = role === USER_ROLES.REVIEWER ? "/review" : "/requests";

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Status distribution</CardTitle>
        <CardDescription>
          Current status of requests created in {rangeLabel.toLowerCase()}.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-2">
        {total === 0 ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center rounded-lg border border-dashed bg-muted/20 px-4 py-6 text-center sm:min-h-[220px]">
            <EmptyStateArt artwork="requests" />
            <p className="mt-2 text-sm font-medium text-foreground">
              No requests in this period
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Choose a wider date range to inspect earlier distribution data.
            </p>
          </div>
        ) : (
          <div className="rf-chart-container relative h-[200px] w-full min-w-0 sm:h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart style={{ outline: "none" }}>
                <Pie
                  data={visibleData}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={84}
                  paddingAngle={visibleData.length > 1 ? 2 : 0}
                  stroke="none"
                  strokeWidth={0}
                  style={{ outline: "none" }}
                  isAnimationActive={!shouldReduceMotion}
                  animationDuration={250}
                >
                  {visibleData.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_COLORS[entry.status]}
                      stroke="none"
                      style={{ outline: "none" }}
                    />
                  ))}
                </Pie>
                <Tooltip
                  cursor={false}
                  content={<DistributionTooltip total={total} />}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Center total readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                {visibleTotal}
              </span>
              <span className="text-[11px] text-muted-foreground">
                {visibleTotal === 1 ? "request" : "requests"}
              </span>
            </div>
          </div>
        )}

        {/* Interactive accessible legend */}
        <ul
          aria-label="Status distribution legend"
          className="space-y-1.5 border-t pt-3 text-xs"
        >
          {items.map((item) => {
            const isHidden = hiddenStatuses.has(item.status);
            return (
              <li
                key={item.status}
                className="flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  aria-pressed={!isHidden}
                  onClick={() => toggleStatus(item.status)}
                  className={cn(
                    "flex min-w-0 items-center gap-2 rounded px-1 py-0.5 text-left transition-opacity outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                    isHidden && "opacity-45 line-through"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: STATUS_COLORS[item.status] }}
                  />
                  <span className="truncate font-medium text-foreground">
                    {item.status}
                  </span>
                </button>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="font-mono tabular-nums text-muted-foreground">
                    {item.percentage}%
                  </span>
                  <Link
                    href={`${baseHref}?status=${encodeURIComponent(item.status)}`}
                    className="min-w-[1.75rem] rounded px-1 text-right font-mono font-semibold tabular-nums text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={`View ${item.count} ${item.status} requests`}
                  >
                    {item.count}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
