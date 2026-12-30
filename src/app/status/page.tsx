import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { StatusPageHeader } from "@/components/status/status-page-header";
import { StatusView } from "@/features/status/components/status-view";
import { docs, repository } from "@/components/landing/links";

export const metadata: Metadata = {
  title: "System status",
  description:
    "Availability and operational health of RequestFlow services.",
};

async function Year() {
  await connection();
  return new Date().getFullYear();
}

export default function StatusPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <StatusPageHeader />

      <main id="main-content" tabIndex={-1} className="flex-1">
        <div className="mx-auto w-full max-w-[960px] space-y-6 px-4 py-8 sm:space-y-8 sm:px-6 sm:py-12">
          <header className="space-y-2 text-center">
            <p className="font-mono text-[11px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
              RequestFlow Infrastructure
            </p>
            <h1 className="text-[32px] leading-[1.1] font-semibold tracking-tight text-foreground sm:text-[44px]">
              System status
            </h1>
            <p className="mx-auto max-w-md text-sm text-muted-foreground sm:text-[15px]">
              Availability and operational health of our services.
            </p>
          </header>

          <StatusView />
        </div>
      </main>

      <footer className="border-t py-6 text-xs text-muted-foreground">
        <div className="mx-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <span>
            © <Suspense fallback="RequestFlow"><Year /></Suspense> RequestFlow
          </span>
          <div className="flex items-center gap-4">
            <Link
              href="/status"
              className="text-foreground transition-colors hover:text-foreground"
            >
              System status
            </Link>
            <a
              href={docs}
              className="transition-colors hover:text-foreground"
            >
              Documentation
            </a>
            <a
              href={repository}
              className="transition-colors hover:text-foreground"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
