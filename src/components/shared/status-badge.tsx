import { AppIcon, type AppIconName } from "@/components/icons";
import {
  REQUEST_STATUSES,
  type RequestStatus,
} from "@/constants/request-status";

const statusConfig = {
  [REQUEST_STATUSES.DRAFT]: {
    icon: "drafts",
    color: "var(--status-draft)",
    background: "var(--status-draft-bg)",
  },
  [REQUEST_STATUSES.SUBMITTED]: {
    icon: "submitted",
    color: "var(--status-submitted)",
    background: "var(--status-submitted-bg)",
  },
  [REQUEST_STATUSES.APPROVED]: {
    icon: "approved",
    color: "var(--status-approved)",
    background: "var(--status-approved-bg)",
  },
  [REQUEST_STATUSES.REJECTED]: {
    icon: "rejected",
    color: "var(--status-rejected)",
    background: "var(--status-rejected-bg)",
  },
  [REQUEST_STATUSES.CANCELLED]: {
    icon: "cancelled",
    color: "var(--status-cancelled)",
    background: "var(--status-cancelled-bg)",
  },
} satisfies Record<
  RequestStatus,
  {
    icon: AppIconName;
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
      <AppIcon name={config.icon} size={14} strokeWidth={1.75} />
      {status}
    </span>
  );
}
