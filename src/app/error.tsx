"use client";

import { ErrorState } from "@/components/shared/error-state";
import { PageContainer } from "@/components/layout/page-container";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-dvh items-center"
    >
      <PageContainer size="compact">
        <ErrorState
          title="Something went wrong"
          description="We couldn't load this page. Please try again."
          onRetry={reset}
        />
      </PageContainer>
    </main>
  );
}
