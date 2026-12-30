import { cn } from "@/lib/utils";
import {
  REQUEST_STATUSES,
  type RequestStatus,
} from "@/constants/request-status";
import type { WorkflowStep, WorkflowEvent } from "@/types/workflow";

interface WorkflowStepperProps {
  status: RequestStatus;
  history?: WorkflowEvent[];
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

export function WorkflowStepper({ status, history }: WorkflowStepperProps) {
  const steps = getSteps(status, history);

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
