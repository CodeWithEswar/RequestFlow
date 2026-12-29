import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { LAYOUT_CONFIG } from "@/config/layout.config";

type PageContainerProps = ComponentProps<"div"> & {
  size?: keyof typeof LAYOUT_CONFIG.page;
};

export function PageContainer({
  size = "default",
  className,
  children,
  ...props
}: PageContainerProps) {
  return (
    <div
      {...props}
      className={cn(
        "mx-auto w-full min-w-0",
        LAYOUT_CONFIG.spacing.page,
        LAYOUT_CONFIG.page[size],
        className
      )}
    >
      {children}
    </div>
  );
}
