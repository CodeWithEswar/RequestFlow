import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ResponsiveGridProps {
  children: ReactNode;
  variant?: "stats" | "cards" | "split";
  className?: string;
}

const gridVariants = {
  stats: "grid-cols-1 min-[360px]:grid-cols-2 xl:grid-cols-4",
  cards: "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
  split: "grid-cols-1 lg:grid-cols-2",
};

export function ResponsiveGrid({
  children,
  variant = "cards",
  className,
}: ResponsiveGridProps) {
  return (
    <div
      className={cn(
        "grid min-w-0 gap-3 sm:gap-4",
        gridVariants[variant],
        className
      )}
    >
      {children}
    </div>
  );
}
