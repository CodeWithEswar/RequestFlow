import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type PageContainerProps = ComponentProps<"div"> & {
  size?: "compact" | "default" | "wide" | "full";
};

const containerSizes = {
  compact: "max-w-3xl",
  default: "max-w-7xl",
  wide: "max-w-[1600px]",
  full: "max-w-none",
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
        "mx-auto w-full min-w-0 px-4 py-6 sm:px-6 lg:px-8 lg:py-8",
        containerSizes[size],
        className
      )}
    >
      {children}
    </div>
  );
}
