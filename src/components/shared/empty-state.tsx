import type { ReactNode } from "react";
import Image from "next/image";
import { ILLUSTRATION_ASSETS } from "@/lib/assets";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: ReactNode;
  illustration?: string;
  action?: ReactNode;
}

export function EmptyState({
  title,
  description,
  icon,
  illustration = ILLUSTRATION_ASSETS.emptyRequests,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex min-h-60 flex-col items-center justify-center rounded-xl border border-dashed bg-card/40 px-6 py-10 text-center">
      {icon ? (
        <div
          aria-hidden="true"
          className="mb-4 flex size-14 items-center justify-center rounded-2xl border bg-muted"
        >
          {icon}
        </div>
      ) : (
        <Image
          src={illustration}
          alt=""
          aria-hidden="true"
          width={120}
          height={88}
          unoptimized
          className="mb-3 h-20 w-auto select-none"
        />
      )}

      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
