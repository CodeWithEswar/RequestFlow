import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";

interface StatCardProps {
  title: string;
  value: number | string;
  description?: string;
  icon?: ReactNode;
}

export function StatCard({
  title,
  value,
  description,
  icon,
}: StatCardProps) {
  return (
    <Card className="min-w-0 gap-0 py-0 shadow-sm">
      <CardContent className="space-y-3 p-3 sm:space-y-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 break-words text-xs font-medium text-muted-foreground sm:text-sm">
            {title}
          </p>
          {icon && (
            <div
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-muted"
            >
              {icon}
            </div>
          )}
        </div>

        <div className="space-y-1">
          <p className="min-w-0 break-words text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
            {value}
          </p>
          {description && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
