import { BrandMark } from "@/components/brand/brand-mark";
import { cn } from "@/lib/utils";

interface BrandLoadingIndicatorProps {
  label?: string;
  size?: number;
  className?: string;
}

export function BrandLoadingIndicator({
  label = "Loading RequestFlow",
  size = 36,
  className,
}: BrandLoadingIndicatorProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={cn("inline-flex flex-col items-center gap-3", className)}
    >
      <div className="relative flex items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute -inset-2 animate-ping rounded-2xl bg-primary/10 motion-reduce:hidden"
        />
        <BrandMark
          size={size}
          decorative
          className="relative animate-pulse motion-reduce:animate-none"
        />
      </div>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
    </div>
  );
}
