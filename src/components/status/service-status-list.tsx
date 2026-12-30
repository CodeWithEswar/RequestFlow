"use client";

import type { PublicServiceCheck } from "@/types/status";
import { ServiceStatusRow } from "./service-status-row";

interface ServiceStatusListProps {
  services: PublicServiceCheck[];
  localWorkspace: {
    enabled: boolean;
    note: string;
  };
}

export function ServiceStatusList({
  services,
  localWorkspace,
}: ServiceStatusListProps) {
  return (
    <section aria-labelledby="service-availability-heading" className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id="service-availability-heading"
          className="text-sm font-semibold tracking-tight text-foreground"
        >
          Service availability
        </h2>
        <span className="text-xs text-muted-foreground">Current status</span>
      </div>

      <div className="overflow-hidden rounded-xl border bg-card divide-y">
        {services.map((service) => (
          <ServiceStatusRow key={service.id} service={service} />
        ))}
      </div>

      <p className="text-[11px] text-muted-foreground">
        Local demo workspace:{" "}
        <span className="font-medium text-foreground">
          {localWorkspace.enabled ? "Enabled (loopback)" : "Disabled on hosted runtime"}
        </span>
        {" — "}
        {localWorkspace.note}
      </p>
    </section>
  );
}
