import type { RequestStatus } from "@/constants/request-status";
import type { UserRole } from "@/constants/roles";
import type { WorkspaceType } from "@/types/workspace";

export const DASHBOARD_RANGES = ["7d", "30d", "90d", "all"] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

export interface DashboardDateRangeInfo {
  key: DashboardRange | "custom";
  label: string;
  start: string | null;
  end: string | null;
  previousStart: string | null;
  previousEnd: string | null;
  bucketInterval: "day" | "week" | "month";
}

export interface DashboardStatusDatum {
  status: RequestStatus;
  count: number;
  percentage: number;
}

export interface DashboardActivityPoint {
  date: string;
  label: string;
  created: number;
  submitted: number;
  approved: number;
  rejected: number;
  cancelled: number;
}

export interface DashboardComparisonMetric {
  current: number;
  previous: number | null;
  delta: number | null;
  percentChange: number | null;
}

export interface DashboardOutcomeMetrics {
  approved: number;
  rejected: number;
  cancelled: number;
  decidedTotal: number;
  approvalRate: number | null;
  rejectionRate: number | null;
}

export interface DashboardProcessingMetrics {
  averageDecisionTimeMs: number | null;
  decisionSampleCount: number;
  pendingCount: number;
  oldestPendingAgeMs: number | null;
  oldestPendingRequestId: string | null;
  oldestPendingTitle: string | null;
}

export interface DashboardComparisonMetrics {
  created: DashboardComparisonMetric;
  submitted: DashboardComparisonMetric;
  decided: DashboardComparisonMetric;
}

export interface DashboardPendingQueueItem {
  id: string;
  title: string;
  creatorName: string;
  creatorAvatarUrl?: string | null;
  submittedAt: string;
  waitingMs: number;
  submissionTimestampSource: "event" | "created_fallback";
}

export interface DashboardRecentRequestItem {
  id: string;
  title: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  creatorName?: string;
}

export interface DashboardDataAvailability {
  hasAnyRequests: boolean;
  hasPeriodEvents: boolean;
  hasDecisionDurations: boolean;
  hasComparisons: boolean;
}

export interface DashboardAnalyticsResponse {
  scope: {
    role: UserRole;
    workspace: WorkspaceType;
  };
  dateRange: DashboardDateRangeInfo;
  /** Current authoritative totals across the user's visible scope. */
  currentTotals: {
    total: number;
    byStatus: Record<RequestStatus, number>;
  };
  /** Distribution of requests created within the selected date range (or all time). */
  statusDistribution: {
    total: number;
    items: DashboardStatusDatum[];
  };
  /** Time-series derived strictly from actual WorkflowEvent timestamps. */
  activitySeries: DashboardActivityPoint[];
  /** Decision outcomes from events occurring inside the selected date range. */
  outcomes: DashboardOutcomeMetrics;
  /** Reviewer-only personal decisions inside the selected date range. */
  myDecisions?: {
    approved: number;
    rejected: number;
    total: number;
  };
  processing: DashboardProcessingMetrics;
  comparisons: DashboardComparisonMetrics | null;
  /** Creator: latest owned requests. Reviewer: latest visible requests. */
  recentRequests: DashboardRecentRequestItem[];
  /** Reviewer: oldest pending Submitted requests (always current, independent of date range). */
  pendingQueue: DashboardPendingQueueItem[];
  dataAvailability: DashboardDataAvailability;
  generatedAt: string;
}
