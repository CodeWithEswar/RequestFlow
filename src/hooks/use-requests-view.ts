"use client";

import { useCallback, useSyncExternalStore } from "react";

export type RequestsViewMode = "table" | "grid";

const STORAGE_KEY = "requestflow-requests-view";
const CHANGE_EVENT = "requestflow-requests-view-change";

function subscribe(onStoreChange: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

function getSnapshot(): RequestsViewMode {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "grid" ? "grid" : "table";
  } catch {
    return "table";
  }
}

function getServerSnapshot(): RequestsViewMode {
  return "table";
}

export function useRequestsViewMode() {
  const viewMode = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const setViewMode = useCallback((next: RequestsViewMode) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch {
      // Ignore storage errors in private browsing.
    }
  }, []);

  return { viewMode, setViewMode };
}
