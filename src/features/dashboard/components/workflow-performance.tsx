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

  return (
    <Card className="h-full">
      <CardHeader className="pb-4">
        <CardTitle className="text-base">Workflow performance</CardTitle>
        <CardDescription>
          Decision outcomes and turnaround ({dateRange.label.toLowerCase()}).
          Cancelled requests are excluded from rates.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border bg-background p-3.5">
            <p className="text-xs text-muted-foreground">Approval rate</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
              {outcomes.approvalRate !== null
                ? `${outcomes.approvalRate}%`
                : "—"}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {outcomes.approved} / {outcomes.decidedTotal} decided
            </p>
          </div>

          <div className="rounded-xl border bg-background p-3.5">
            <p className="text-xs text-muted-foreground">Rejection rate</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
              {outcomes.rejectionRate !== null
                ? `${outcomes.rejectionRate}%`
                : "—"}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {outcomes.rejected} / {outcomes.decidedTotal} decided
            </p>
          </div>

          <div className="rounded-xl border bg-background p-3.5">
            <p className="text-xs text-muted-foreground">Avg. decision time</p>
            <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
              {formatDuration(processing.averageDecisionTimeMs)}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {processing.decisionSampleCount > 0
                ? `${processing.decisionSampleCount} sample${processing.decisionSampleCount === 1 ? "" : "s"}`
                : "No valid samples"}
            </p>
          </div>

          <div className="rounded-xl border bg-background p-3.5">
            <p className="text-xs text-muted-foreground">
              Oldest pending age
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">
              {formatDuration(processing.oldestPendingAgeMs)}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {processing.pendingCount} awaiting review
            </p>
          </div>
        </div>

        {/* Outcome split bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-foreground">
              Decision split
            </span>
            <span className="font-mono tabular-nums text-muted-foreground">
              {outcomes.decidedTotal} decided · {outcomes.cancelled} cancelled
            </span>
          </div>
          {outcomes.decidedTotal > 0 ? (
            <div
              role="img"
              aria-label={`Approved ${approvalPct} percent, Rejected ${rejectionPct} percent`}
              className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                style={{
                  width: `${approvalPct}%`,
                  backgroundColor: "#16a34a",
                }}
              />
              <div
                style={{
                  width: `${rejectionPct}%`,
                  backgroundColor: "#dc2626",
                }}
              />
            </div>
          ) : (
            <div className="h-2.5 w-full rounded-full bg-muted" />
          )}
        </div>

        {isReviewer && myDecisions && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3.5 py-2.5 text-xs">
            <span className="font-medium text-foreground">
              Your personal decisions ({dateRange.label.toLowerCase()})
            </span>
            <span className="font-mono tabular-nums text-muted-foreground">
              {myDecisions.approved} approved · {myDecisions.rejected} rejected
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
