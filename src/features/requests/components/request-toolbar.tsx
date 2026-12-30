"use client";

import { ListSort, ListToolbar, type ListControls } from "@/components/shared/list-toolbar";
import type { RequestSortField, SortOrder } from "@/schemas/request-query.schema";
import { RequestStatusSelect, type RequestStatusSelectProps } from "./request-status-select";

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

interface RequestToolbarProps extends RequestStatusSelectProps, ListControls {
  sortBy: RequestSortField;
  sortOrder: SortOrder;
  onSortChange: (sortBy: RequestSortField, sortOrder: SortOrder) => void;
}

export function RequestToolbar({
  sortBy, sortOrder, onSortChange, activeStatus, onStatusChange, summary, ...controls
}: RequestToolbarProps) {
  const current = REQUEST_SORT_OPTIONS.find(
    (option) => option.sortBy === sortBy && option.sortOrder === sortOrder
  );
  return (
    <ListToolbar {...controls} searchLabel="Search requests" refreshLabel="Refresh requests">
      <RequestStatusSelect
        activeStatus={activeStatus}
        summary={summary}
        onStatusChange={onStatusChange}
      />
      <ListSort
        label={current?.label ?? "Recently created"}
        options={REQUEST_SORT_OPTIONS.map((option) => option.label)}
        onChange={(label) => {
          const option = REQUEST_SORT_OPTIONS.find((item) => item.label === label);
          if (option) onSortChange(option.sortBy, option.sortOrder);
        }}
      />
    </ListToolbar>
  );
}
