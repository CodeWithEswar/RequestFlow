import type { MaintenanceRecord } from "@/types/status";
import { formatTimestampLocal, formatTimestampUtc } from "./status-theme";

interface ScheduledMonitoringProps {
  cronSchedule: string;
  scheduleLabel: string;
  lastExecutionAt: string | null;
  lastSuccessfulAt: string | null;
  nextCronUtc: string;
  maintenance: MaintenanceRecord[];
}

export function ScheduledMonitoring({
  cronSchedule,
  scheduleLabel,
  lastExecutionAt,
  lastSuccessfulAt,
  nextCronUtc,
  maintenance,
}: ScheduledMonitoringProps) {
  return (
    <section aria-labelledby="scheduled-monitoring-heading" className="space-y-3">
      <h2
        id="scheduled-monitoring-heading"
        className="text-sm font-semibold tracking-tight text-foreground"
      >
        Scheduled monitoring
      </h2>

      <div className="overflow-hidden rounded-xl border bg-card">
        <dl className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <div className="space-y-2.5 px-4 py-4 text-xs sm:px-5">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Frequency</dt>
              <dd className="font-medium text-foreground">{scheduleLabel}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Cron expression</dt>
              <dd className="font-mono text-foreground">{cronSchedule}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Next execution</dt>
              <dd className="font-mono text-foreground tabular-nums">
                {formatTimestampUtc(nextCronUtc)}
              </dd>
            </div>
          </div>

          <div className="space-y-2.5 border-t px-4 py-4 text-xs sm:border-t-0 sm:px-5">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Last execution</dt>
              <dd className="font-mono text-foreground tabular-nums">
                {formatTimestampLocal(lastExecutionAt)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Last successful</dt>
              <dd className="font-mono text-foreground tabular-nums">
                {formatTimestampLocal(lastSuccessfulAt)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Scheduled maintenance</dt>
              <dd className="text-foreground">
                {maintenance.length === 0 ? "None scheduled" : `${maintenance.length} active`}
              </dd>
            </div>
          </div>
        </dl>

        {maintenance.length > 0 && (
          <div className="divide-y border-t">
            {maintenance.map((item) => (
              <div key={item.id} className="space-y-1 px-4 py-3 text-xs sm:px-5">
                <p className="font-medium text-foreground">{item.title}</p>
                <p className="text-muted-foreground">{item.summary}</p>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {item.affectedService} · {formatTimestampUtc(item.scheduledFor)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
