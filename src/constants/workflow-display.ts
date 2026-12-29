import {
  REQUEST_STATUSES,
  type RequestStatus,
} from "@/constants/request-status";

export const WORKFLOW_DISPLAY = {
  [REQUEST_STATUSES.DRAFT]: {
    title: "Draft request",
    description: "This request has not been submitted for review.",
    terminal: false,
  },
  [REQUEST_STATUSES.SUBMITTED]: {
    title: "Awaiting review",
    description: "This request is waiting for a reviewer decision.",
    terminal: false,
  },
  [REQUEST_STATUSES.APPROVED]: {
    title: "Request approved",
    description: "The reviewer has accepted this request.",
    terminal: true,
  },
  [REQUEST_STATUSES.REJECTED]: {
    title: "Request rejected",
    description: "The reviewer has declined this request.",
    terminal: true,
  },
  [REQUEST_STATUSES.CANCELLED]: {
    title: "Request cancelled",
    description: "This request has been withdrawn from the workflow.",
    terminal: true,
  },
} as const satisfies Record<
  RequestStatus,
  {
    title: string;
    description: string;
    terminal: boolean;
  }
>;
