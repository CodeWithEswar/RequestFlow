"use client";

import type { ReactNode } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { RefreshIcon } from "@hugeicons/core-free-icons";
import { EmptyStateArt } from "@/components/shared/empty-state-art";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  actions?: ReactNode;
}

export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load the requested information.",
  onRetry,
  actions,
}: ErrorStateProps) {
  return (
    <Card
      role="alert"
      className="border-dashed bg-card/60 py-0"
    >
      <CardContent className="flex min-h-60 flex-col items-center justify-center px-5 py-10 text-center sm:px-8 sm:py-12">
        <EmptyStateArt artwork="error" />

        <h3 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
          {title}
        </h3>
        <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-sm">
          {description}
        </p>

        {(onRetry || actions) && (
          <div className="mt-5 flex w-full flex-col items-stretch justify-center gap-2 sm:w-auto sm:flex-row sm:items-center">
            {onRetry && (
              <Button
                type="button"
                variant="default"
                className="min-h-10 gap-2 sm:min-h-9"
                onClick={onRetry}
              >
                <HugeiconsIcon
                  icon={RefreshIcon}
                  size={15}
                  aria-hidden="true"
                />
                Try again
              </Button>
            )}
            {actions}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
