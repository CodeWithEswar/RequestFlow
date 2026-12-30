import { cn } from "@/lib/utils";
import { appConfig } from "@/config/app.config";

export type BrandVariant = "default" | "light" | "dark" | "outline";

export interface BrandMarkProps {
  size?: number;
  variant?: BrandVariant;
  className?: string;
  decorative?: boolean;
  title?: string;
}

const variantClasses: Record<BrandVariant, { bg: string; fg: string }> = {
  default: {
    bg: "fill-primary",
    fg: "stroke-primary-foreground",
  },
  light: {
    bg: "fill-[#18181b]",
    fg: "stroke-[#fafafa]",
  },
  dark: {
    bg: "fill-[#fafafa]",
    fg: "stroke-[#18181b]",
  },
  outline: {
    bg: "fill-transparent stroke-current",
    fg: "stroke-current",
  },
};

/**
 * Original RequestFlow brand mark:
 * - Rounded square badge for favicon legibility (16px+)
 * - Structured document silhouette with folded corner (organized request)
 * - Interior line + resolution checkmark (controlled workflow completion)
 */
export function BrandMark({
  size = 32,
  variant = "default",
  className,
  decorative = false,
  title = `${appConfig.name} logo`,
}: BrandMarkProps) {
  const styles = variantClasses[variant];
  const isOutline = variant === "outline";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      role={decorative ? undefined : "img"}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : title}
      className={cn("shrink-0 select-none", className)}
    >
      {!decorative && <title>{title}</title>}
      {isOutline ? (
        <rect
          x="2.75"
          y="2.75"
          width="26.5"
          height="26.5"
          rx="7.25"
          strokeWidth="1.5"
          className={styles.bg}
        />
      ) : (
        <rect x="2" y="2" width="28" height="28" rx="8" className={styles.bg} />
      )}
      <path
        d="M11 7.5h7.2L22.5 11.8V23a1.5 1.5 0 0 1-1.5 1.5H11A1.5 1.5 0 0 1 9.5 23V9A1.5 1.5 0 0 1 11 7.5Z"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={styles.fg}
      />
      <path
        d="M18 7.5v3.4a.9.9 0 0 0 .9.9h3.6"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={styles.fg}
      />
      <path
        d="M12.6 13.4h2.9"
        strokeWidth="1.8"
        strokeLinecap="round"
        className={styles.fg}
      />
      <path
        d="M12.6 18.4l2.1 2.1 4.7-4.9"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={styles.fg}
      />
    </svg>
  );
}
