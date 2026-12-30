import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { REQUEST_STATUSES, type RequestStatus } from "@/constants/request-status";
import { USER_ROLES, type UserRole } from "@/constants/roles";
import { cn } from "@/lib/utils";

interface WorkflowOverviewProps {
  role: UserRole;
  counts: Record<RequestStatus, number>;
}

/**
 * Responsive, interactive branching lifecycle overview matching the authoritative
 * state machine:
 * - Draft -> Submitted -> Approved | Rejected (terminal)
 * - Cancel path available from Draft and Submitted only.
 */
export function WorkflowOverview({ role, counts }: WorkflowOverviewProps) {
  const isReviewer = role === USER_ROLES.REVIEWER;
  const baseHref = isReviewer ? "/review" : "/requests";

  const draftCount = counts[REQUEST_STATUSES.DRAFT];
  const submittedCount = counts[REQUEST_STATUSES.SUBMITTED];
  const approvedCount = counts[REQUEST_STATUSES.APPROVED];
  const rejectedCount = counts[REQUEST_STATUSES.REJECTED];
  const cancelledCount = counts[REQUEST_STATUSES.CANCELLED];

  const draftCard = (
    <div
      className={cn(
        "flex h-full min-h-[76px] items-center justify-between gap-3 rounded-xl border bg-muted/30 p-3.5 transition-colors",
        !isReviewer && "hover:border-muted-foreground/40 hover:bg-muted/50"
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background"
          style={{ color: "var(--status-draft)" }}
        >
          <AppIcon name="drafts" size={17} />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground">Draft</p>
          <p className="text-[11px] text-muted-foreground">
            {isReviewer ? "Creator only" : "Editable before submit"}
          </p>
        </div>
      </div>
      {isReviewer ? (
        <Badge variant="outline" className="shrink-0 text-[11px] text-muted-foreground">
          Private
        </Badge>
      ) : (
        <span
          className={cn(
            "shrink-0 font-mono text-lg font-semibold tabular-nums",
            draftCount > 0 ? "text-foreground" : "text-muted-foreground"
          )}
        >
          {draftCount}
        </span>
      )}
    </div>
  );

  return (
    <Card className="h-full">
      <CardHeader className="pb-3 sm:pb-4">
        <CardTitle className="text-base">Request lifecycle</CardTitle>
        <CardDescription>
          Authoritative state machine transitions with current authorized counts.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        <div
          role="region"
          aria-label="Workflow state machine: Draft transitions to Submitted, which branches to Approved or Rejected. Requests may be Cancelled from Draft or Submitted."
          className="grid grid-cols-1 items-stretch gap-2.5 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-center md:gap-3"
        >
          {/* Stage 1: Draft */}
          {isReviewer ? (
            draftCard
          ) : (
            <Link
              href={`${baseHref}?status=Draft`}
              className="block h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {draftCard}
            </Link>
          )}

          <HugeiconsIcon
            icon={ArrowRight01Icon}
            size={16}
            className="mx-auto shrink-0 rotate-90 text-muted-foreground/70 md:rotate-0"
            aria-hidden="true"
          />

          {/* Stage 2: Submitted */}
          <Link
            href={`${baseHref}?status=Submitted`}
            className="block h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div
              className="flex h-full min-h-[76px] items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors hover:brightness-105"
              style={{
                borderColor:
                  "color-mix(in oklch, var(--status-submitted) 35%, var(--border))",
                backgroundColor:
                  "color-mix(in oklch, var(--status-submitted-bg) 40%, transparent)",
              }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background"
                  style={{ color: "var(--status-submitted)" }}
                >
                  <AppIcon name="submitted" size={17} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">
                    Submitted
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Awaiting review
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "shrink-0 font-mono text-lg font-semibold tabular-nums",
                  submittedCount > 0 ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {submittedCount}
              </span>
            </div>
          </Link>

          <HugeiconsIcon
            icon={ArrowRight01Icon}
            size={16}
            className="mx-auto shrink-0 rotate-90 text-muted-foreground/70 md:rotate-0"
            aria-hidden="true"
          />

          {/* Stage 3: Branching terminal outcomes */}
          <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
            <Link
              href={`${baseHref}?status=Approved`}
              className="block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div
                className="flex min-h-[38px] items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors hover:brightness-105"
                style={{
                  borderColor:
                    "color-mix(in oklch, var(--status-approved) 30%, var(--border))",
                  backgroundColor:
                    "color-mix(in oklch, var(--status-approved-bg) 35%, transparent)",
                }}
              >
                <span
                  className="flex min-w-0 items-center gap-2 truncate text-xs font-medium"
                  style={{ color: "var(--status-approved)" }}
                >
                  <AppIcon name="approved" size={14} className="shrink-0" />
                  <span className="truncate">Approved</span>
                </span>
                <span
                  className={cn(
                    "shrink-0 font-mono text-xs font-semibold tabular-nums",
                    approvedCount > 0 ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {approvedCount}
                </span>
              </div>
            </Link>

            <Link
              href={`${baseHref}?status=Rejected`}
              className="block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div
                className="flex min-h-[38px] items-center justify-between gap-2 rounded-lg border px-3 py-2 transition-colors hover:brightness-105"
                style={{
                  borderColor:
                    "color-mix(in oklch, var(--status-rejected) 30%, var(--border))",
                  backgroundColor:
                    "color-mix(in oklch, var(--status-rejected-bg) 35%, transparent)",
                }}
              >
                <span
                  className="flex min-w-0 items-center gap-2 truncate text-xs font-medium"
                  style={{ color: "var(--status-rejected)" }}
                >
                  <AppIcon name="rejected" size={14} className="shrink-0" />
                  <span className="truncate">Rejected</span>
                </span>
                <span
                  className={cn(
                    "shrink-0 font-mono text-xs font-semibold tabular-nums",
                    rejectedCount > 0 ? "text-foreground" : "text-muted-foreground"
                  )}
                >
                  {rejectedCount}
                </span>
              </div>
            </Link>
          </div>
        </div>

        {/* Cancelled terminal exit footer */}
        <Link
          href={`${baseHref}?status=Cancelled`}
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed bg-muted/20 px-3.5 py-2.5 text-xs text-muted-foreground transition-colors hover:border-muted-foreground/40 hover:bg-muted/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex items-center gap-2">
            <AppIcon name="cancelled" size={14} className="shrink-0" />
            Creators can cancel from Draft or Submitted (terminal).
          </span>
          <Badge
            variant="secondary"
            className="font-mono text-[11px] font-medium tabular-nums"
          >
            {cancelledCount} cancelled
          </Badge>
        </Link>
      </CardContent>
    </Card>
  );
}
