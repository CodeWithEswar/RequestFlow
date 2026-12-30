"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft02Icon } from "@hugeicons/core-free-icons";
import { BrandLockup } from "@/components/brand";
import { ErrorState } from "@/components/shared/error-state";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
import { PageContainer } from "@/components/layout/page-container";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md">
            <BrandLockup size="sm" />
          </Link>
          <ThemeSwitcher />
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 items-center py-10"
      >
        <PageContainer size="compact" className="space-y-4">
          <ErrorState
            title="Something went wrong"
            description="We couldn't load this page. Please try again, or return to the home page."
            onRetry={reset}
            actions={
              <Link
                href="/"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "min-h-10 gap-2 sm:min-h-9"
                )}
              >
                <HugeiconsIcon
                  icon={ArrowLeft02Icon}
                  size={15}
                  aria-hidden="true"
                />
                Back to home
              </Link>
            }
          />
          {error.digest && (
            <p className="text-center font-mono text-[11px] text-muted-foreground">
              Reference ID: {error.digest}
            </p>
          )}
        </PageContainer>
      </main>

      <footer className="border-t py-4 text-center text-xs text-muted-foreground">
        RequestFlow · Create. Review. Resolve.
      </footer>
    </div>
  );
}
