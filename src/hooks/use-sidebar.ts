"use client";

import { useCallback, useSyncExternalStore } from "react";

const STORAGE_KEY = "requestflow-sidebar-collapsed";
const STORAGE_EVENT = "requestflow-sidebar-change";

function subscribe(onStoreChange: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      onStoreChange();
    }
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(STORAGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(STORAGE_EVENT, onStoreChange);
  };
}

function getSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * Persists desktop sidebar collapsed state safely in localStorage.
 * Hydration-safe: SSR snapshot is always expanded (`false`).
 * Never apply this collapsed state to the mobile drawer.
 */
export function useSidebar() {
  const isCollapsed = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const setCollapsed = useCallback((next: boolean) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(next));
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage errors in restricted browsing environments.
    }
  }, []);

  const toggle = useCallback(() => {
    setCollapsed(!getSnapshot());
  }, [setCollapsed]);

  return {
    isCollapsed,
    setCollapsed,
    toggle,
  };
}
