"use client";

import { useSyncExternalStore } from "react";

export type SessionTransitionMode = "signing-out" | "switching-workspace" | null;

let currentMode: SessionTransitionMode = null;
const listeners = new Set<() => void>();

export function setSessionTransition(mode: SessionTransitionMode): void {
  if (currentMode === mode) return;
  currentMode = mode;
  if (mode && typeof document !== "undefined") {
    const active = document.activeElement;
    if (active instanceof HTMLElement) {
      active.blur();
    }
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): SessionTransitionMode {
  return currentMode;
}

function getServerSnapshot(): SessionTransitionMode {
  return null;
}

export function useSessionTransition(): SessionTransitionMode {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
