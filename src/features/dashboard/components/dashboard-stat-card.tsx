import Link from "next/link";
import { AppIcon, type AppIconName } from "@/components/icons";
import { Card, CardContent } from "@/components/ui/card";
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
    <Card
      className={cn(
        "h-full min-h-[116px] min-w-0 py-0 transition-colors sm:min-h-[128px]",
        href &&
          "hover:border-muted-foreground/40 hover:bg-card/90 group-focus-visible:ring-2 group-focus-visible:ring-ring"
      )}
    >
      <CardContent className="flex h-full min-w-0 flex-col justify-between p-3.5 sm:p-5">
        <div className="flex items-start justify-between gap-2 sm:gap-3">
          <p className="min-w-0 break-words text-xs font-medium leading-snug text-muted-foreground sm:text-sm">
            {title}
          </p>
          <span
            aria-hidden="true"
            className="flex size-7 shrink-0 items-center justify-center rounded-lg border bg-muted/50 text-foreground sm:size-9"
            style={accentColorVar ? { color: accentColorVar } : undefined}
          >
            <AppIcon name={icon} size={15} className="sm:size-[18px]" />
          </span>
        </div>

        {isLoading ? (
          <div className="mt-3 space-y-2">
            <Skeleton className="h-7 w-14 sm:h-8 sm:w-16 motion-reduce:animate-none" />
            <Skeleton className="h-3.5 w-24 sm:w-28 motion-reduce:animate-none" />
          </div>
        ) : (
          <div className="mt-3 space-y-1">
            <p className="text-2xl font-semibold tracking-tight tabular-nums text-foreground sm:text-3xl">
              {displayValue}
            </p>
            <div className="flex flex-col gap-0.5 text-[11px] leading-snug text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2 sm:text-xs">
              <span>{description}</span>
              {hasValidComparison && (
                <span
                  className={cn(
                    "font-mono text-[11px] font-medium tabular-nums",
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
      </CardContent>
    </Card>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="group block h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {content}
      </Link>
    );
  }

  return content;
}
