"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ComputerIcon,
  Moon02Icon,
  Sun03Icon,
} from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";

const THEME_OPTIONS = [
  {
    value: "light",
    label: "Light",
    description: "Bright monochrome Zinc surface",
    icon: Sun03Icon,
  },
  {
    value: "dark",
    label: "Dark",
    description: "Low-glare dark Zinc surface",
    icon: Moon02Icon,
  },
  {
    value: "system",
    label: "System",
    description: "Match your operating system",
    icon: ComputerIcon,
  },
] as const;

const emptySubscribe = () => () => {};

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return (
    <div
      role="radiogroup"
      aria-label="Theme preference"
      className="grid grid-cols-1 gap-3 sm:grid-cols-3"
    >
      {THEME_OPTIONS.map((option) => {
        const selected = mounted && theme === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setTheme(option.value)}
            className={cn(
              "flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              selected
                ? "border-primary bg-accent/60"
                : "border-border bg-background hover:bg-muted/50"
            )}
          >
            <HugeiconsIcon
              icon={option.icon}
              size={18}
              className="text-foreground"
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-medium text-foreground">
                {option.label}
              </p>
              <p className="text-xs text-muted-foreground">
                {option.description}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
