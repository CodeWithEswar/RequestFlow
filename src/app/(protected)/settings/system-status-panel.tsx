"use client";

import { useQuery } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown01Icon, RefreshIcon } from "@hugeicons/core-free-icons";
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
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight">System status</h2>
          <p role="status" className="mt-0.5 text-xs text-muted-foreground">
            {isFetching
              ? "Checking connections…"
              : snapshot
                ? `Checked at ${new Date(snapshot.checkedAt).toLocaleTimeString([], {
                    hour: "numeric", minute: "2-digit",
                  })}`
                : "Diagnostics unavailable"}
          </p>
        </div>
        <Button
          variant="outline"
          aria-label="Re-check system status"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="rounded-lg px-2.5 text-xs"
        >
          <HugeiconsIcon
            icon={RefreshIcon}
            className={cn(isFetching && "motion-safe:animate-spin")}
            aria-hidden="true"
          />
          Re-check
        </Button>
      </div>
      {isError && (
        <p role="alert" className="rounded-lg bg-destructive/5 p-3 text-xs text-destructive">
          Unable to retrieve system diagnostics right now.
        </p>
      )}
      <ul className="divide-y border-t">
        {isLoading && !snapshot
          ? PLACEHOLDER_LABELS.map((label) => (
              <li key={label} className="flex min-h-11 items-center justify-between gap-2 text-[13px]">
                {label}
                <Badge variant="outline" className={STATE_META.checking.badgeClass}>Checking</Badge>
              </li>
            ))
          : rows.map((row) => {
              const meta = STATE_META[row.state];
              return (
                <li key={row.label}>
                  <details className="group/diagnostic">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-sm py-1.5 text-[13px] hover:text-muted-foreground [&::-webkit-details-marker]:hidden">
                      <span className="min-w-0 flex-1 leading-snug">{row.label}</span>
                      <Badge variant="outline" className={cn("px-1.5 text-[11px]", meta.badgeClass)}>
                        {meta.label}
                      </Badge>
                      <HugeiconsIcon
                        icon={ArrowDown01Icon}
                        size={14}
                        aria-hidden="true"
                        className="shrink-0 text-muted-foreground transition-transform group-open/diagnostic:rotate-180"
                      />
                    </summary>
                    <p className="pb-3 text-xs leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
                      {row.message}
                    </p>
                  </details>
                </li>
              );
            })}
      </ul>
    </div>
  );
}
