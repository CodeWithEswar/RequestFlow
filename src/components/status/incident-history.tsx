import { cn } from "@/lib/utils";
import type { IncidentRecord, IncidentState } from "@/types/status";
import { StatusEmptyState } from "./status-empty-state";
import { formatTimestampLocal } from "./status-theme";

const INCIDENT_LABEL: Record<IncidentState, string> = {
  investigating: "Investigating",
  identified: "Identified",
  monitoring: "Monitoring",
  resolved: "Resolved",
};

const INCIDENT_COLOR: Record<IncidentState, string> = {
  investigating: "text-[var(--status-rejected)]",
  identified: "text-orange-600 dark:text-orange-400",
  monitoring: "text-amber-600 dark:text-amber-400",
  resolved: "text-[var(--status-approved)]",
};

interface IncidentHistoryProps {
  incidents: IncidentRecord[];
  trackingEnabled: boolean;
}

export function IncidentHistory({
  incidents,
  trackingEnabled,
}: IncidentHistoryProps) {
  return (
    <section aria-labelledby="incident-history-heading" className="space-y-3">
      <h2
        id="incident-history-heading"
        className="text-sm font-semibold tracking-tight text-foreground"
      >
        Incident history
      </h2>

      <div className="overflow-hidden rounded-xl border bg-card">
        {incidents.length === 0 ? (
          <StatusEmptyState
            title={
              trackingEnabled
                ? "No incidents reported during this period."
                : "No incident history available"
            }
            description="Recorded service incidents will appear here."
          />
        ) : (
          <div className="divide-y">
            {incidents.map((incident) => (
              <article key={incident.id} className="space-y-1.5 px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-medium text-foreground">
                    {incident.title}
                  </h3>
                  <span
                    className={cn(
                      "text-xs font-medium",
                      INCIDENT_COLOR[incident.status]
                    )}
                  >
                    {INCIDENT_LABEL[incident.status]}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{incident.summary}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-muted-foreground">
                  <span>{incident.affectedService}</span>
                  <span>Started {formatTimestampLocal(incident.startedAt)}</span>
                  {incident.resolvedAt ? (
                    <span>Resolved {formatTimestampLocal(incident.resolvedAt)}</span>
                  ) : (
                    <span>Updated {formatTimestampLocal(incident.updatedAt)}</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
