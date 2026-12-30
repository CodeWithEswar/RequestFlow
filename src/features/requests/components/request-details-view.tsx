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
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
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
    actorAvatarUrl: event.actor.avatarUrl ?? null,
    occurredAt: event.occurredAt,
  }));

  const isCreator = role === USER_ROLES.CREATOR;
  const eligibleSet = new Set(
    request.eligibleActions.filter((a) => a.allowed).map((a) => a.action)
  );
  const canEdit = isCreator && request.status === REQUEST_STATUSES.DRAFT;
  const canSubmit = isCreator && eligibleSet.has(WORKFLOW_ACTIONS.SUBMIT);
  const canCancel = isCreator && eligibleSet.has(WORKFLOW_ACTIONS.CANCEL);

  const showUpdated = formatDateTime(request.createdAt) !== formatDateTime(request.updatedAt);

  return (
    <PageContainer className="@container space-y-4 pt-3 sm:space-y-5 sm:pt-5 lg:pt-6">
      <header className="space-y-2.5 @2xl:space-y-3">
        <div className="flex min-w-0 items-center justify-between gap-3">
          <Link
            href={backHref}
            className="-ml-1.5 inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={16} aria-hidden="true" />
            {backLabel}
          </Link>
          <Button
            variant="ghost"
            onClick={() => void handleCopyId(request.id)}
            aria-label={`Copy request ID ${request.id}`}
            title={request.id}
            className="min-w-0 shrink rounded-lg px-1.5 text-xs text-muted-foreground"
          >
            <span className="@md:hidden">{copied ? "Copied" : "Copy ID"}</span>
            <span className="hidden min-w-0 truncate font-mono @md:block">{request.id}</span>
            <HugeiconsIcon icon={copied ? Tick02Icon : Copy01Icon} aria-hidden="true" />
          </Button>
        </div>

        <div className="flex flex-col gap-3 @3xl:flex-row @3xl:items-start @3xl:justify-between @3xl:gap-5">
          <div className="flex min-w-0 items-start gap-2.5">
            <h1 className="min-w-0 text-2xl leading-tight font-semibold tracking-tight [overflow-wrap:anywhere] @2xl:text-3xl">
              {request.title}
            </h1>
            <div className="mt-1 flex shrink-0 @2xl:mt-1.5">
              <StatusBadge status={request.status} />
            </div>
          </div>

          {(canEdit || canSubmit || canCancel) && (
            <div
              role="group"
              aria-label="Request actions"
              className="flex shrink-0 items-center gap-2 [&_button]:h-10 [&_button]:rounded-lg [&_button]:px-2 [&_button]:text-[13px] @sm:[&_button]:px-3 @2xl:[&_button]:h-9"
            >
              {canEdit && (
                <Button
                  variant="outline"
                  aria-label="Edit draft"
                  disabled={isActionPending}
                  onClick={() => setEditOpen(true)}
                >
                  <AppIcon name="drafts" size={15} />
                  <span>Edit<span className="hidden @md:inline"> draft</span></span>
                </Button>
              )}
              {canCancel && (
                <Button
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  disabled={isActionPending}
                  onClick={() => setConfirmAction(WORKFLOW_ACTIONS.CANCEL)}
                >
                  <AppIcon name="cancelRequest" size={15} />
                  {canSubmit ? "Cancel" : "Cancel request"}
                </Button>
              )}
              {canSubmit && (
                <Button
                  className="flex-1 @sm:flex-none"
                  aria-label="Submit request"
                  disabled={isActionPending}
                  onClick={() => setConfirmAction(WORKFLOW_ACTIONS.SUBMIT)}
                >
                  <AppIcon name="submitRequest" size={15} />
                  <span>Submit<span className="hidden @sm:inline"> request</span></span>
                </Button>
              )}
            </div>
          )}
        </div>
      </header>

      <div className="grid min-w-0 grid-cols-1 items-start gap-3 @2xl:gap-4 @3xl:grid-cols-[minmax(0,1fr)_minmax(19rem,32%)]">
        <div className="contents @3xl:flex @3xl:min-w-0 @3xl:flex-col @3xl:gap-4">
          <Card size="sm" className="min-w-0 gap-2 rounded-xl">
            <CardHeader>
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <AppIcon name="requests" size={16} className="text-muted-foreground" />
                Description
              </h2>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/85 [overflow-wrap:anywhere]">
                {request.description}
              </p>
            </CardContent>
          </Card>

          <Card size="sm" className="order-last min-w-0 gap-4 rounded-xl">
            <CardHeader>
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <AppIcon name="activity" size={16} className="text-muted-foreground" />
                Activity history
              </h2>
            </CardHeader>
            <CardContent>
              {historyQuery.isPending ? (
                <Skeleton className="h-12 w-full rounded-lg motion-reduce:animate-none" />
              ) : historyQuery.isError ? (
                <ErrorState
                  title="History unavailable"
                  description="Unable to load workflow events right now."
                  onRetry={() => {
                    void historyQuery.refetch();
                  }}
                />
              ) : (
                <WorkflowTimeline events={timelineEvents} compact />
              )}
            </CardContent>
          </Card>
        </div>

        <Card size="sm" className="min-w-0 gap-4 rounded-xl">
          <CardHeader>
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <AppIcon name="workflowHistory" size={16} className="text-muted-foreground" />
              Workflow progress
            </h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <WorkflowStepper status={request.status} history={timelineEvents} compact />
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
                <time dateTime={request.createdAt}>{formatDateTime(request.createdAt)}</time>
              </dd>
              {showUpdated && (
                <>
                  <dt className="text-muted-foreground">Updated</dt>
                  <dd className="text-right tabular-nums">
                    <time dateTime={request.updatedAt}>{formatDateTime(request.updatedAt)}</time>
                  </dd>
                </>
              )}
            </dl>
          </CardContent>
        </Card>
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
