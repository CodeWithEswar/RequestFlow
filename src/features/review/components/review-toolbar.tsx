"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  Loading03Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ReviewSortOption } from "@/features/review/schemas/review-query.schema";
import { cn } from "@/lib/utils";

export const REVIEW_SORT_LABELS: Record<ReviewSortOption, string> = {
  oldestSubmitted: "Oldest submitted",
  newestSubmitted: "Newest submitted",
  recentlyUpdated: "Recently updated",
  recentlyDecided: "Recently decided",
  titleAsc: "Title (A–Z)",
};

const SORT_ENTRIES = Object.entries(REVIEW_SORT_LABELS) as [
  ReviewSortOption,
  string,
][];

interface ReviewToolbarProps {
  searchInput: string;
  onSearchChange: (value: string) => void;
  sort: ReviewSortOption;
  onSortChange: (sort: ReviewSortOption) => void;
  isFetching: boolean;
  onRefresh: () => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export function ReviewToolbar({
  searchInput,
  onSearchChange,
  sort,
  onSortChange,
  isFetching,
  onRefresh,
  hasActiveFilters,
  onClearFilters,
}: ReviewToolbarProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card/60 p-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-1 flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <HugeiconsIcon
            icon={Search01Icon}
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search title, ID, or creator..."
            aria-label="Search review queue"
            className="min-h-10 bg-background pl-9 pr-9 text-sm sm:min-h-9"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="min-h-9 text-xs text-muted-foreground hover:text-foreground"
          >
            Reset filters
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                className="min-h-10 gap-1.5 sm:min-h-9"
                aria-label={`Sort review queue: ${REVIEW_SORT_LABELS[sort]}`}
              />
            }
          >
            <span className="text-muted-foreground">Sort:</span>
            <span>{REVIEW_SORT_LABELS[sort]}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Sort order</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {SORT_ENTRIES.map(([value, label]) => (
                <DropdownMenuItem
                  key={value}
                  onClick={() => onSortChange(value)}
                >
                  <span className={cn(sort === value && "font-semibold")}>
                    {label}
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={isFetching}
          onClick={onRefresh}
          aria-label="Refresh review queue"
          className="size-10 sm:size-9"
        >
          <HugeiconsIcon
            icon={Loading03Icon}
            size={16}
            className={cn(
              isFetching && "animate-spin motion-reduce:animate-none"
            )}
            aria-hidden="true"
          />
        </Button>
      </div>
    </div>
  );
}
