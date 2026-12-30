import Link from "next/link";
import Image from "next/image";
import { buttonVariants } from "@/components/ui/button";
import { PageContainer } from "@/components/layout/page-container";
import { BrandLockup } from "@/components/brand";
import { ILLUSTRATION_ASSETS } from "@/lib/assets";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-dvh items-center bg-background"
    >
      <PageContainer size="compact">
        <div className="flex flex-col items-center space-y-5 text-center">
          <BrandLockup size="sm" />
          <Image
            src={ILLUSTRATION_ASSETS.notFound}
            alt=""
            aria-hidden="true"
            width={160}
            height={117}
            unoptimized
            className="h-28 w-auto select-none"
          />
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              Page not found
            </h1>
            <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
              The page you are looking for may have been moved, restricted, or
              no longer exists.
            </p>
          </div>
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
