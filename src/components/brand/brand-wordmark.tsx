import { appConfig } from "@/config/app.config";
import { cn } from "@/lib/utils";

export interface BrandWordmarkProps {
  showTagline?: boolean;
  subtitle?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const titleSizeClasses = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-xl",
} as const;

/**
 * Renders the RequestFlow wordmark using the loaded Geist Sans typography
 * for razor-sharp rendering across themes and DPI scales.
 */
export function BrandWordmark({
  showTagline = false,
  subtitle,
  size = "sm",
  className,
}: BrandWordmarkProps) {
  const supportingText = subtitle ?? (showTagline ? appConfig.tagline : undefined);

  return (
    <span className={cn("block min-w-0", className)}>
      <span
        className={cn(
          "block truncate font-semibold tracking-tight text-foreground leading-tight",
          titleSizeClasses[size]
        )}
      >
        {appConfig.name}
      </span>
      {supportingText && (
        <span className="block truncate text-[11px] leading-tight text-muted-foreground">
          {supportingText}
        </span>
      )}
    </span>
  );
}
