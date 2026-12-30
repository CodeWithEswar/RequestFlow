"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  GridViewIcon,
  ListViewIcon,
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
import type { RequestSortField, SortOrder } from "@/schemas/request-query.schema";
import type { RequestsViewMode } from "@/hooks/use-requests-view";
import { cn } from "@/lib/utils";

export interface SortOption {
  label: string;
  sortBy: RequestSortField;
  sortOrder: SortOrder;
}

export const REQUEST_SORT_OPTIONS: readonly SortOption[] = [
  { label: "Recently created", sortBy: "createdAt", sortOrder: "desc" },
  { label: "Oldest created", sortBy: "createdAt", sortOrder: "asc" },
  { label: "Recently updated", sortBy: "updatedAt", sortOrder: "desc" },
  { label: "Title (A–Z)", sortBy: "title", sortOrder: "asc" },
  { label: "Title (Z–A)", sortBy: "title", sortOrder: "desc" },
];

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

interface RequestToolbarProps {
  searchInput: string;
  onSearchChange: (value: string) => void;
  sortBy: RequestSortField;
  sortOrder: SortOrder;
  onSortChange: (sortBy: RequestSortField, sortOrder: SortOrder) => void;
  pageSize: number;
  onPageSizeChange: (pageSize: number) => void;
  viewMode: RequestsViewMode;
  onViewModeChange: (mode: RequestsViewMode) => void;
  isFetching: boolean;
  onRefresh: () => void;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

export function RequestToolbar({
  searchInput,
  onSearchChange,
  sortBy,
  sortOrder,
  onSortChange,
  pageSize,
  onPageSizeChange,
  viewMode,
  onViewModeChange,
  isFetching,
  onRefresh,
  hasActiveFilters,
  onClearFilters,
}: RequestToolbarProps) {
  const currentSortLabel =
    REQUEST_SORT_OPTIONS.find(
      (opt) => opt.sortBy === sortBy && opt.sortOrder === sortOrder
    )?.label ?? "Recently created";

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
            placeholder="Search title or description..."
            aria-label="Search requests"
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
        {/* Sort menu */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                className="min-h-10 gap-1.5 sm:min-h-9"
                aria-label={`Sort requests: ${currentSortLabel}`}
              />
            }
          >
            <span className="text-muted-foreground">Sort:</span>
            <span>{currentSortLabel}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Sort order</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {REQUEST_SORT_OPTIONS.map((option) => (
                <DropdownMenuItem
                  key={`${option.sortBy}-${option.sortOrder}`}
                  onClick={() => onSortChange(option.sortBy, option.sortOrder)}
                >
                  <span
                    className={cn(
                      option.sortBy === sortBy &&
                        option.sortOrder === sortOrder &&
                        "font-semibold"
                    )}
                  >
                    {option.label}
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Page size menu */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                size="sm"
                className="min-h-10 sm:min-h-9"
                aria-label={`Items per page: ${pageSize}`}
              />
            }
          >
            {pageSize} / page
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-36">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Rows per page</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {PAGE_SIZE_OPTIONS.map((size) => (
                <DropdownMenuItem
                  key={size}
                  onClick={() => onPageSizeChange(size)}
                >
                  <span className={cn(pageSize === size && "font-semibold")}>
                    {size} per page
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* View mode toggle */}
        <div
          role="group"
          aria-label="View mode"
          className="inline-flex items-center rounded-lg border bg-background p-0.5"
        >
          <button
            type="button"
            aria-pressed={viewMode === "table"}
            aria-label="Table view"
            onClick={() => onViewModeChange("table")}
            className={cn(
              "inline-flex size-9 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-8",
              viewMode === "table"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <HugeiconsIcon icon={ListViewIcon} size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-pressed={viewMode === "grid"}
            aria-label="Grid view"
            onClick={() => onViewModeChange("grid")}
            className={cn(
              "inline-flex size-9 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:size-8",
              viewMode === "grid"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <HugeiconsIcon icon={GridViewIcon} size={16} aria-hidden="true" />
          </button>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={isFetching}
          onClick={onRefresh}
          aria-label="Refresh requests"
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
