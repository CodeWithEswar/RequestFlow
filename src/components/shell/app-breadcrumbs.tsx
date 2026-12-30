"use client";

import { Fragment } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import type { BreadcrumbItem } from "@/config/navigation.config";
import { cn } from "@/lib/utils";

interface AppBreadcrumbsProps {
  items: BreadcrumbItem[];
}

export function AppBreadcrumbs({ items }: AppBreadcrumbsProps) {
  if (items.length === 0) return null;

  const hasCollapsedMobile = items.length > 2;
  const lastIndex = items.length - 1;

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-sm max-[420px]:[&>li:not(:last-child)]:hidden">
        {items.map((item, index) => {
          const isLast = index === lastIndex;
          const isIntermediate = index > 0 && index < lastIndex;

          return (
            <Fragment key={`${item.label}-${index}`}>
              {index > 0 && (
                <li
                  aria-hidden="true"
                  className={cn(
                    "shrink-0 text-muted-foreground/70",
                    isIntermediate && hasCollapsedMobile && "hidden sm:list-item"
                  )}
                >
                  <HugeiconsIcon icon={ArrowRight01Icon} size={13} />
                </li>
              )}

              <li
                className={cn(
                  "min-w-0",
                  isIntermediate && hasCollapsedMobile && "hidden sm:list-item"
                )}
              >
                {isLast || !item.href ? (
                  <span
                    aria-current={isLast ? "page" : undefined}
                    className={cn(
                      "block truncate",
                      isLast
                        ? "font-medium text-foreground"
                        : "text-muted-foreground"
                    )}
                  >
                    {item.label}
                  </span>
                ) : (
                  <Link
                    href={item.href}
                    className="block truncate rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.label}
                  </Link>
                )}
              </li>

              {index === 0 && hasCollapsedMobile && (
                <li
                  aria-hidden="true"
                  className="shrink-0 text-muted-foreground sm:hidden"
                >
                  <span className="flex items-center gap-1">
                    <HugeiconsIcon
                      icon={ArrowRight01Icon}
                      size={13}
                      className="text-muted-foreground/70"
                    />
                    <span>…</span>
                  </span>
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
