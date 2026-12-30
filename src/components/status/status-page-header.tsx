import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft02Icon } from "@hugeicons/core-free-icons";
import { BrandLockup } from "@/components/brand";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";

export function StatusPageHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-[960px] items-center justify-between gap-3 px-4 sm:h-[60px] sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <Link
            href="/"
            className="shrink-0 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BrandLockup size="sm" />
          </Link>
          <span className="select-none text-muted-foreground/45" aria-hidden="true">
            /
          </span>
          <span className="truncate text-sm font-medium text-muted-foreground">
            Status
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} size={14} aria-hidden="true" />
            <span className="hidden sm:inline">Home</span>
          </Link>
          <ThemeSwitcher />
        </div>
      </div>
    </header>
  );
}
