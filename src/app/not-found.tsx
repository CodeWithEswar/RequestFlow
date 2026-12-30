import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft02Icon } from "@hugeicons/core-free-icons";
import { BrandLockup } from "@/components/brand";
import { EmptyStateArt } from "@/components/shared/empty-state-art";
import { ThemeSwitcher } from "@/components/shared/theme-switcher";
import { PageContainer } from "@/components/layout/page-container";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/"
            className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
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
        <PageContainer size="compact">
          <Card className="border-dashed bg-card/60 py-0">
            <CardContent className="flex flex-col items-center px-5 py-12 text-center sm:px-8 sm:py-14">
              <EmptyStateArt artwork="notFound" />

              <p className="mt-1 font-mono text-xs font-medium tracking-wider text-muted-foreground">
                ERROR 404
              </p>
              <h1 className="mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
                Page not found
              </h1>
              <p className="mt-2 max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-sm">
                The page you are looking for may have been moved, restricted, or
                no longer exists.
              </p>

              <div className="mt-6 flex w-full flex-col items-stretch justify-center gap-2 sm:w-auto sm:flex-row sm:items-center">
                <Link
                  href="/"
                  className={cn(
                    buttonVariants(),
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
                <Link
                  href="/workspace"
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "min-h-10 sm:min-h-9"
                  )}
                >
                  Choose workspace
                </Link>
              </div>
            </CardContent>
          </Card>
        </PageContainer>
      </main>

      <footer className="border-t py-4 text-center text-xs text-muted-foreground">
        RequestFlow · Create. Review. Resolve.
      </footer>
    </div>
  );
}
