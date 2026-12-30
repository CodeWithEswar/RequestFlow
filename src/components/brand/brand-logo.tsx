import { BrandMark, type BrandVariant } from "@/components/brand/brand-mark";
import { BrandLockup } from "@/components/brand/brand-lockup";

export interface BrandLogoProps {
  variant?: BrandVariant;
  size?: number | "sm" | "md" | "lg";
  showWordmark?: boolean;
  showTagline?: boolean;
  subtitle?: string;
  decorative?: boolean;
  className?: string;
}

const namedMarkSizes = {
  sm: 28,
  md: 36,
  lg: 48,
} as const;

export function BrandLogo({
  variant = "default",
  size = "sm",
  showWordmark = true,
  showTagline = false,
  subtitle,
  decorative = false,
  className,
}: BrandLogoProps) {
  if (showWordmark) {
    const lockupSize = typeof size === "number" ? (size >= 40 ? "lg" : size >= 34 ? "md" : "sm") : size;
    return (
      <BrandLockup
        size={lockupSize}
        variant={variant}
        showTagline={showTagline}
        subtitle={subtitle}
        className={className}
      />
    );
  }

  const pixelSize = typeof size === "number" ? size : namedMarkSizes[size];
  return (
    <BrandMark
      size={pixelSize}
      variant={variant}
      decorative={decorative}
      className={className}
    />
  );
}
