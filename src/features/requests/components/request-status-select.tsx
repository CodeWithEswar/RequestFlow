"use client";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { REQUEST_STATUSES, STATUS_COLORS, type RequestStatus } from "@/constants/request-status";
import type { CreatorDashboardSummary } from "@/server/services/dashboard.service";

const statuses = ["All", ...Object.values(REQUEST_STATUSES)] as const;
const allColors = Object.values(STATUS_COLORS)
  .map((color, i, colors) => `${color} ${i / colors.length}turn ${(i + 1) / colors.length}turn`)
  .join(", ");

export function StatusDot({ status }: { status: RequestStatus | "All" }) {
  return (
    <span
      aria-hidden="true"
      className="size-2 shrink-0 self-center rounded-full"
      style={{ background: status === "All" ? `conic-gradient(${allColors})` : STATUS_COLORS[status] }}
    />
  );
}

export interface RequestStatusSelectProps {
  activeStatus: RequestStatus | null;
  summary?: CreatorDashboardSummary;
  label?: string;
  onStatusChange: (status: RequestStatus | null) => void;
}

export function RequestStatusSelect({
  activeStatus,
  summary,
  label = "Filter requests by status",
  onStatusChange,
}: RequestStatusSelectProps) {
  const items = statuses.map((status) => ({
    value: status,
    label: status === "All" ? "All statuses" : status,
    count: status === "All" ? summary?.total : summary?.byStatus[status],
  }));
  const value = activeStatus ?? "All";
  const selected = items.find((item) => item.value === value);

  return (
    <Select<RequestStatus | "All">
      items={items}
      value={value}
      onValueChange={(status) => onStatusChange(status === "All" ? null : status)}
    >
      <SelectTrigger
        aria-label={label}
        className="w-full min-w-0 rounded-lg px-2 text-[13px] font-medium data-[size=default]:h-10 @md:w-40 @2xl:data-[size=default]:h-9"
      >
        <SelectValue>
          <StatusDot status={value} />
          {selected?.label}
          <span className="hidden text-xs text-muted-foreground tabular-nums @md:inline">
            {selected?.count}
          </span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="start" className="min-w-48 rounded-xl">
        <SelectGroup>
          {items.map((item) => (
            <SelectItem
              key={item.value}
              value={item.value}
              className="min-h-10 rounded-lg data-highlighted:bg-accent"
            >
              <StatusDot status={item.value} />
              {item.label}
              <span className="ml-auto self-center text-xs text-muted-foreground tabular-nums">
                {item.count}
              </span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
