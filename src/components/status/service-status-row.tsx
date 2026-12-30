"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  Clock01Icon,
  Database01Icon,
  SecurityCheckIcon,
  ServerIcon,
} from "@hugeicons/core-free-icons";
import { formatLatencyMs } from "@/lib/status/aggregation";
import { cn } from "@/lib/utils";
import type { PublicServiceCheck } from "@/types/status";
import { SERVICE_STATE_META } from "./status-theme";

const SERVICE_ICONS: Record<PublicServiceCheck["id"], typeof ServerIcon> = {
  application: ServerIcon,
  database: Database01Icon,
  auth: SecurityCheckIcon,
  scheduler: Clock01Icon,
};

export function ServiceStatusRow({ service }: { service: PublicServiceCheck }) {
  const [expanded, setExpanded] = useState(false);
  const meta = SERVICE_STATE_META[service.state];
  const Icon = SERVICE_ICONS[service.id];
  const detailId = `service-detail-${service.id}`;

  return (
    <div className="transition-colors duration-150 motion-reduce:transition-none">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={detailId}
        onClick={() => setExpanded((prev) => !prev)}
        className="flex min-h-[62px] w-full cursor-pointer flex-col gap-2 px-3.5 py-3 text-left transition-colors duration-150 outline-none hover:bg-muted/25 focus-visible:bg-muted/30 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 motion-reduce:transition-none"
      >
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg border bg-muted/40 text-foreground">
            <HugeiconsIcon icon={Icon} size={15} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">{service.name}</p>
            <p className="text-xs text-muted-foreground sm:truncate">
              {service.description}
            </p>
          </div>
        </div>

        <div className="flex w-full shrink-0 items-center justify-between gap-3 pl-[42px] sm:w-auto sm:justify-end sm:gap-4 sm:pl-0">
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums sm:text-xs">
            {formatLatencyMs(service.latencyMs)}
          </span>

          <span className="flex items-center gap-2 sm:gap-3">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap",
                meta.text
              )}
            >
              <span
                className={cn("size-2 shrink-0 rounded-full", meta.dot)}
                aria-hidden="true"
              />
              {meta.label}
            </span>

            <span
              className="inline-flex size-6 items-center justify-center text-muted-foreground"
              aria-hidden="true"
            >
              <HugeiconsIcon
                icon={ArrowDown01Icon}
                size={14}
                className={cn(
                  "transition-transform duration-150 motion-reduce:transition-none",
                  expanded && "rotate-180"
                )}
              />
            </span>
          </span>
        </div>
      </button>

      {expanded && (
        <div
          id={detailId}
          className="border-t bg-muted/20 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground sm:px-5 sm:pl-16"
        >
          <p className="font-medium text-foreground">{service.detail}</p>
          <p className="mt-1">{service.technicalNote}</p>
        </div>
      )}
    </div>
  );
}
