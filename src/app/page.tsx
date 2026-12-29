import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PageContainer } from "@/components/layout";
import { cn } from "@/lib/utils";

export default function HomePage() {
  const isDevelopment = process.env.NODE_ENV === "development";

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-dvh items-center bg-background"
    >
      <PageContainer size="compact">
        <div className="space-y-6 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border bg-card shadow-sm">
            <span className="text-2xl font-semibold">RF</span>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-muted-foreground">
              Request management workspace
            </p>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              RequestFlow
            </h1>
            <p className="text-lg text-muted-foreground">
              Create. Review. Resolve.
            </p>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground">
              A structured request management system with controlled workflows
              and role-based approvals.
            </p>
          </div>

          {isDevelopment && (
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/playground" className={cn(buttonVariants())}>
                Component playground
              </Link>
              <Link
                href="/api/health"
                className={cn(buttonVariants({ variant: "outline" }))}
              >
                API health
              </Link>
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            Application foundation
          </p>
        </div>
      </PageContainer>
    </main>
  );
}
