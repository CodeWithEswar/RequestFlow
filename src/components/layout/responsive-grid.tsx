import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { LAYOUT_CONFIG } from "@/config/layout.config";

interface ResponsiveGridProps {
  children: ReactNode;
  variant?: keyof typeof LAYOUT_CONFIG.grid;
  className?: string;
}

export function ResponsiveGrid({
  children,
  variant = "cards",
  className,
}: ResponsiveGridProps) {
  return (
    <div
      className={cn(
        "grid min-w-0",
        LAYOUT_CONFIG.spacing.grid,
        LAYOUT_CONFIG.grid[variant],
        className
      )}
    >
      {children}
    </div>
  );
}
