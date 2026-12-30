"use client";

import { useSyncExternalStore } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Calendar03Icon,
  Loading03Icon,
  RefreshIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { DASHBOARD_RANGE_LABELS } from "@/features/dashboard/schemas/dashboard-query.schema";
import { DASHBOARD_RANGES, type DashboardRange } from "@/types/dashboard";

interface DashboardToolbarProps {
  range: DashboardRange;
  onRangeChange: (next: DashboardRange) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  lastUpdatedAt?: string;
}

const emptySubscribe = () => () => {};

const RANGE_ITEMS = DASHBOARD_RANGES.map((value) => ({
  value,
  label: DASHBOARD_RANGE_LABELS[value],
}));

export function DashboardToolbar({
  range,
  onRangeChange,
  onRefresh,
  isRefreshing,
  lastUpdatedAt,
}: DashboardToolbarProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const formattedTime =
    mounted && lastUpdatedAt
      ? new Intl.DateTimeFormat("en-US", {
          hour: "numeric",
          minute: "2-digit",
        }).format(new Date(lastUpdatedAt))
      : null;

  return (
    <Card className="bg-card/60 py-0">
      <CardContent className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:flex-none">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <HugeiconsIcon icon={Calendar03Icon} size={14} aria-hidden="true" />
            <span className="hidden min-[380px]:inline">Analytics range</span>
            <span className="min-[380px]:hidden">Range</span>
          </span>

          <Select
            items={RANGE_ITEMS}
            value={range}
            onValueChange={(value) => {
              if (
                typeof value === "string" &&
                (DASHBOARD_RANGES as readonly string[]).includes(value)
              ) {
                onRangeChange(value as DashboardRange);
              }
            }}
          >
            <SelectTrigger
              aria-label="Analytics date range"
              className="h-9 min-w-[140px] flex-1 rounded-xl bg-background text-xs font-medium sm:h-8 sm:w-44 sm:flex-none"
            >
              <SelectValue placeholder="Select range">
                {DASHBOARD_RANGE_LABELS[range]}
              </SelectValue>
            </SelectTrigger>
            <SelectContent
              align="start"
              side="bottom"
              sideOffset={6}
              alignItemWithTrigger={false}
            >
              <SelectGroup>
                {DASHBOARD_RANGES.map((option) => (
                  <SelectItem key={option} value={option} className="text-xs">
                    {DASHBOARD_RANGE_LABELS[option]}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <Separator className="sm:hidden" />

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          {formattedTime ? (
            <span className="text-[11px] text-muted-foreground">
              Updated {formattedTime}
            </span>
          ) : (
            <span className="text-[11px] text-muted-foreground sm:hidden">
              Syncing…
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRefreshing}
            onClick={onRefresh}
            aria-label={
              isRefreshing ? "Refreshing dashboard data" : "Refresh dashboard data"
            }
            className="min-h-9 gap-1.5 sm:min-h-8"
          >
            {isRefreshing ? (
              <HugeiconsIcon
                icon={Loading03Icon}
                size={14}
                className="animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <HugeiconsIcon
                icon={RefreshIcon}
                size={14}
                aria-hidden="true"
              />
            )}
            <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
