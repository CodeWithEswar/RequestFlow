"use client";

import { ListSort, ListToolbar, type ListControls } from "@/components/shared/list-toolbar";
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { StatusDot } from "@/features/requests/components/request-status-select";
import type { RequestStatus } from "@/constants/request-status";
import type { ReviewerDashboardSummary } from "@/server/services/dashboard.service";
import {
  REVIEW_SORT_OPTIONS,
  type ReviewSortOption,
  type ReviewQueueStatusFilter,
  type ReviewHistoryScope,
  type ReviewDecision,
} from "@/features/review/schemas/review-query.schema";

export const REVIEW_SORT_LABELS: Record<ReviewSortOption, string> = {
  oldestSubmitted: "Oldest submitted",
  newestSubmitted: "Newest submitted",
  recentlyUpdated: "Recently updated",
  recentlyDecided: "Recently decided",
  titleAsc: "Title (A–Z)",
};

interface FilterOption {
  value: string;
  label: string;
  short?: string;
  dot?: RequestStatus | "All";
  count?: number;
}

function ReviewFilter({ label, value, items, onSelect }: {
  label: string;
  value: string;
  items: FilterOption[];
  onSelect: (value: string) => void;
}) {
  const selected = items.find(item => item.value === value);
  return (
    <Select items={items} value={value} onValueChange={next => { if (next) onSelect(next); }}>
      <SelectTrigger
        aria-label={label}
        className="w-full min-w-0 rounded-lg px-2 text-[13px] font-medium data-[size=default]:h-10 @md:w-41 @2xl:data-[size=default]:h-9"
      >
        <SelectValue>
          {selected?.dot && <StatusDot status={selected.dot} />}
          <span className="truncate @md:hidden">{selected?.short ?? selected?.label}</span>
          <span className="hidden truncate @md:block">{selected?.label}</span>
          {selected?.count !== undefined && (
            <span className="hidden text-xs text-muted-foreground tabular-nums @md:inline">{selected.count}</span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="start" className="min-w-48 rounded-xl">
        <SelectGroup>
          {items.map(item => (
            <SelectItem key={item.value} value={item.value} className="min-h-10 rounded-lg data-highlighted:bg-accent">
              {item.dot && <StatusDot status={item.dot} />}
              {item.label}
              {item.count !== undefined && (
                <span className="ml-auto text-xs text-muted-foreground tabular-nums">{item.count}</span>
              )}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

type ReviewToolbarProps = ListControls & {
  update: (changes: Record<string, string | null>) => void;
} & (
  | { history: true; scope: ReviewHistoryScope; decision?: ReviewDecision }
  | { history?: false; status: ReviewQueueStatusFilter; sort: ReviewSortOption; summary?: ReviewerDashboardSummary }
);

export function ReviewToolbar(props: ReviewToolbarProps) {
  const { update } = props;
  const label = props.history ? "decision history" : "review queue";
  return (
    <ListToolbar
      {...props}
      pairedFilters={props.history}
      searchLabel={`Search ${label}`}
      placeholder="Title, ID or creator"
      refreshLabel={`Refresh ${label}`}
    >
      {props.history ? (
        <>
          <ReviewFilter
            label="Filter by outcome"
            value={props.decision ?? "all"}
            items={[
              { value: "all", label: "All outcomes", dot: "All" },
              { value: "Approved", label: "Approved", dot: "Approved" },
              { value: "Rejected", label: "Rejected", dot: "Rejected" },
            ]}
            onSelect={value => update({ decision: value === "all" ? null : value })}
          />
          <ReviewFilter
            label="Decision scope"
            value={props.scope}
            items={[
              { value: "all", label: "All reviewers" },
              { value: "mine", label: "My decisions" },
            ]}
            onSelect={value => update({ scope: value === "all" ? null : value })}
          />
        </>
      ) : (
        <>
          <ReviewFilter
            label="Filter review queue by status"
            value={props.status}
            items={[
              { value: "all", label: "All statuses", dot: "All", count: props.summary?.visibleTotal },
              { value: "Submitted", label: "Pending review", short: "Pending", dot: "Submitted", count: props.summary?.pendingReview },
              { value: "Approved", label: "Approved", dot: "Approved", count: props.summary?.byStatus.Approved },
              { value: "Rejected", label: "Rejected", dot: "Rejected", count: props.summary?.byStatus.Rejected },
              { value: "Cancelled", label: "Cancelled", dot: "Cancelled", count: props.summary?.byStatus.Cancelled },
            ]}
            onSelect={status => update({ status })}
          />
          <ListSort
            label={REVIEW_SORT_LABELS[props.sort]}
            options={Object.values(REVIEW_SORT_LABELS)}
            onChange={label => {
              const sort = REVIEW_SORT_OPTIONS.find(key => REVIEW_SORT_LABELS[key] === label);
              if (sort) update({ sort });
            }}
          />
        </>
      )}
    </ListToolbar>
  );
}
