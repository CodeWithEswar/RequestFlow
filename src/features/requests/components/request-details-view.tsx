"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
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
import { EditRequestDrawer } from "@/features/requests/components/edit-request-drawer";
import {
  useCancelRequest,
  useRequest,
  useRequestHistory,
  useSubmitRequest,
} from "@/features/requests/hooks/use-requests";
import { isApiClientError } from "@/lib/api/api-error";
import { REQUEST_STATUSES } from "@/constants/request-status";
import { USER_ROLES, type UserRole } from "@/constants/roles";
import {
  WORKFLOW_ACTIONS,
  type WorkflowAction,
} from "@/constants/workflow-actions";
import { cn } from "@/lib/utils";

interface RequestDetailsViewProps {
  requestId: string;
  role: UserRole;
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

export function RequestDetailsView({
  requestId,
  role,
}: RequestDetailsViewProps) {
  const requestQuery = useRequest(requestId);
  const historyQuery = useRequestHistory(requestId);
  const submitMutation = useSubmitRequest();
  const cancelMutation = useCancelRequest();

  const [copied, setCopied] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<WorkflowAction | null>(
    null
  );

  const isActionPending = submitMutation.isPending || cancelMutation.isPending;
  const backHref = role === USER_ROLES.REVIEWER ? "/review" : "/requests";
  const backLabel =
    role === USER_ROLES.REVIEWER ? "Review queue" : "My requests";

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

  async function handleConfirm() {
    if (!confirmAction || !requestQuery.data || isActionPending) return;
    const req = requestQuery.data;
    try {
      if (confirmAction === WORKFLOW_ACTIONS.SUBMIT) {
        await submitMutation.mutateAsync(req.id);
        toast.success("Request submitted", {
          description: `"${req.title}" is now awaiting reviewer decision.`,
        });
      } else if (confirmAction === WORKFLOW_ACTIONS.CANCEL) {
        await cancelMutation.mutateAsync(req.id);
        toast.success("Request cancelled", {
          description: `"${req.title}" has been withdrawn from the workflow.`,
        });
      }
      setConfirmAction(null);
    } catch (error) {
      toast.error("Action failed", {
        description: isApiClientError(error)
          ? error.message
          : "Unable to complete the workflow action.",
      });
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
              ? "This request does not exist or you do not have permission to view it."
              : "We couldn't load this request right now. Please try again."
          }
          onRetry={() => {
            void requestQuery.refetch();
          }}
        />
        <div className="text-center">
          <Link
            href={backHref}
            className={cn(buttonVariants({ variant: "outline", className: "gap-2" }))}
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={15} aria-hidden="true" />
            Back to {backLabel}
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
    occurredAt: event.occurredAt,
  }));

  const isCreator = role === USER_ROLES.CREATOR;
  const eligibleSet = new Set(
    request.eligibleActions.filter((a) => a.allowed).map((a) => a.action)
  );
  const canEdit = isCreator && request.status === REQUEST_STATUSES.DRAFT;
  const canSubmit = isCreator && eligibleSet.has(WORKFLOW_ACTIONS.SUBMIT);
  const canCancel = isCreator && eligibleSet.has(WORKFLOW_ACTIONS.CANCEL);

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

  return (
    <PageContainer className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={backHref}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                size={13}
                aria-hidden="true"
              />
              {backLabel}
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
            Created {formatDateTime(request.createdAt)} · Last updated{" "}
            {formatDateTime(request.updatedAt)}
          </p>
        </div>

        {/* Authoritative Creator workflow actions */}
        {(canEdit || canSubmit || canCancel) && (
          <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
            {canEdit && (
              <Button
                type="button"
                variant="outline"
                className="min-h-10 gap-1.5 sm:min-h-9"
                disabled={isActionPending}
                onClick={() => setEditOpen(true)}
              >
                <AppIcon name="drafts" size={15} />
                Edit draft
              </Button>
            )}
            {canSubmit && (
              <Button
                type="button"
                className="min-h-10 gap-1.5 sm:min-h-9"
                disabled={isActionPending}
                onClick={() => setConfirmAction(WORKFLOW_ACTIONS.SUBMIT)}
              >
                <AppIcon name="submitRequest" size={15} />
                Submit request
              </Button>
            )}
            {canCancel && (
              <Button
                type="button"
                variant="outline"
                className="min-h-10 gap-1.5 text-destructive hover:text-destructive sm:min-h-9"
                disabled={isActionPending}
                onClick={() => setConfirmAction(WORKFLOW_ACTIONS.CANCEL)}
              >
                <AppIcon name="cancelRequest" size={15} />
                Cancel
              </Button>
            )}
          </div>
        )}
      </header>

      {/* Main two-column layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Primary column: Description & Activity history */}
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Description</CardTitle>
              <CardDescription>
                Request details rendered safely as plain text.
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
              <CardTitle className="text-base">Activity history</CardTitle>
              <CardDescription>
                Chronological workflow events recorded in the database.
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

        {/* Secondary column: Lifecycle & Metadata */}
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Workflow progress</CardTitle>
              <CardDescription>
                Current lifecycle state and history.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <WorkflowStepper
                status={request.status}
                history={timelineEvents}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Metadata</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-xs text-muted-foreground">Status</dt>
                  <dd>
                    <StatusBadge status={request.status} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t pt-3">
                  <dt className="text-xs text-muted-foreground">Creator</dt>
                  <dd className="truncate font-medium">
                    {request.creator.name}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t pt-3">
                  <dt className="text-xs text-muted-foreground">Created</dt>
                  <dd className="font-mono text-xs text-foreground">
                    {formatDateTime(request.createdAt)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t pt-3">
                  <dt className="text-xs text-muted-foreground">Updated</dt>
                  <dd className="font-mono text-xs text-foreground">
                    {formatDateTime(request.updatedAt)}
                  </dd>
                </div>
                {submittedEvent && (
                  <div className="flex items-center justify-between gap-3 border-t pt-3">
                    <dt className="text-xs text-muted-foreground">Submitted</dt>
                    <dd className="font-mono text-xs text-foreground">
                      {formatDateTime(submittedEvent.occurredAt)}
                    </dd>
                  </div>
                )}
                {decisionEvent && (
                  <div className="flex items-center justify-between gap-3 border-t pt-3">
                    <dt className="text-xs text-muted-foreground">Resolved</dt>
                    <dd className="font-mono text-xs text-foreground">
                      {formatDateTime(decisionEvent.occurredAt)}
                    </dd>
                  </div>
                )}
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>

      <EditRequestDrawer
        request={request}
        open={editOpen}
        onOpenChange={setEditOpen}
      />

      <WorkflowActionConfirmDialog
        action={confirmAction}
        open={Boolean(confirmAction)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isActionPending) setConfirmAction(null);
        }}
        isPending={isActionPending}
        onConfirm={() => {
          void handleConfirm();
        }}
      />
    </PageContainer>
  );
}
