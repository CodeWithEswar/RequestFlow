import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  compactMobile?: boolean;
  actions?: ReactNode;
}

export function PageHeader({
  title,
  description,
  icon,
  compactMobile = false,
  actions,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex min-w-0 sm:flex-row sm:items-center sm:justify-between",
        compactMobile ? "items-center justify-between gap-2" : "flex-col gap-4"
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {icon && (
          <div
            aria-hidden="true"
            className={cn(
              "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border bg-card text-foreground shadow-xs",
              compactMobile && "max-sm:hidden"
            )}
          >
            {icon}
          </div>
        )}
        <div className="min-w-0 space-y-1">
          <h1 className={cn(
            "break-words font-semibold tracking-tight sm:text-3xl",
            compactMobile ? "text-xl min-[360px]:text-2xl" : "text-2xl"
          )}>
            {title}
          </h1>
          {description && (
            <p className={cn("text-sm leading-relaxed text-muted-foreground", compactMobile && "max-sm:hidden")}>
              {description}
            </p>
          )}
        </div>
      </div>

      {actions && (
        <div className={cn(
          "flex min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:shrink-0",
          compactMobile ? "shrink-0" : "w-full"
        )}>
          {actions}
        </div>
      )}
    </header>
  );
}
