import type { ReactNode } from "react";

interface DashboardStatGridProps {
  children: ReactNode;
}

export function DashboardStatGrid({ children }: DashboardStatGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 xl:grid-cols-4">
      {children}
    </div>
  );
}
