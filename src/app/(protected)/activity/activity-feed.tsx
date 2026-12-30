"use client";

import { useEffect, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Calendar03Icon,
  Cancel01Icon,
  RefreshIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { PageContainer } from "@/components/layout";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { RequestStatus } from "@/constants/request-status";
import type { UserRole } from "@/constants/roles";
import { dashboardQueryKeys } from "@/features/dashboard/query-keys";
import { RequestStatusSelect } from "@/features/requests/components/request-status-select";
import { apiFetch } from "@/lib/api/api-client";
import { cn } from "@/lib/utils";
import type { DashboardActivityItem } from "@/server/services/dashboard.service";
import type { WorkspaceType } from "@/types/workspace";
import { ActivityTimeline } from "./activity-timeline";

const ranges = [
  { value: 0, label: "All dates" },
  { value: 1, label: "Today" },
  { value: 7, label: "Last 7 days" },
  { value: 30, label: "Last 30 days" },
  { value: 90, label: "Last 90 days" },
];

function rangeStart(days: number) {
  if (!days) return undefined;
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - days + 1);
  return start.toISOString();
}

interface ActivityFeedProps {
  workspace: WorkspaceType;
  userId: string;
  role: UserRole;
}

type ActivityPage = { items: DashboardActivityItem[]; hasMore: boolean };
type Cursor = { before: string; beforeId: string };

export function ActivityFeed({ workspace, userId, role }: ActivityFeedProps) {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<RequestStatus | null>(null);
  const [days, setDays] = useState(0);
  const since = rangeStart(days);
  const filtered = Boolean(input.trim() || status || days);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(input.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [input]);

  function reset() {
    setInput("");
    setSearch("");
    setStatus(null);
    setDays(0);
  }

  const feed = useInfiniteQuery({
    queryKey: [
      ...dashboardQueryKeys.scope(workspace, userId),
      "timeline",
      { search, status, since },
    ],
    initialPageParam: null as Cursor | null,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ limit: "20", ...pageParam });
      if (status) params.set("status", status);
      if (since) params.set("since", since);
      if (search) params.set("search", search);
      return apiFetch<ActivityPage>(`/api/dashboard/activity?${params}`, { signal });
    },
    getNextPageParam: ({ items, hasMore }) => {
      const last = items.at(-1);
      return hasMore && last
        ? { before: last.occurredAt, beforeId: last.id }
        : undefined;
    },
  });
  const events = feed.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <PageContainer className="@container space-y-4 py-4 sm:space-y-5 sm:py-6 lg:py-8">
      <PageHeader
        compactMobile
        title="Activity"
        icon={<AppIcon name="activity" size={18} />}
        description="Follow your requests from draft to decision."
        actions={
          <div className="flex items-center gap-2">
            {filtered && (
              <Button variant="ghost" className="rounded-lg text-xs" onClick={reset}>
                Reset filters
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              className="rounded-lg"
              aria-label="Refresh activity"
              disabled={feed.isFetching}
              onClick={() => void feed.refetch()}
            >
              <HugeiconsIcon
                icon={RefreshIcon}
                aria-hidden="true"
                className={cn(feed.isFetching && "motion-safe:animate-spin")}
              />
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-2 @md:grid-cols-[auto_auto_1fr] @2xl:grid-cols-[1fr_auto_auto]">
        <div className="relative col-span-full min-w-0 @2xl:col-span-1 @2xl:max-w-sm">
          <HugeiconsIcon
            icon={Search01Icon}
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label="Search activity by request, ID or person"
            placeholder="Search requests or people"
            maxLength={100}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            className="h-10 rounded-lg bg-card pr-2 pl-9 not-placeholder-shown:pr-10 @2xl:h-9 [&::-webkit-search-cancel-button]:hidden"
          />
          {input && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Clear search"
              className="absolute top-1/2 right-1 -translate-y-1/2 rounded-md text-muted-foreground"
              onClick={() => { setInput(""); setSearch(""); }}
            >
              <HugeiconsIcon icon={Cancel01Icon} aria-hidden="true" />
            </Button>
          )}
        </div>
        <RequestStatusSelect
          label="Filter activity by status"
          activeStatus={status}
          onStatusChange={setStatus}
        />
        <Select items={ranges} value={days} onValueChange={(value) => setDays(value ?? 0)}>
          <SelectTrigger
            aria-label="Filter activity by date"
            className="w-full min-w-0 rounded-lg px-2 text-[13px] font-medium data-[size=default]:h-10 @md:w-40 @2xl:data-[size=default]:h-9"
          >
            <HugeiconsIcon icon={Calendar03Icon} aria-hidden="true" className="text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end" className="min-w-40 rounded-xl">
            <SelectGroup>
              {ranges.map((range) => (
                <SelectItem key={range.value} value={range.value} className="min-h-10 rounded-lg data-highlighted:bg-accent">
                  {range.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div aria-busy={feed.isFetching} className="space-y-4">
        <span className="sr-only" role="status">
          {feed.isFetching ? "Loading activity" : `${events.length} events shown`}
        </span>
        {feed.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-20 rounded-xl" />
            <Skeleton className="h-20 rounded-xl" />
          </div>
        ) : feed.isError && !feed.data ? (
          <ErrorState title="Activity unavailable" onRetry={() => void feed.refetch()} />
        ) : events.length ? (
          <ActivityTimeline events={events} role={role} />
        ) : filtered ? (
          <EmptyState
            artwork="search"
            title="No matching activity"
            description="Try a different name, status or date range."
            action={<Button variant="outline" onClick={reset}>Clear all filters</Button>}
          />
        ) : (
          <EmptyState
            artwork="activity"
            title="No workflow activity yet"
            description="New requests and status changes will appear here."
          />
        )}
        {feed.isError && feed.data && (
          <p role="alert" className="text-center text-sm text-destructive">
            Couldn’t load activity. Please try again.
          </p>
        )}
        {feed.hasNextPage && (
          <Button
            variant="outline"
            className="mx-auto flex rounded-lg"
            disabled={feed.isFetching}
            onClick={() => void feed.fetchNextPage()}
          >
            {feed.isFetchingNextPage ? "Loading…" : "Load earlier events"}
          </Button>
        )}
      </div>
    </PageContainer>
  );
}
