import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { REQUEST_STATUSES, type RequestStatus } from "@/constants/request-status";
import { USER_ROLES, type UserRole } from "@/constants/roles";

interface WorkflowOverviewProps {
  role: UserRole;
  counts: Record<RequestStatus, number>;
}

/**
 * Branching lifecycle overview matching the authoritative Phase 06 state machine:
 * - Draft -> Submitted -> Approved | Rejected (terminal)
 * - Cancel path available from Draft and Submitted only (never implies Rejected passes through Approved).
 */
export function WorkflowOverview({ role, counts }: WorkflowOverviewProps) {
  const isReviewer = role === USER_ROLES.REVIEWER;

  return (
    <Card className="h-full">
      <CardHeader className="pb-4">
        <CardTitle className="text-base">Request lifecycle</CardTitle>
        <CardDescription>
          Authoritative state machine transitions with current authorized counts.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          role="img"
          aria-label="Workflow state machine: Draft transitions to Submitted, which branches to Approved or Rejected. Requests may be Cancelled from Draft or Submitted."
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          {/* Draft node (hidden count for Reviewers to avoid exposing private drafts) */}
          <div className="flex flex-1 items-center gap-2.5 rounded-xl border bg-muted/30 p-3">
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background"
              style={{ color: "var(--status-draft)" }}
            >
              <AppIcon name="drafts" size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold">Draft</p>
              <p className="font-mono text-sm font-semibold tabular-nums">
                {isReviewer ? "Private" : counts[REQUEST_STATUSES.DRAFT]}
              </p>
            </div>
          </div>

          <HugeiconsIcon
            icon={ArrowRight01Icon}
            size={16}
            className="hidden shrink-0 text-muted-foreground sm:block"
            aria-hidden="true"
          />

          {/* Submitted node */}
          <div className="flex flex-1 items-center gap-2.5 rounded-xl border p-3" style={{ borderColor: "color-mix(in oklch, var(--status-submitted) 35%, var(--border))", backgroundColor: "color-mix(in oklch, var(--status-submitted-bg) 45%, transparent)" }}>
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background"
              style={{ color: "var(--status-submitted)" }}
            >
              <AppIcon name="submitted" size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold">Submitted</p>
              <p className="font-mono text-sm font-semibold tabular-nums">
                {counts[REQUEST_STATUSES.SUBMITTED]}
              </p>
            </div>
          </div>

          <HugeiconsIcon
            icon={ArrowRight01Icon}
            size={16}
            className="hidden shrink-0 text-muted-foreground sm:block"
            aria-hidden="true"
          />

          {/* Branching terminal outcomes: Approved | Rejected */}
          <div className="flex flex-1 flex-col gap-2">
            <div className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2" style={{ backgroundColor: "color-mix(in oklch, var(--status-approved-bg) 40%, transparent)" }}>
              <span className="flex items-center gap-2 text-xs font-medium" style={{ color: "var(--status-approved)" }}>
                <AppIcon name="approved" size={14} />
                Approved
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums">
                {counts[REQUEST_STATUSES.APPROVED]}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2" style={{ backgroundColor: "color-mix(in oklch, var(--status-rejected-bg) 40%, transparent)" }}>
              <span className="flex items-center gap-2 text-xs font-medium" style={{ color: "var(--status-rejected)" }}>
                <AppIcon name="rejected" size={14} />
                Rejected
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums">
                {counts[REQUEST_STATUSES.REJECTED]}
              </span>
            </div>
          </div>
        </div>

        {/* Cancelled exit note */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <AppIcon name="cancelled" size={14} />
            Creators can cancel from Draft or Submitted (terminal).
          </span>
          <span className="font-mono font-semibold tabular-nums text-foreground">
            {counts[REQUEST_STATUSES.CANCELLED]} cancelled
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
