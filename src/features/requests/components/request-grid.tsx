"use client";

import Link from "next/link";
import { AppIcon } from "@/components/icons";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { REQUEST_STATUSES } from "@/constants/request-status";
import type { SerializedRequest } from "@/types/request";
import { cn } from "@/lib/utils";

interface RequestGridProps {
  items: SerializedRequest[];
  onEdit: (request: SerializedRequest) => void;
  onSubmit: (request: SerializedRequest) => void;
  onCancel: (request: SerializedRequest) => void;
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function RequestGrid({
  items,
  onEdit,
  onSubmit,
  onCancel,
}: RequestGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {items.map((request) => {
        const isDraft = request.status === REQUEST_STATUSES.DRAFT;
        const isSubmitted = request.status === REQUEST_STATUSES.SUBMITTED;

        return (
          <Card
            key={request.id}
            className="flex min-w-0 flex-col justify-between gap-0 py-0 transition-colors hover:border-muted-foreground/30"
          >
            <CardContent className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="truncate font-mono text-[11px] text-muted-foreground">
                  {request.id}
                </span>
                <StatusBadge status={request.status} />
              </div>

              <div className="space-y-1.5">
                <h3 className="min-w-0 text-base font-semibold">
                  <Link
                    href={`/requests/${encodeURIComponent(request.id)}`}
                    className="line-clamp-1 [overflow-wrap:anywhere] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {request.title}
                  </Link>
                </h3>
                <p className="line-clamp-2 [overflow-wrap:anywhere] text-sm leading-relaxed text-muted-foreground">
                  {request.description}
                </p>
              </div>

              <p className="font-mono text-[11px] text-muted-foreground">
                Updated {formatDate(request.updatedAt)}
              </p>
            </CardContent>

            <CardFooter className="flex flex-wrap items-center justify-end gap-2 border-t px-4 py-3">
              {isDraft && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => onEdit(request)}
                  >
                    <AppIcon name="drafts" size={14} />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="gap-1.5"
                    onClick={() => onSubmit(request)}
                  >
                    <AppIcon name="submitRequest" size={14} />
                    Submit
                  </Button>
                </>
              )}
              {isSubmitted && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-destructive hover:text-destructive"
                  onClick={() => onCancel(request)}
                >
                  <AppIcon name="cancelRequest" size={14} />
                  Cancel
                </Button>
              )}
              <Link
                href={`/requests/${encodeURIComponent(request.id)}`}
                className={cn(
                  buttonVariants({ variant: isDraft ? "ghost" : "outline", size: "sm" })
                )}
              >
                View
              </Link>
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}
