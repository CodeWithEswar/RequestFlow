import {
  Alert02Icon,
  AlertCircleIcon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  HelpCircleIcon,
  Wrench01Icon,
} from "@hugeicons/core-free-icons";
import type { OverallSystemState, PublicServiceState } from "@/types/status";

export const SERVICE_STATE_META: Record<
  PublicServiceState,
  {
    label: string;
    dot: string;
    text: string;
    icon: typeof CheckmarkCircle02Icon;
  }
> = {
  operational: {
    label: "Operational",
    dot: "bg-[var(--status-approved)]",
    text: "text-[var(--status-approved)]",
    icon: CheckmarkCircle02Icon,
  },
  degraded: {
    label: "Degraded performance",
    dot: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
    icon: Alert02Icon,
  },
  partial_outage: {
    label: "Partial outage",
    dot: "bg-orange-500",
    text: "text-orange-600 dark:text-orange-400",
    icon: AlertCircleIcon,
  },
  major_outage: {
    label: "Major outage",
    dot: "bg-[var(--status-rejected)]",
    text: "text-[var(--status-rejected)]",
    icon: CancelCircleIcon,
  },
  maintenance: {
    label: "Maintenance",
    dot: "bg-[var(--status-submitted)]",
    text: "text-[var(--status-submitted)]",
    icon: Wrench01Icon,
  },
  unknown: {
    label: "Unknown",
    dot: "bg-muted-foreground/60",
    text: "text-muted-foreground",
    icon: HelpCircleIcon,
  },
  not_configured: {
    label: "Not configured",
    dot: "bg-muted-foreground/45",
    text: "text-muted-foreground",
    icon: HelpCircleIcon,
  },
};

export const OVERALL_STATE_META: Record<
  OverallSystemState,
  {
    dot: string;
    text: string;
    icon: typeof CheckmarkCircle02Icon;
  }
> = {
  operational: {
    dot: "bg-[var(--status-approved)]",
    text: "text-[var(--status-approved)]",
    icon: CheckmarkCircle02Icon,
  },
  degraded: {
    dot: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
    icon: Alert02Icon,
  },
  partial_outage: {
    dot: "bg-orange-500",
    text: "text-orange-600 dark:text-orange-400",
    icon: AlertCircleIcon,
  },
  major_outage: {
    dot: "bg-[var(--status-rejected)]",
    text: "text-[var(--status-rejected)]",
    icon: CancelCircleIcon,
  },
  maintenance: {
    dot: "bg-[var(--status-submitted)]",
    text: "text-[var(--status-submitted)]",
    icon: Wrench01Icon,
  },
  unavailable: {
    dot: "bg-muted-foreground/60",
    text: "text-muted-foreground",
    icon: HelpCircleIcon,
  },
};

export function formatTimestampLocal(iso: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatTimestampUtc(iso: string | null): string {
  if (!iso) return "—";
  return (
    new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "UTC",
    }).format(new Date(iso)) + " UTC"
  );
}
