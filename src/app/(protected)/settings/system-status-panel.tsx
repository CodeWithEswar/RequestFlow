"use client";

import { useQuery } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { RefreshIcon } from "@hugeicons/core-free-icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type DiagnosticState =
  | "not_configured"
  | "checking"
  | "connected"
  | "unavailable"
  | "migration_required";

interface SubsystemDiagnostic {
  state: DiagnosticState;
  label: string;
  message: string;
  checkedAt: string;
}

interface SystemDiagnosticsSnapshot {
  supabaseAuth: SubsystemDiagnostic;
  cloudDatabase: SubsystemDiagnostic;
  localDatabase: SubsystemDiagnostic;
  cloudMigrations: SubsystemDiagnostic;
  localMigrations: SubsystemDiagnostic;
  workflowEngine: SubsystemDiagnostic;
  checkedAt: string;
}

const STATE_META: Record<
  DiagnosticState,
  { label: string; badgeClass: string }
> = {
  connected: {
    label: "Connected",
    badgeClass:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300",
  },
  not_configured: {
    label: "Not configured",
    badgeClass:
      "border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300",
  },
  migration_required: {
    label: "Migration required",
    badgeClass:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-300",
  },
  unavailable: {
    label: "Unavailable",
    badgeClass:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-300",
  },
  checking: {
    label: "Checking",
    badgeClass:
      "border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-400",
  },
};

const PLACEHOLDER_LABELS = [
  "Supabase Authentication",
  "Cloud PostgreSQL",
  "Cloud migrations",
  "Local SQLite",
  "Local migrations",
  "Workflow engine",
];

async function fetchSystemStatus(): Promise<SystemDiagnosticsSnapshot> {
  const response = await fetch("/api/system/status", {
    method: "GET",
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("Unable to retrieve system diagnostics right now.");
  }
  const payload = (await response.json()) as {
    success: boolean;
    data?: SystemDiagnosticsSnapshot;
  };
  if (!payload.success || !payload.data) {
    throw new Error("Unexpected diagnostics response format.");
  }
  return payload.data;
}

export function SystemStatusPanel() {
  const { data: snapshot, isLoading, isFetching, isError, refetch } = useQuery<
    SystemDiagnosticsSnapshot
  >({
    queryKey: ["system-status"],
    queryFn: fetchSystemStatus,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const rows: SubsystemDiagnostic[] = snapshot
    ? [
        snapshot.supabaseAuth,
        snapshot.cloudDatabase,
        snapshot.cloudMigrations,
        snapshot.localDatabase,
        snapshot.localMigrations,
        snapshot.workflowEngine,
      ]
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {snapshot
            ? `Last checked ${new Date(snapshot.checkedAt).toLocaleTimeString()}`
            : isLoading
              ? "Running live connectivity checks..."
              : "Diagnostics unavailable"}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="gap-1.5"
        >
          <HugeiconsIcon
            icon={RefreshIcon}
            size={14}
            className={cn(
              isFetching && "animate-spin motion-reduce:animate-none"
            )}
            aria-hidden="true"
          />
          Re-check
        </Button>
      </div>

      {isError && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive"
        >
          Unable to retrieve system diagnostics right now.
        </p>
      )}

      <ul className="divide-y rounded-lg border bg-card">
        {isLoading && !snapshot
          ? PLACEHOLDER_LABELS.map((label) => (
              <li
                key={label}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <span className="text-sm font-medium">{label}</span>
                <Badge
                  variant="outline"
                  className={STATE_META.checking.badgeClass}
                >
                  Checking
                </Badge>
              </li>
            ))
          : rows.map((row) => {
              const meta = STATE_META[row.state];
              return (
                <li
                  key={row.label}
                  className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{row.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {row.message}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={cn("w-fit shrink-0", meta.badgeClass)}
                  >
                    {meta.label}
                  </Badge>
                </li>
              );
            })}
      </ul>
    </div>
  );
}
