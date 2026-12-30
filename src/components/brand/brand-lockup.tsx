import { BrandMark, type BrandVariant } from "@/components/brand/brand-mark";
import { BrandWordmark } from "@/components/brand/brand-wordmark";
import { cn } from "@/lib/utils";

export interface BrandLockupProps {
  size?: "sm" | "md" | "lg";
  variant?: BrandVariant;
  showTagline?: boolean;
  subtitle?: string;
  className?: string;
}

const markSizes = {
  sm: 30,
  md: 36,
  lg: 44,
} as const;

export function BrandLockup({
  size = "sm",
  variant = "default",
  showTagline = false,
  subtitle,
  className,
}: BrandLockupProps) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2.5", className)}>
      <BrandMark size={markSizes[size]} variant={variant} decorative />
      <BrandWordmark
        size={size}
        showTagline={showTagline}
        subtitle={subtitle}
      />
    </span>
  );
}
