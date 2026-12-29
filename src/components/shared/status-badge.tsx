import { HugeiconsIcon } from "@hugeicons/react";
import {
  File01Icon,
  Clock01Icon,
  CheckmarkCircle02Icon,
  CancelCircleIcon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import {
  REQUEST_STATUSES,
  type RequestStatus,
} from "@/constants/request-status";

const statusConfig = {
  [REQUEST_STATUSES.DRAFT]: {
    icon: File01Icon,
    color: "var(--status-draft)",
    background: "var(--status-draft-bg)",
  },
  [REQUEST_STATUSES.SUBMITTED]: {
    icon: Clock01Icon,
    color: "var(--status-submitted)",
    background: "var(--status-submitted-bg)",
  },
  [REQUEST_STATUSES.APPROVED]: {
    icon: CheckmarkCircle02Icon,
    color: "var(--status-approved)",
    background: "var(--status-approved-bg)",
  },
  [REQUEST_STATUSES.REJECTED]: {
    icon: CancelCircleIcon,
    color: "var(--status-rejected)",
    background: "var(--status-rejected-bg)",
  },
  [REQUEST_STATUSES.CANCELLED]: {
    icon: Cancel01Icon,
    color: "var(--status-cancelled)",
    background: "var(--status-cancelled-bg)",
  },
} satisfies Record<
  RequestStatus,
  {
    icon: typeof File01Icon;
    color: string;
    background: string;
  }
>;

interface StatusBadgeProps {
  status: RequestStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span
      className="inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium"
      style={{
        color: config.color,
        backgroundColor: config.background,
      }}
    >
      <HugeiconsIcon icon={config.icon} size={14} aria-hidden="true" />
      {status}
    </span>
  );
}
