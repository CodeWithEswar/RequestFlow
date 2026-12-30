import { EmptyStateArt } from "@/components/shared/empty-state-art";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDuration } from "@/features/dashboard/utils/analytics-calculations";
import { USER_ROLES, type UserRole } from "@/constants/roles";
import type { DashboardAnalyticsResponse } from "@/types/dashboard";

interface WorkflowPerformanceProps {
  role: UserRole;
  analytics: DashboardAnalyticsResponse;
}

export function WorkflowPerformance({
  role,
  analytics,
}: WorkflowPerformanceProps) {
  const isReviewer = role === USER_ROLES.REVIEWER;
  const { outcomes, processing, myDecisions, dateRange } = analytics;
  const approvalPct = outcomes.approvalRate ?? 0;
  const rejectionPct = outcomes.rejectionRate ?? 0;
  const hasAnyMetrics =
    outcomes.decidedTotal > 0 ||
    processing.decisionSampleCount > 0 ||
    processing.pendingCount > 0;

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="pb-3 sm:pb-4">
        <CardTitle className="text-base">Workflow performance</CardTitle>
        <CardDescription>
          Decision outcomes and turnaround ({dateRange.label.toLowerCase()}).
          Cancelled requests are excluded from rates.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        {!hasAnyMetrics ? (
          <div className="flex flex-1 min-h-[200px] flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-4 py-8 text-center">
            <EmptyStateArt artwork="activity" />
            <p className="mt-2 text-sm font-medium text-foreground">
              No decision metrics yet
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
              Approval rates, turnaround time, and pending age appear once
              requests are submitted and reviewed in this range.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
            <div className="flex min-w-0 flex-col justify-between rounded-xl border bg-background p-3.5">
              <p className="text-xs leading-snug text-muted-foreground">
                Approval rate
              </p>
              <p className="mt-1.5 text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">
                {outcomes.approvalRate !== null
                  ? `${outcomes.approvalRate}%`
                  : "—"}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {outcomes.approved} / {outcomes.decidedTotal} decided
              </p>
            </div>

            <div className="flex min-w-0 flex-col justify-between rounded-xl border bg-background p-3.5">
              <p className="text-xs leading-snug text-muted-foreground">
                Rejection rate
              </p>
              <p className="mt-1.5 text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">
                {outcomes.rejectionRate !== null
                  ? `${outcomes.rejectionRate}%`
                  : "—"}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {outcomes.rejected} / {outcomes.decidedTotal} decided
              </p>
            </div>

            <div className="flex min-w-0 flex-col justify-between rounded-xl border bg-background p-3.5">
              <p className="text-xs leading-snug text-muted-foreground">
                Avg. decision time
              </p>
              <p className="mt-1.5 text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">
                {formatDuration(processing.averageDecisionTimeMs)}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {processing.decisionSampleCount > 0
                  ? `${processing.decisionSampleCount} sample${processing.decisionSampleCount === 1 ? "" : "s"}`
                  : "No valid samples"}
              </p>
            </div>

            <div className="flex min-w-0 flex-col justify-between rounded-xl border bg-background p-3.5">
              <p className="text-xs leading-snug text-muted-foreground">
                Oldest pending age
              </p>
              <p className="mt-1.5 text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">
                {formatDuration(processing.oldestPendingAgeMs)}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {processing.pendingCount} awaiting review
              </p>
            </div>
          </div>
        )}

        {/* Footer split bar */}
        <div className="space-y-2 border-t pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-foreground">Decision split</span>
            <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
              {outcomes.decidedTotal} decided · {outcomes.cancelled} cancelled
            </span>
          </div>
          {outcomes.decidedTotal > 0 ? (
            <div
              role="img"
              aria-label={`Approved ${approvalPct} percent, Rejected ${rejectionPct} percent`}
              className="flex h-2 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                style={{
                  width: `${approvalPct}%`,
                  backgroundColor: "var(--status-approved)",
                }}
              />
              <div
                style={{
                  width: `${rejectionPct}%`,
                  backgroundColor: "var(--status-rejected)",
                }}
              />
            </div>
          ) : (
            <div className="h-2 w-full rounded-full bg-muted" />
          )}

          {isReviewer && myDecisions && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-muted-foreground">
                Your decisions ({dateRange.label.toLowerCase()})
              </span>
              <span className="font-mono text-[11px] tabular-nums text-foreground">
                {myDecisions.approved} approved · {myDecisions.rejected}{" "}
                rejected
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
