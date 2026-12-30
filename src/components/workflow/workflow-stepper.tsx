import { cn } from "@/lib/utils";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  MinusSignIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import {
  REQUEST_STATUSES,
  type RequestStatus,
} from "@/constants/request-status";
import type { WorkflowStep, WorkflowEvent } from "@/types/workflow";

interface WorkflowStepperProps {
  status: RequestStatus;
  history?: WorkflowEvent[];
  compact?: boolean;
}

function getSteps(
  status: RequestStatus,
  history: WorkflowEvent[] = []
): WorkflowStep[] {
  const isDraft = status === REQUEST_STATUSES.DRAFT;
  const isSubmitted = status === REQUEST_STATUSES.SUBMITTED;
  const isCancelled = status === REQUEST_STATUSES.CANCELLED;

  const wasSubmitted =
    status === REQUEST_STATUSES.SUBMITTED ||
    status === REQUEST_STATUSES.APPROVED ||
    status === REQUEST_STATUSES.REJECTED ||
    history.some(
      (event) =>
        event.toStatus === REQUEST_STATUSES.SUBMITTED ||
        event.fromStatus === REQUEST_STATUSES.SUBMITTED
    );

  return [
    {
      id: "created",
      title: "Created",
      description: "Request saved as draft",
      state: isDraft ? "current" : "completed",
    },
    {
      id: "review",
      title: "Review",
      description:
        isCancelled && !wasSubmitted
          ? "Submission not confirmed"
          : "Submitted for review",
      state: isSubmitted
        ? "current"
        : wasSubmitted
          ? "completed"
          : isCancelled
            ? "unknown"
            : "upcoming",
    },
    {
      id: "resolution",
      title: isDraft || isSubmitted ? "Resolution" : status,
      description:
        isDraft || isSubmitted ? "Final request outcome" : "Workflow concluded",
      state: isDraft || isSubmitted ? "upcoming" : "current",
    },
  ];
}

export function WorkflowStepper({ status, history, compact = false }: WorkflowStepperProps) {
  const steps = getSteps(status, history);

  if (compact) {
    return (
      <ol aria-label="Request lifecycle" className="grid grid-cols-3">
        {steps.map((step, index) => {
          const completed = step.state === "completed";
          const current = step.state === "current";
          const isResolution = step.id === "resolution" && current;
          const isApproved =
            isResolution && status === REQUEST_STATUSES.APPROVED;
          const isRejected =
            isResolution && status === REQUEST_STATUSES.REJECTED;
          const isCancelledTerminal =
            isResolution && status === REQUEST_STATUSES.CANCELLED;
          return (
            <li
              key={step.id}
              aria-current={current ? "step" : undefined}
              className="relative flex flex-col items-center gap-2 text-xs font-medium"
            >
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-3.5 left-0 h-px w-1/2",
                    steps[index - 1].state === "completed"
                      ? isRejected
                        ? "bg-status-rejected/45"
                        : isCancelledTerminal
                          ? "bg-border"
                          : "bg-status-approved/50"
                      : "bg-border"
                  )}
                />
              )}
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-3.5 right-0 h-px w-1/2",
                    completed ? "bg-status-approved/50" : "bg-border"
                  )}
                />
              )}
              <span
                aria-hidden="true"
                className={cn(
                  "relative grid size-7 place-items-center rounded-full ring-4 ring-card",
                  (completed || isApproved) &&
                    "bg-status-approved-bg text-status-approved",
                  isRejected && "bg-status-rejected-bg text-status-rejected",
                  isCancelledTerminal &&
                    "border bg-muted text-muted-foreground",
                  current &&
                    !isApproved &&
                    !isRejected &&
                    !isCancelledTerminal &&
                    "bg-primary text-primary-foreground",
                  !current &&
                    !completed &&
                    "border bg-muted text-muted-foreground"
                )}
              >
                {completed || isApproved ? (
                  <HugeiconsIcon icon={Tick02Icon} size={15} strokeWidth={2.2} />
                ) : isRejected ? (
                  <HugeiconsIcon
                    icon={Cancel01Icon}
                    size={14}
                    strokeWidth={2.2}
                  />
                ) : isCancelledTerminal || step.state === "unknown" ? (
                  <HugeiconsIcon
                    icon={MinusSignIcon}
                    size={14}
                    strokeWidth={2.2}
                  />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn(
                  isApproved && "text-status-approved",
                  isRejected && "text-status-rejected",
                  !current && !isApproved && !isRejected && "text-muted-foreground"
                )}
              >
                {step.title}
                <span className="sr-only">
                  {" "}
                  {step.state}. {step.description}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol
      aria-label="Request lifecycle"
      className="grid gap-6 sm:grid-cols-3 sm:gap-4"
    >
      {steps.map((step, index) => (
        <li
          key={step.id}
          aria-current={step.state === "current" ? "step" : undefined}
          className="relative flex min-w-0 gap-3 sm:flex-col"
        >
          <div className="relative flex shrink-0 items-center sm:w-full">
            <div
              className={cn(
                "relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full border text-sm font-medium",
                step.state === "completed" &&
                  "border-[var(--status-approved)] bg-[var(--status-approved-bg)] text-[var(--status-approved)]",
                step.state === "current" &&
                  "border-primary bg-primary text-primary-foreground",
                step.state === "upcoming" && "bg-muted text-muted-foreground",
                step.state === "unknown" &&
                  "border-dashed bg-muted text-muted-foreground"
              )}
            >
              {step.state === "completed"
                ? "✓"
                : step.state === "unknown"
                  ? "?"
                  : index + 1}
            </div>

            {index < steps.length - 1 && (
              <div
                aria-hidden="true"
                className="absolute left-9 top-1/2 hidden h-px w-[calc(100%-1.25rem)] bg-border sm:block"
              />
            )}
          </div>

          <div className="min-w-0 space-y-1">
            <p className="text-sm font-medium">{step.title}</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {step.description}
            </p>
            <span className="sr-only">{step.state}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
