import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { AppIcon, type AppIconName } from "@/components/icons";
import { EmptyStateArt } from "@/components/shared/empty-state-art";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { REQUEST_STATUSES } from "@/constants/request-status";
import { USER_ROLES, type UserRole } from "@/constants/roles";
import { formatDuration } from "@/features/dashboard/utils/analytics-calculations";
import type { DashboardAnalyticsResponse } from "@/types/dashboard";

interface ActionItem {
  id: string;
  title: string;
  description: string;
  href: string;
  icon: AppIconName;
  badge?: string;
}

interface DashboardActionCenterProps {
  role: UserRole;
  analytics: DashboardAnalyticsResponse;
}

function buildActions(
  role: UserRole,
  analytics: DashboardAnalyticsResponse
): ActionItem[] {
  const actions: ActionItem[] = [];

  if (role === USER_ROLES.CREATOR) {
    const drafts = analytics.currentTotals.byStatus[REQUEST_STATUSES.DRAFT];
    const submitted =
      analytics.currentTotals.byStatus[REQUEST_STATUSES.SUBMITTED];
    const approved =
      analytics.currentTotals.byStatus[REQUEST_STATUSES.APPROVED];

    if (analytics.currentTotals.total === 0) {
      actions.push({
        id: "create-first",
        title: "Create your first request",
        description: "Save a draft and submit it whenever you're ready.",
        href: "/requests/new",
        icon: "createRequest",
      });
    } else if (drafts > 0) {
      actions.push({
        id: "complete-drafts",
        title: "Complete your drafts",
        description: `${drafts} draft${drafts === 1 ? "" : "s"} awaiting submission.`,
        href: "/requests?status=Draft",
        icon: "drafts",
        badge: String(drafts),
      });
    }

    if (submitted > 0) {
      actions.push({
        id: "track-submitted",
        title: "Track submitted requests",
        description: `${submitted} request${submitted === 1 ? "" : "s"} awaiting reviewer decision.`,
        href: "/requests?status=Submitted",
        icon: "submitted",
        badge: String(submitted),
      });
    }

    if (approved > 0) {
      actions.push({
        id: "view-approved",
        title: "View approved requests",
        description: `${approved} request${approved === 1 ? "" : "s"} resolved successfully.`,
        href: "/requests?status=Approved",
        icon: "approved",
        badge: String(approved),
      });
    }

    actions.push({
      id: "new-request",
      title: "Start a new request",
      description: "Submit equipment, access, or approval workflows.",
      href: "/requests/new",
      icon: "createRequest",
    });

    return actions.slice(0, 4);
  }

  // Reviewer deterministic actions
  const pending = analytics.processing.pendingCount;
  const approved = analytics.currentTotals.byStatus[REQUEST_STATUSES.APPROVED];
  const rejected = analytics.currentTotals.byStatus[REQUEST_STATUSES.REJECTED];

  if (pending > 0) {
    actions.push({
      id: "open-queue",
      title: "Review pending submissions",
      description: `${pending} request${pending === 1 ? "" : "s"} waiting for a decision.`,
      href: "/review?status=Submitted",
      icon: "reviewQueue",
      badge: String(pending),
    });
  }

  if (analytics.processing.oldestPendingRequestId) {
    actions.push({
      id: "oldest-pending",
      title: "Open oldest pending request",
      description: analytics.processing.oldestPendingTitle
        ? `${analytics.processing.oldestPendingTitle} · waiting ${formatDuration(analytics.processing.oldestPendingAgeMs)}`
        : `Waiting ${formatDuration(analytics.processing.oldestPendingAgeMs)}.`,
      href: `/review/${encodeURIComponent(analytics.processing.oldestPendingRequestId)}`,
      icon: "submitted",
    });
  }

  if (approved > 0) {
    actions.push({
      id: "approved-history",
      title: "Browse approved history",
      description: `${approved} visible approved request${approved === 1 ? "" : "s"}.`,
      href: "/review?status=Approved",
      icon: "approved",
      badge: String(approved),
    });
  }

  if (rejected > 0) {
    actions.push({
      id: "rejected-history",
      title: "Browse rejected history",
      description: `${rejected} visible rejected request${rejected === 1 ? "" : "s"}.`,
      href: "/review?status=Rejected",
      icon: "rejected",
      badge: String(rejected),
    });
  }

  return actions.slice(0, 4);
}

export function DashboardActionCenter({
  role,
  analytics,
}: DashboardActionCenterProps) {
  const actions = buildActions(role, analytics);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="pb-3 sm:pb-4">
        <CardTitle className="text-base">Action center</CardTitle>
        <CardDescription>
          Recommended next steps based on live workspace state.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-2">
        {actions.length === 0 ? (
          <div className="flex flex-1 min-h-[200px] flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-4 py-8 text-center">
            <EmptyStateArt artwork="review" />
            <p className="mt-2 text-sm font-medium text-foreground">
              All caught up
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
              No pending actions require your attention right now.
            </p>
          </div>
        ) : (
          <>
            {actions.map((action) => (
              <Link
                key={action.id}
                href={action.href}
                className="group flex items-center justify-between gap-3 rounded-xl border bg-background px-3.5 py-3 transition-colors hover:border-muted-foreground/40 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-muted text-foreground"
                  >
                    <AppIcon name={action.icon} size={16} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium leading-snug text-foreground">
                      {action.title}
                    </span>
                    <span className="block text-xs leading-snug text-muted-foreground">
                      {action.description}
                    </span>
                  </span>
                </span>

                <span className="flex shrink-0 items-center gap-2">
                  {action.badge && (
                    <Badge
                      variant="secondary"
                      className="px-1.5 py-0.5 font-mono text-[11px] tabular-nums"
                    >
                      {action.badge}
                    </Badge>
                  )}
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    size={15}
                    className="text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ))}

            <p className="mt-auto border-t pt-3 text-xs text-muted-foreground">
              Showing{" "}
              <span className="font-mono font-medium tabular-nums text-foreground">
                {actions.length}
              </span>{" "}
              prioritized {actions.length === 1 ? "action" : "actions"} for your
              role.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
