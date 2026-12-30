"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useDashboardSummary } from "@/features/dashboard/hooks/use-dashboard";
import type { RequestsViewMode } from "@/hooks/use-requests-view";

function positiveInt(raw: string | null, fallback: number, max: number) {
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 && value <= max ? value : fallback;
}

// Both lists fetch on the client. Merge with the latest URL so a deferred
// search cannot overwrite a filter the reviewer just selected.
function update(changes: Record<string, string | null>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (!("page" in changes || "view" in changes)) url.searchParams.delete("page");
  window.history.replaceState(null, "", url);
}

export function useReviewList() {
  const params = useSearchParams();
  const page = positiveInt(params.get("page"), 1, 10_000);
  const pageSize = positiveInt(params.get("pageSize"), 20, 50);
  const search = params.get("search") ?? "";
  const viewMode = params.get("view") === "grid" ? "grid" : "table";
  const summaryQuery = useDashboardSummary();
  const summary = summaryQuery.data?.role === "Reviewer" ? summaryQuery.data : undefined;
  const [input, setInput] = useState(search);
  const [previousSearch, setPreviousSearch] = useState(search);
  if (search !== previousSearch) {
    setPreviousSearch(search);
    setInput(search);
  }

  useEffect(() => {
    if (input.trim() === search) return;
    const timer = window.setTimeout(() => update({ search: input.trim() }), 300);
    return () => window.clearTimeout(timer);
  }, [input, search]);

  function clearFilters() {
    setInput("");
    update({ search: null, decision: null, scope: null, status: null, sort: null });
  }

  return {
    params, update, summary, clearFilters,
    refreshSummary: summaryQuery.refetch,
    query: { page, pageSize, search: search || undefined },
    controls: {
      searchInput: input,
      onSearchChange: setInput,
      viewMode,
      onViewModeChange: (mode: RequestsViewMode) => update({ view: mode === "grid" ? mode : null }),
      onClearFilters: clearFilters,
    },
    paginationControls: {
      onPageChange: (next: number) => update({ page: String(next) }),
      onPageSizeChange: (size: number) => update({ pageSize: String(size) }),
    },
  } as const;
}
