import { USER_ROLES, type UserRole } from "@/constants/roles";

export const PERMISSIONS = {
  DASHBOARD_VIEW: "dashboard:view",
  REQUEST_CREATE: "request:create",
  REQUEST_READ_OWN: "request:read:own",
  REQUEST_READ_REVIEWABLE: "request:read:reviewable",
  REQUEST_SUBMIT: "request:submit",
  REQUEST_CANCEL: "request:cancel",
  REQUEST_APPROVE: "request:approve",
  REQUEST_REJECT: "request:reject",
  WORKFLOW_HISTORY_READ: "workflow:history:read",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: readonly Permission[] = Object.values(PERMISSIONS);

export const ROLE_PERMISSIONS = {
  [USER_ROLES.CREATOR]: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.REQUEST_CREATE,
    PERMISSIONS.REQUEST_READ_OWN,
    PERMISSIONS.REQUEST_SUBMIT,
    PERMISSIONS.REQUEST_CANCEL,
    PERMISSIONS.WORKFLOW_HISTORY_READ,
  ],
  [USER_ROLES.REVIEWER]: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.REQUEST_READ_REVIEWABLE,
    PERMISSIONS.REQUEST_APPROVE,
    PERMISSIONS.REQUEST_REJECT,
    PERMISSIONS.WORKFLOW_HISTORY_READ,
  ],
} as const satisfies Record<UserRole, readonly Permission[]>;

export const PERMISSION_DISPLAY = {
  [PERMISSIONS.DASHBOARD_VIEW]: {
    title: "Access dashboard",
    description: "View your role-specific workspace overview.",
  },
  [PERMISSIONS.REQUEST_CREATE]: {
    title: "Create requests",
    description: "Start new approval requests saved as drafts.",
  },
  [PERMISSIONS.REQUEST_READ_OWN]: {
    title: "View own requests",
    description: "Track progress across requests you created.",
  },
  [PERMISSIONS.REQUEST_READ_REVIEWABLE]: {
    title: "Review submitted queue",
    description: "Inspect submitted and previously reviewed requests.",
  },
  [PERMISSIONS.REQUEST_SUBMIT]: {
    title: "Submit requests",
    description: "Send your eligible draft requests for review.",
  },
  [PERMISSIONS.REQUEST_CANCEL]: {
    title: "Cancel requests",
    description: "Withdraw your eligible requests from the workflow.",
  },
  [PERMISSIONS.REQUEST_APPROVE]: {
    title: "Approve requests",
    description: "Accept eligible submitted requests awaiting review.",
  },
  [PERMISSIONS.REQUEST_REJECT]: {
    title: "Reject requests",
    description: "Decline eligible submitted requests awaiting review.",
  },
  [PERMISSIONS.WORKFLOW_HISTORY_READ]: {
    title: "View workflow history",
    description: "Inspect chronological activity for requests you can access.",
  },
} as const satisfies Record<
  Permission,
  { title: string; description: string }
>;
