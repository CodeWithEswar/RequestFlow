import Link from "next/link";
import { AppIcon, type AppIconName } from "@/components/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { DashboardComparisonMetric } from "@/types/dashboard";

interface DashboardStatCardProps {
  title: string;
  value: number | string | null | undefined;
  description: string;
  icon: AppIconName;
  href?: string;
  comparison?: DashboardComparisonMetric | null;
  comparisonLabel?: string;
  accentColorVar?: string;
  isLoading?: boolean;
}

export function DashboardStatCard({
  title,
  value,
  description,
  icon,
  href,
  comparison,
  comparisonLabel = "vs prev. period",
  accentColorVar,
  isLoading = false,
}: DashboardStatCardProps) {
  const displayValue =
    value === null || value === undefined
      ? "—"
      : typeof value === "number"
        ? value.toLocaleString("en-US")
        : value;

  const hasValidComparison =
    comparison &&
    comparison.previous !== null &&
    comparison.delta !== null;

  const content = (
    <div
      className={cn(
        "flex h-full min-h-[128px] min-w-0 flex-col justify-between rounded-xl border bg-card p-5 transition-colors",
        href &&
          "group hover:border-muted-foreground/40 hover:bg-card/90 focus-within:ring-2 focus-within:ring-ring"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="truncate text-sm font-medium text-muted-foreground">
          {title}
        </p>
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-muted/50 text-foreground"
          style={accentColorVar ? { color: accentColorVar } : undefined}
        >
          <AppIcon name={icon} size={18} />
        </span>
      </div>

      {isLoading ? (
        <div className="mt-3 space-y-2">
          <Skeleton className="h-8 w-16 motion-reduce:animate-none" />
          <Skeleton className="h-3.5 w-28 motion-reduce:animate-none" />
        </div>
      ) : (
        <div className="mt-3 space-y-1">
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
            {displayValue}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            <span className="truncate">{description}</span>
            {hasValidComparison && (
              <span
                className={cn(
                  "shrink-0 font-mono text-[11px] font-medium tabular-nums",
                  comparison.delta! > 0
                    ? "text-foreground"
                    : "text-muted-foreground"
                )}
              >
                {comparison.percentChange !== null
                  ? `${comparison.percentChange > 0 ? "+" : ""}${comparison.percentChange}% ${comparisonLabel}`
                  : `${comparison.delta! > 0 ? "+" : ""}${comparison.delta} ${comparisonLabel}`}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {content}
      </Link>
    );
  }

  return content;
}
