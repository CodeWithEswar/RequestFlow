export const REQUEST_STATUSES = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
} as const;

export type RequestStatus =
  (typeof REQUEST_STATUSES)[keyof typeof REQUEST_STATUSES];

export const STATUS_COLORS: Record<RequestStatus, string> = {
  [REQUEST_STATUSES.DRAFT]: "#71717a",
  [REQUEST_STATUSES.SUBMITTED]: "#3b82f6",
  [REQUEST_STATUSES.APPROVED]: "#22c55e",
  [REQUEST_STATUSES.REJECTED]: "#ef4444",
  [REQUEST_STATUSES.CANCELLED]: "#a1a1aa",
};
