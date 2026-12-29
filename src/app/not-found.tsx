import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PageContainer } from "@/components/layout/page-container";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-dvh items-center"
    >
      <PageContainer size="compact">
        <div className="space-y-5 text-center">
          <p className="text-7xl font-semibold tracking-tighter text-muted-foreground/30 sm:text-9xl">
            404
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">
            Page not found
          </h1>
          <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
            The page you are looking for may have been moved or no longer
            exists.
          </p>
          <Link
            href="/"
            className={cn(buttonVariants({ className: "min-h-11" }))}
          >
            Back to home
          </Link>
        </div>
      </PageContainer>
    </main>
  );
}
