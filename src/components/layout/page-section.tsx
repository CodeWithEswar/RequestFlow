import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SectionHeader } from "@/components/shared/section-header";

interface PageSectionProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function PageSection({
  title,
  description,
  actions,
  children,
  className,
}: PageSectionProps) {
  return (
    <section
      aria-label={title}
      className={cn("min-w-0 space-y-4 sm:space-y-5", className)}
    >
      <SectionHeader
        title={title}
        description={description}
        actions={actions}
      />
      {children}
    </section>
  );
}
