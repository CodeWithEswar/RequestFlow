"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";

const themes = ["Light", "Dark", "System"] as const;
const emptySubscribe = () => () => {};

function ThemePreview({ dark, split }: { dark?: boolean; split?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 150 88"
      className="absolute inset-0 size-full"
      preserveAspectRatio="xMidYMid slice"
      style={split ? { clipPath: "polygon(62% 0,100% 0,100% 100%,38% 100%)" } : undefined}
    >
      <rect width="150" height="88" fill={dark ? "#0d0d10" : "#fafafa"} />
      <path d="M0 0H34V88H0Z" fill={dark ? "#1d1d22" : "#e9eaee"} />
      <g fill={dark ? "#696972" : "#a1a1aa"}>
        <rect x="7" y="12" width="20" height="5" rx="2.5" />
        <rect x="7" y="28" width="19" height="3" rx="1.5" />
        <rect x="7" y="38" width="12" height="3" rx="1.5" />
        <rect x="7" y="48" width="16" height="3" rx="1.5" />
      </g>
      <rect x="43" y="12" width="36" height="5" rx="2.5" fill={dark ? "#fafafa" : "#27272a"} />
      <rect x="117" y="10" width="23" height="9" rx="3" fill={dark ? "#93c5fd" : "#2563eb"} />
      <g fill={dark ? "#25252c" : "#e4e4e9"}>
        <rect x="43" y="26" width="46" height="21" rx="4" />
        <rect x="94" y="26" width="46" height="21" rx="4" />
        <rect x="43" y="53" width="97" height="25" rx="4" />
      </g>
      <path d="M50 70L63 64L76 67L96 59L116 68L133 60" stroke={dark ? "#93c5fd" : "#2563eb"} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  return (
    <div role="radiogroup" aria-label="Theme preference" className="grid grid-cols-3 gap-2 @md:gap-3">
      {themes.map((label) => {
        const value = label.toLowerCase();
        const selected = mounted && theme === value;
        return (
          <label key={value} className="min-w-0 cursor-pointer">
            <input
              type="radio"
              className="peer sr-only"
              name="appearance"
              value={value}
              checked={selected}
              onChange={() => setTheme(value)}
            />
            <span
              className={cn(
                "relative block aspect-[1.7] overflow-hidden rounded-lg border transition-shadow peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-card",
                selected ? "border-status-submitted ring-1 ring-status-submitted" : "border-border hover:border-muted-foreground"
              )}
            >
              {label !== "Dark" && <ThemePreview />}
              {label !== "Light" && <ThemePreview dark split={label === "System"} />}
              {selected && (
                <span aria-hidden="true" className="absolute right-1.5 bottom-1.5 grid size-4 place-items-center rounded-full bg-blue-600 text-white ring-2 ring-white dark:ring-zinc-900">
                  <HugeiconsIcon icon={Tick02Icon} size={12} strokeWidth={3} />
                </span>
              )}
            </span>
            <span className={cn("mt-2 block text-center text-xs font-medium", !selected && "text-muted-foreground")}>
              {label}
            </span>
          </label>
        );
      })}
    </div>
  );
}
