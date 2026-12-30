"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Copy01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import { PageContainer } from "@/components/layout";
import { StatusBadge } from "@/components/shared/status-badge";
import { ErrorState } from "@/components/shared/error-state";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { WorkflowStepper } from "@/components/workflow/workflow-stepper";
import { WorkflowTimeline } from "@/components/workflow/workflow-timeline";
import { WorkflowActionConfirmDialog } from "@/components/workflow/workflow-action-confirm-dialog";
import {
  useApproveRequest,
  useRejectRequest,
  useRequest,
  useRequestHistory,
} from "@/features/requests/hooks/use-requests";
import { useReviewQueue } from "@/features/review/hooks/use-review";
import { formatDuration } from "@/features/dashboard/utils/analytics-calculations";
import { UserAvatar } from "@/components/shared/user-avatar";
import { CreatorProfileDialog } from "@/features/review/components/creator-profile-dialog";
import { isApiClientError } from "@/lib/api/api-error";
import { REQUEST_STATUSES } from "@/constants/request-status";
import {
  WORKFLOW_ACTIONS,
  type WorkflowAction,
} from "@/constants/workflow-actions";
import { cn } from "@/lib/utils";

interface ReviewStudioViewProps {
  requestId: string;
}

function formatDateTime(iso: string | undefined) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function ReviewStudioView({ requestId }: ReviewStudioViewProps) {
  const requestQuery = useRequest(requestId);
  const historyQuery = useRequestHistory(requestId);
  const pendingQueueQuery = useReviewQueue({
    status: "Submitted",
    sort: "oldestSubmitted",
    pageSize: 5,
  });

  const approveMutation = useApproveRequest();
  const rejectMutation = useRejectRequest();

  const [copied, setCopied] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<WorkflowAction | null>(
    null
  );
  const [completedDecision, setCompletedDecision] = useState<{
    outcome: "Approved" | "Rejected";
    at: string;
  } | null>(null);

  const isActionPending = approveMutation.isPending || rejectMutation.isPending;

  async function handleCopyId(id: string) {
    try {
      await navigator.clipboard.writeText(id);
      setCopied(true);
      toast.success("Request ID copied", { description: id });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Unable to copy ID");
    }
  }

  async function handleConfirmDecision() {
    if (!confirmAction || !requestQuery.data || isActionPending) return;
    const req = requestQuery.data;

    try {
      if (confirmAction === WORKFLOW_ACTIONS.APPROVE) {
        const result = await approveMutation.mutateAsync(req.id);
        setCompletedDecision({
          outcome: "Approved",
          at: result.request.updatedAt,
        });
        toast.success("Request approved", {
          description: `"${req.title}" has been resolved as Approved.`,
        });
      } else if (confirmAction === WORKFLOW_ACTIONS.REJECT) {
        const result = await rejectMutation.mutateAsync(req.id);
        setCompletedDecision({
          outcome: "Rejected",
          at: result.request.updatedAt,
        });
        toast.success("Request rejected", {
          description: `"${req.title}" has been resolved as Rejected.`,
        });
      }
      setConfirmAction(null);
    } catch (error) {
      if (isApiClientError(error) && error.isConflict) {
        toast.error("This request has already been resolved", {
          description: "The latest authoritative status is now displayed.",
        });
      } else {
        toast.error("Decision failed", {
          description: isApiClientError(error)
            ? error.message
            : "Unable to record your decision right now.",
        });
      }
      setConfirmAction(null);
    }
  }

  if (requestQuery.isPending) {
    return (
      <PageContainer className="space-y-6">
        <Skeleton className="h-24 w-full rounded-xl motion-reduce:animate-none" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-xl lg:col-span-2 motion-reduce:animate-none" />
          <Skeleton className="h-72 rounded-xl motion-reduce:animate-none" />
        </div>
      </PageContainer>
    );
  }

  if (requestQuery.isError || !requestQuery.data) {
    return (
      <PageContainer className="space-y-6">
        <ErrorState
          title="Unable to load request"
          description={
            isApiClientError(requestQuery.error) &&
            requestQuery.error.status === 404
              ? "This request does not exist or is not visible in your review scope."
              : "We couldn't load this request right now. Please try again."
          }
          onRetry={() => {
            void requestQuery.refetch();
          }}
        />
        <div className="text-center">
          <Link
            href="/review"
            className={cn(buttonVariants({ variant: "outline", className: "gap-2" }))}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={15} aria-hidden="true" />
            Back to review queue
          </Link>
        </div>
      </PageContainer>
    );
  }

  const request = requestQuery.data;
  const events = historyQuery.data?.events ?? [];
  const timelineEvents = events.map((event) => ({
    id: event.id,
    fromStatus: event.fromStatus,
    toStatus: event.toStatus,
    actorId: event.actor.id,
    actorName: event.actor.name,
    actorAvatarUrl: event.actor.avatarUrl ?? null,
    occurredAt: event.occurredAt,
  }));

  const eligibleSet = new Set(
    request.eligibleActions.filter((a) => a.allowed).map((a) => a.action)
  );
  const canApprove = eligibleSet.has(WORKFLOW_ACTIONS.APPROVE);
  const canReject = eligibleSet.has(WORKFLOW_ACTIONS.REJECT);

  const submittedEvent = [...events]
    .reverse()
    .find((e) => e.toStatus === REQUEST_STATUSES.SUBMITTED);
  const decisionEvent = [...events]
    .reverse()
    .find(
      (e) =>
        e.toStatus === REQUEST_STATUSES.APPROVED ||
        e.toStatus === REQUEST_STATUSES.REJECTED
    );

  const nextPendingItem = pendingQueueQuery.data?.items.find(
    (item) => item.id !== request.id
  );

  const turnaroundMs =
    submittedEvent && decisionEvent
      ? Math.max(
          0,
          new Date(decisionEvent.occurredAt).getTime() -
            new Date(submittedEvent.occurredAt).getTime()
        )
      : null;

  return (
    <PageContainer className="space-y-6">
      {/* Review completion banner (only shown right after confirming a decision) */}
      {completedDecision && (
        <div
          role="status"
          className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border bg-muted"
              style={{
                color:
                  completedDecision.outcome === "Approved"
                    ? "var(--status-approved)"
                    : "var(--status-rejected)",
              }}
            >
              <AppIcon
                name={
                  completedDecision.outcome === "Approved"
                    ? "approved"
                    : "rejected"
                }
                size={20}
              />
            </span>
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-semibold text-foreground">
                Decision recorded: {completedDecision.outcome}
              </p>
              <p className="text-xs text-muted-foreground">
                <span className="font-mono">{request.id}</span> ·{" "}
                {formatDateTime(completedDecision.at)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/review"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Back to queue
            </Link>
            {nextPendingItem && (
              <Link
                href={`/review/${encodeURIComponent(nextPendingItem.id)}`}
                className={cn(buttonVariants({ size: "sm", className: "gap-1.5" }))}
              >
                Review next pending
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={14}
                  aria-hidden="true"
                />
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <header className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/review"
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                size={13}
                aria-hidden="true"
              />
              Review queue
            </Link>
            <span aria-hidden="true" className="text-muted-foreground/50">
              /
            </span>
            <button
              type="button"
              onClick={() => void handleCopyId(request.id)}
              aria-label={`Copy request ID ${request.id}`}
              className="inline-flex items-center gap-1.5 rounded-md border bg-muted/50 px-2 py-0.5 font-mono text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>{request.id}</span>
              <HugeiconsIcon
                icon={copied ? Tick02Icon : Copy01Icon}
                size={12}
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="min-w-0 break-words text-2xl font-semibold tracking-tight sm:text-3xl">
              {request.title}
            </h1>
            <StatusBadge status={request.status} />
          </div>

          <p className="text-xs text-muted-foreground">
            Submitted by <span className="font-medium text-foreground">{request.creator.name}</span>
            {submittedEvent && ` · ${formatDateTime(submittedEvent.occurredAt)}`}
          </p>
        </div>
      </header>

      {/* Main two-column Review Studio layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Primary column: Description & Activity history */}
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Request description</CardTitle>
              <CardDescription>
                Review details provided by {request.creator.name} (read-only).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-relaxed text-foreground">
                {request.description}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Workflow history</CardTitle>
              <CardDescription>
                Recorded status transitions and actors for this request.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {historyQuery.isPending ? (
                <div className="space-y-4">
                  <Skeleton className="h-14 w-full rounded-lg motion-reduce:animate-none" />
                  <Skeleton className="h-14 w-full rounded-lg motion-reduce:animate-none" />
                </div>
              ) : historyQuery.isError ? (
                <ErrorState
                  title="History unavailable"
                  description="Unable to load workflow events right now."
                  onRetry={() => {
                    void historyQuery.refetch();
                  }}
                />
              ) : (
                <WorkflowTimeline events={timelineEvents} />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Secondary column: Decision Panel, Creator Info, Workflow Progress, Metadata */}
        <div className="min-w-0 space-y-6">
          {/* Decision panel */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Decision panel</CardTitle>
              <CardDescription>
                {canApprove || canReject
                  ? "Choose an outcome for this submitted request."
                  : "This request has no pending Reviewer actions."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {canApprove || canReject ? (
                <>
                  {canApprove && (
                    <Button
                      type="button"
                      className="min-h-11 w-full gap-2"
                      disabled={isActionPending}
                      onClick={() => setConfirmAction(WORKFLOW_ACTIONS.APPROVE)}
                    >
                      <AppIcon name="approveRequest" size={16} />
                      Approve request
                    </Button>
                  )}
                  {canReject && (
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 w-full gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      disabled={isActionPending}
                      onClick={() => setConfirmAction(WORKFLOW_ACTIONS.REJECT)}
                    >
                      <AppIcon name="rejectRequest" size={16} />
                      Reject request
                    </Button>
                  )}
                  <p className="pt-1 text-[11px] leading-relaxed text-muted-foreground">
                    Decisions are final under the current workflow policy and
                    recorded atomically in the audit history.
                  </p>
                </>
              ) : (
                <div className="space-y-2 rounded-lg border bg-muted/30 p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Recorded status</span>
                    <StatusBadge status={request.status} />
                  </div>
                  {decisionEvent && (
                    <p className="text-muted-foreground">
                      Resolved by{" "}
                      <span className="font-medium text-foreground">
                        {decisionEvent.actor.name}
                      </span>{" "}
                      on {formatDateTime(decisionEvent.occurredAt)}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Creator card (clickable profile dialog) */}
          <Card size="sm" className="rounded-xl py-0">
            <CardHeader className="pb-2 pt-4">
              <CardTitle className="text-sm font-semibold">Creator</CardTitle>
            </CardHeader>
            <CardContent className="p-2 pt-0">
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                aria-label={`View profile for ${request.creator.name}`}
                className="group flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <UserAvatar
                    name={request.creator.name}
                    avatarUrl={request.creator.avatarUrl}
                    size="lg"
                    className="size-10 text-sm"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-foreground group-hover:underline">
                      {request.creator.name}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {request.creator.role} · View profile
                    </span>
                  </span>
                </span>
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={16}
                  className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </button>
            </CardContent>
          </Card>

          {/* Workflow progress */}
          {/* Workflow progress & metadata */}
          <Card size="sm" className="gap-4 rounded-xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <AppIcon
                  name="workflowHistory"
                  size={16}
                  className="text-muted-foreground"
                />
                Workflow progress
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <WorkflowStepper
                status={request.status}
                history={timelineEvents}
                compact
              />
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2.5 border-t pt-3.5 text-[13px]">
                <dt className="text-muted-foreground">Creator</dt>
                <dd className="flex min-w-0 items-center justify-end gap-2 font-medium">
                  <UserAvatar
                    name={request.creator.name}
                    avatarUrl={request.creator.avatarUrl}
                    size="sm"
                  />
                  <span className="truncate">{request.creator.name}</span>
                </dd>
                <dt className="text-muted-foreground">Created</dt>
                <dd className="text-right tabular-nums">
                  <time dateTime={request.createdAt}>
                    {formatDateTime(request.createdAt)}
                  </time>
                </dd>
                {submittedEvent && (
                  <>
                    <dt className="text-muted-foreground">Submitted</dt>
                    <dd className="text-right tabular-nums">
                      <time dateTime={submittedEvent.occurredAt}>
                        {formatDateTime(submittedEvent.occurredAt)}
                      </time>
                    </dd>
                  </>
                )}
                {decisionEvent && (
                  <>
                    <dt className="text-muted-foreground">Resolved</dt>
                    <dd className="text-right tabular-nums">
                      <time dateTime={decisionEvent.occurredAt}>
                        {formatDateTime(decisionEvent.occurredAt)}
                      </time>
                    </dd>
                    <dt className="text-muted-foreground">Decided by</dt>
                    <dd className="flex min-w-0 items-center justify-end gap-2 font-medium">
                      <UserAvatar
                        name={decisionEvent.actor.name}
                        avatarUrl={decisionEvent.actor.avatarUrl}
                        size="sm"
                      />
                      <span className="truncate">
                        {decisionEvent.actor.name}
                      </span>
                    </dd>
                  </>
                )}
                {turnaroundMs !== null && (
                  <>
                    <dt className="text-muted-foreground">Turnaround</dt>
                    <dd className="text-right font-mono text-xs tabular-nums text-foreground">
                      {formatDuration(turnaroundMs)}
                    </dd>
                  </>
                )}
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>

      <CreatorProfileDialog
        creatorId={request.creator.id}
        initialCreator={request.creator}
        open={profileOpen}
        onOpenChange={setProfileOpen}
      />

      <WorkflowActionConfirmDialog
        action={confirmAction}
        open={Boolean(confirmAction)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isActionPending) setConfirmAction(null);
        }}
        isPending={isActionPending}
        onConfirm={() => {
          void handleConfirmDecision();
        }}
      />
    </PageContainer>
  );
}
