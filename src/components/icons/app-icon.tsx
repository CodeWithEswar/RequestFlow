import { cn } from "@/lib/utils";
import {
  APP_ICON_PATHS,
  type AppIconName,
} from "@/components/icons/icon-registry";

export interface AppIconProps {
  name: AppIconName;
  size?: 14 | 16 | 18 | 20 | 24 | 32 | number;
  strokeWidth?: number;
  className?: string;
  /** Accessible label for standalone meaningful icons. Omit when accompanied by visible text. */
  label?: string;
}

/**
 * Renders a custom RequestFlow domain SVG icon (24x24 viewBox, rounded 1.65px strokes).
 * Uses `currentColor` so icons adapt automatically to Light, Dark, and System themes.
 *
 * Security: Only static string literals from `APP_ICON_PATHS` are rendered.
 */
export function AppIcon({
  name,
  size = 18,
  strokeWidth = 1.65,
  className,
  label,
}: AppIconProps) {
  const isDecorative = !label;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={isDecorative ? undefined : "img"}
      aria-hidden={isDecorative || undefined}
      aria-label={label}
      className={cn("shrink-0", className)}
      dangerouslySetInnerHTML={{ __html: APP_ICON_PATHS[name] }}
    />
  );
}
