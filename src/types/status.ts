export type PublicServiceState =
  | "operational"
  | "degraded"
  | "partial_outage"
  | "major_outage"
  | "maintenance"
  | "unknown"
  | "not_configured";

export type OverallSystemState =
  | "operational"
  | "degraded"
  | "partial_outage"
  | "major_outage"
  | "maintenance"
  | "unavailable";

export type IncidentState =
  | "investigating"
  | "identified"
  | "monitoring"
  | "resolved";

export interface PublicServiceCheck {
  id: "application" | "database" | "auth" | "scheduler";
  name: string;
  description: string;
  state: PublicServiceState;
  latencyMs: number | null;
  detail: string;
  technicalNote: string;
  historySupport: "sampled_daily" | "none";
}

export interface HeartbeatDayBucket {
  date: string; // YYYY-MM-DD (UTC)
  status: "operational" | "degraded" | "outage" | "no_data";
  okChecks: number;
  failedChecks: number;
  totalChecks: number;
  avgLatencyMs: number | null;
  uptimePercent: number | null;
}

export interface HeartbeatHistoryItem {
  id: string;
  status: string;
  source: string;
  latencyMs: number | null;
  checkedAt: string;
}

export interface IncidentRecord {
  id: string;
  title: string;
  affectedService: string;
  status: IncidentState;
  startedAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  summary: string;
}

export interface MaintenanceRecord {
  id: string;
  title: string;
  affectedService: string;
  scheduledFor: string;
  endsAt: string | null;
  summary: string;
}

export interface PublicStatusResponse {
  overall: OverallSystemState;
  overallTitle: string;
  overallMessage: string;
  healthyCount: number;
  activeCount: number;
  checkedAt: string;
  snapshotCached: boolean;
  averageLatencyMs: number | null;
  cronSchedule: string;
  scheduleLabel: string;
  nextCronUtc: string;
  services: PublicServiceCheck[];
  localWorkspace: {
    enabled: boolean;
    note: string;
  };
  heartbeat: {
    lastPingAt: string | null;
    lastSuccessfulAt: string | null;
    pingCount: number;
    source: string | null;
    recordedDays: number;
    healthyDays: number;
  };
  dailyBuckets: HeartbeatDayBucket[];
  serviceBuckets: Record<PublicServiceCheck["id"], HeartbeatDayBucket[]>;
  history: HeartbeatHistoryItem[];
  incidentTrackingEnabled: boolean;
  incidents: IncidentRecord[];
  maintenance: MaintenanceRecord[];
}
