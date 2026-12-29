export const WORKFLOW_ACTIONS = {
  SUBMIT: "Submit",
  APPROVE: "Approve",
  REJECT: "Reject",
  CANCEL: "Cancel",
} as const;

export type WorkflowAction =
  (typeof WORKFLOW_ACTIONS)[keyof typeof WORKFLOW_ACTIONS];

export const ALL_WORKFLOW_ACTIONS: readonly WorkflowAction[] =
  Object.values(WORKFLOW_ACTIONS);

export const ACTION_CONFIRMATION_COPY = {
  [WORKFLOW_ACTIONS.SUBMIT]: {
    title: "Submit request for review?",
    description:
      "Your draft will enter the review queue. A Reviewer will be able to approve or reject it.",
    confirmLabel: "Submit request",
    destructive: false,
  },
  [WORKFLOW_ACTIONS.APPROVE]: {
    title: "Approve this request?",
    description:
      "Approval resolves this request permanently. No further status changes will be allowed.",
    confirmLabel: "Approve request",
    destructive: false,
  },
  [WORKFLOW_ACTIONS.REJECT]: {
    title: "Reject this request?",
    description:
      "Rejection resolves this request permanently under the current workflow policy.",
    confirmLabel: "Reject request",
    destructive: true,
  },
  [WORKFLOW_ACTIONS.CANCEL]: {
    title: "Cancel this request?",
    description:
      "Cancellation ends this request's lifecycle permanently. Historical records will be preserved.",
    confirmLabel: "Cancel request",
    destructive: true,
  },
} as const satisfies Record<
  WorkflowAction,
  {
    title: string;
    description: string;
    confirmLabel: string;
    destructive: boolean;
  }
>;
