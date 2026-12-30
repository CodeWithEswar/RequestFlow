"use client";

import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, Clock01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { REQUEST_STATUSES } from "@/constants/request-status";
import type { SerializedRequest } from "@/types/request";

interface RequestGridProps {
  items: SerializedRequest[];
  onEdit: (request: SerializedRequest) => void;
  onSubmit: (request: SerializedRequest) => void;
  onCancel: (request: SerializedRequest) => void;
}

const updatedDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function RequestGrid({
  items,
  onEdit,
  onSubmit,
  onCancel,
}: RequestGridProps) {
  return (
    <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2 @2xl:gap-4 @min-[60rem]:grid-cols-3">
      {items.map((request) => {
        const href = `/requests/${encodeURIComponent(request.id)}`;
        const isDraft = request.status === REQUEST_STATUSES.DRAFT;
        const isSubmitted = request.status === REQUEST_STATUSES.SUBMITTED;

        return (
          <Card
            key={request.id}
            size="sm"
            className="@container/request min-w-0 gap-0 py-0 transition-shadow hover:ring-foreground/20"
          >
            <CardContent className="flex-1 p-4 @sm/request:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <StatusBadge status={request.status} />
                <time
                  dateTime={request.updatedAt}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground"
                >
                  <HugeiconsIcon icon={Clock01Icon} size={14} aria-hidden="true" />
                  <span>
                    <span className="sr-only @[21rem]/request:not-sr-only">Updated </span>
                    {updatedDate.format(new Date(request.updatedAt))}
                  </span>
                </time>
              </div>

              <h2 className="text-base leading-snug font-semibold tracking-tight @sm/request:text-lg">
                <Link
                  href={href}
                  className="line-clamp-2 rounded-sm [overflow-wrap:anywhere] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {request.title}
                </Link>
              </h2>
              <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
                {request.description}
              </p>
            </CardContent>

            <CardFooter className="gap-2 border-t bg-muted/25 px-3 py-2.5 [--card-spacing:--spacing(2.5)] @sm/request:px-4">
              <Link
                href={href}
                aria-label={`View details for ${request.title}`}
                className={buttonVariants({
                  variant: "ghost",
                  className: "mr-auto gap-1 rounded-lg px-1 text-[13px] text-muted-foreground hover:text-foreground",
                })}
              >
                <span><span className="hidden @[21rem]/request:inline">View </span>Details</span>
                <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" />
              </Link>
              {isDraft && (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-1.5 rounded-lg px-2.5 text-[13px]"
                    onClick={() => onEdit(request)}
                  >
                    <AppIcon name="drafts" size={14} />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    className="gap-1.5 rounded-lg px-2.5 text-[13px]"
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
                  className="gap-1.5 rounded-lg px-2.5 text-[13px] text-destructive hover:text-destructive"
                  onClick={() => onCancel(request)}
                >
                  <AppIcon name="cancelRequest" size={14} />
                  Cancel
                </Button>
              )}
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}
