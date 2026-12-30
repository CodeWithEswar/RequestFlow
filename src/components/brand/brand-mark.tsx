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

const tileFill = {
  default: "var(--primary, currentColor)",
  light: "#18181b",
  dark: "#fafafa",
};

const tile = "M9 1H23A8 8 0 0 1 31 9V23A8 8 0 0 1 23 31H9A8 8 0 0 1 1 23V9A8 8 0 0 1 9 1Z";
const monogram = "M5.5 11L9.5 7H18.7C26.7 7 26.7 19 18.7 19H17.9L23.9 25H18.7L12.7 19L16.7 15H18.7C21.4 15 21.4 11 18.7 11ZM6 23.4V17.6L8.6 15H14.4Z";

/** The diagonal gap separates the two strokes of the RequestFlow R. */
export function BrandMark({
  size = 32,
  variant = "default",
  className,
  decorative = false,
  title = `${appConfig.name} logo`,
}: BrandMarkProps) {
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
      {variant === "outline" ? (
        <>
          <path d={tile} stroke="currentColor" strokeWidth={1.5} />
          <path d={monogram} fill="currentColor" />
        </>
      ) : (
        // Cut the R out of the tile so theme changes cannot paint over it.
        <path d={tile + monogram} fillRule="evenodd" fill={tileFill[variant]} />
      )}
    </svg>
  );
}
