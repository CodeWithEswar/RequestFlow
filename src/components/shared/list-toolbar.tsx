"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  FilterResetIcon,
  GridViewIcon,
  ListViewIcon,
  RefreshIcon,
  Sorting01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ReactNode } from "react";
import type { RequestsViewMode } from "@/hooks/use-requests-view";
import { cn } from "@/lib/utils";

export interface ListControls {
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  searchInput: string;
  onSearchChange: (value: string) => void;
  viewMode: RequestsViewMode;
  onViewModeChange: (mode: RequestsViewMode) => void;
  isFetching: boolean;
  onRefresh: () => void;
}

interface ListToolbarProps extends ListControls {
  children: ReactNode;
  searchLabel: string;
  placeholder?: string;
  refreshLabel: string;
  pairedFilters?: boolean;
}

export function ListToolbar({
  children,
  searchInput,
  onSearchChange,
  viewMode,
  onViewModeChange,
  isFetching,
  onRefresh,
  hasActiveFilters,
  onClearFilters,
  searchLabel,
  placeholder = searchLabel,
  refreshLabel,
  pairedFilters,
}: ListToolbarProps) {
  return (
    <div className={cn(
      "grid items-center gap-2 @md:grid-cols-[auto_auto_minmax(0,1fr)] @2xl:grid-cols-[minmax(0,1fr)_auto_auto_auto]",
      pairedFilters ? "grid-cols-2" : "grid-cols-[minmax(0,1fr)_auto_auto]"
    )}>
      <div className="col-span-full flex min-w-0 items-center gap-2 @2xl:col-span-1">
        <div className="relative mr-auto min-w-0 flex-1 @2xl:max-w-sm">
          <HugeiconsIcon
            icon={Search01Icon}
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            maxLength={100}
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={placeholder}
            aria-label={searchLabel}
            className="h-10 rounded-lg bg-card pr-2 pl-9 not-placeholder-shown:pr-10 @2xl:h-9 [&::-webkit-search-cancel-button]:hidden"
          />
          {searchInput && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-1 -translate-y-1/2 rounded-md text-muted-foreground"
            >
              <HugeiconsIcon icon={Cancel01Icon} aria-hidden="true" />
            </Button>
          )}
        </div>

        {hasActiveFilters && (
          <Button
            variant="ghost"
            onClick={onClearFilters}
            aria-label="Reset filters"
            className="size-10 rounded-lg px-0 text-xs text-muted-foreground @2xl:size-9 @4xl:w-auto @4xl:px-3"
          >
            <HugeiconsIcon icon={FilterResetIcon} aria-hidden="true" />
            <span className="hidden @4xl:inline">Reset filters</span>
          </Button>
        )}

        <Button
          variant="outline"
          size="icon"
          disabled={isFetching}
          onClick={onRefresh}
          aria-label={refreshLabel}
          className="size-10 rounded-lg @2xl:size-9"
        >
          <HugeiconsIcon
            icon={RefreshIcon}
            className={cn(isFetching && "motion-safe:animate-spin")}
            aria-hidden="true"
          />
        </Button>
      </div>

      {children}

      <div
        role="group"
        aria-label="View mode"
        className={cn("justify-self-end rounded-lg bg-muted p-0.5", pairedFilters ? "hidden @md:inline-flex" : "inline-flex")}
      >
        {(["table", "grid"] as const).map((mode) => (
          <Button
            key={mode}
            variant="ghost"
            size="icon"
            aria-pressed={viewMode === mode}
            aria-label={mode === "table" ? "Table view" : "Grid view"}
            onClick={() => onViewModeChange(mode)}
            className="rounded-md text-muted-foreground aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-xs @2xl:size-8"
          >
            <HugeiconsIcon
              icon={mode === "table" ? ListViewIcon : GridViewIcon}
              aria-hidden="true"
            />
          </Button>
        ))}
      </div>
    </div>
  );
}


export function ListSort({
  label, options, onChange,
}: {
  label: string;
  options: readonly string[];
  onChange: (label: string) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            className="h-10 rounded-lg px-2.5 text-[13px] @2xl:h-9"
            aria-label={`Sort requests: ${label}`}
          />
        }
      >
        <HugeiconsIcon icon={Sorting01Icon} aria-hidden="true" />
        <span className="@sm:hidden">Sort</span>
        <span className="hidden @sm:inline">{label}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Sort order</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup
            value={label}
            onValueChange={onChange}
          >
            {options.map((label) => (
              <DropdownMenuRadioItem key={label} value={label} closeOnClick className="min-h-10">
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
