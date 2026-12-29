import { PERMISSIONS } from "@/constants/permissions";
import { REQUEST_STATUSES, type RequestStatus } from "@/constants/request-status";
import {
  WORKFLOW_ACTIONS,
  type WorkflowAction,
} from "@/constants/workflow-actions";
import type { TransitionDefinition } from "@/types/workflow";

/**
 * Authoritative finite state machine transition registry.
 *
 * Policy decision (documented in docs/workflow-engine.md):
 * - No standalone assessment specification file exists in the repository.
 * - `Rejected` is treated as a terminal state alongside `Approved` and `Cancelled`.
 * - `Cancel` is allowed from `Draft` and `Submitted` only.
 *
 * Permission checks reference the centralized Phase 05 RBAC registry rather
 * than duplicating role definitions.
 */
export const TRANSITION_REGISTRY = {
  [WORKFLOW_ACTIONS.SUBMIT]: {
    action: WORKFLOW_ACTIONS.SUBMIT,
    allowedFrom: [REQUEST_STATUSES.DRAFT],
    targetStatus: REQUEST_STATUSES.SUBMITTED,
    requiredPermission: PERMISSIONS.REQUEST_SUBMIT,
    requiresOwnership: true,
  },
  [WORKFLOW_ACTIONS.APPROVE]: {
    action: WORKFLOW_ACTIONS.APPROVE,
    allowedFrom: [REQUEST_STATUSES.SUBMITTED],
    targetStatus: REQUEST_STATUSES.APPROVED,
    requiredPermission: PERMISSIONS.REQUEST_APPROVE,
    requiresOwnership: false,
  },
  [WORKFLOW_ACTIONS.REJECT]: {
    action: WORKFLOW_ACTIONS.REJECT,
    allowedFrom: [REQUEST_STATUSES.SUBMITTED],
    targetStatus: REQUEST_STATUSES.REJECTED,
    requiredPermission: PERMISSIONS.REQUEST_REJECT,
    requiresOwnership: false,
  },
  [WORKFLOW_ACTIONS.CANCEL]: {
    action: WORKFLOW_ACTIONS.CANCEL,
    allowedFrom: [REQUEST_STATUSES.DRAFT, REQUEST_STATUSES.SUBMITTED],
    targetStatus: REQUEST_STATUSES.CANCELLED,
    requiredPermission: PERMISSIONS.REQUEST_CANCEL,
    requiresOwnership: true,
  },
} as const satisfies Record<WorkflowAction, TransitionDefinition>;

export const TERMINAL_STATUSES: readonly RequestStatus[] = [
  REQUEST_STATUSES.APPROVED,
  REQUEST_STATUSES.REJECTED,
  REQUEST_STATUSES.CANCELLED,
] as const;

export const ALL_REQUEST_STATUSES: readonly RequestStatus[] =
  Object.values(REQUEST_STATUSES);
