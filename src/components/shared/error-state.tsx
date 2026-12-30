"use client";

import Image from "next/image";
import { Button } from "@/components/ui/button";
import { ILLUSTRATION_ASSETS } from "@/lib/assets";

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Something went wrong",
  description = "We couldn't load the requested information.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex min-h-60 flex-col items-center justify-center rounded-xl border px-6 py-10 text-center"
    >
      <Image
        src={ILLUSTRATION_ASSETS.connectionError}
        alt=""
        aria-hidden="true"
        width={120}
        height={88}
        unoptimized
        className="mb-3 h-20 w-auto select-none"
      />

      <h3 className="font-semibold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        {description}
      </p>

      {onRetry && (
        <Button variant="outline" className="mt-5" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
