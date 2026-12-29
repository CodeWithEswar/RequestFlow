import type { RequestStatus } from "@/constants/request-status";
import {
  ALL_WORKFLOW_ACTIONS,
  type WorkflowAction,
} from "@/constants/workflow-actions";
import {
  ALL_REQUEST_STATUSES,
  TERMINAL_STATUSES,
  TRANSITION_REGISTRY,
} from "@/server/workflow/transition-registry";
import type {
  TransitionDefinition,
  TransitionValidationResult,
} from "@/types/workflow";

const KNOWN_STATUS_SET = new Set<string>(ALL_REQUEST_STATUSES);
const KNOWN_ACTION_SET = new Set<string>(ALL_WORKFLOW_ACTIONS);
const TERMINAL_STATUS_SET = new Set<string>(TERMINAL_STATUSES);

const ACTION_VERBS: Record<WorkflowAction, string> = {
  Submit: "submitted",
  Approve: "approved",
  Reject: "rejected",
  Cancel: "cancelled",
};

export function isKnownStatus(value: unknown): value is RequestStatus {
  return typeof value === "string" && KNOWN_STATUS_SET.has(value);
}

export function isKnownAction(value: unknown): value is WorkflowAction {
  return typeof value === "string" && KNOWN_ACTION_SET.has(value);
}

export function isTerminalStatus(status: unknown): boolean {
  return isKnownStatus(status) && TERMINAL_STATUS_SET.has(status);
}

export function getTransitionDefinition(
  action: unknown
): TransitionDefinition | null {
  if (!isKnownAction(action)) {
    return null;
  }
  return TRANSITION_REGISTRY[action];
}

export function getAllowedTransitions(
  currentStatus: unknown
): TransitionDefinition[] {
  if (!isKnownStatus(currentStatus)) {
    return [];
  }
  return ALL_WORKFLOW_ACTIONS.map((action) => TRANSITION_REGISTRY[action]).filter(
    (definition) =>
      (definition.allowedFrom as readonly RequestStatus[]).includes(
        currentStatus
      )
  );
}

export function resolveTargetStatus(action: unknown): RequestStatus | null {
  const definition = getTransitionDefinition(action);
  return definition ? definition.targetStatus : null;
}

export function isValidTransition(
  currentStatus: unknown,
  action: unknown
): boolean {
  return validateTransition(currentStatus, action).valid;
}

/**
 * Pure finite state machine validation function.
 * Denies unknown statuses, unknown actions, self-transitions, and terminal
 * outgoing transitions by default.
 */
export function validateTransition(
  currentStatus: unknown,
  action: unknown
): TransitionValidationResult {
  if (!isKnownStatus(currentStatus)) {
    return {
      valid: false,
      reason: "UNKNOWN_STATUS",
      message: "The current request status is invalid.",
      statusCode: 400,
    };
  }

  if (!isKnownAction(action)) {
    return {
      valid: false,
      reason: "UNKNOWN_ACTION",
      message: "The requested workflow action is not supported.",
      statusCode: 400,
    };
  }

  const definition = TRANSITION_REGISTRY[action];

  if (definition.targetStatus === currentStatus) {
    return {
      valid: false,
      reason: "SELF_TRANSITION",
      message: `This request is already in ${currentStatus} status.`,
      statusCode: 409,
    };
  }

  if (isTerminalStatus(currentStatus)) {
    return {
      valid: false,
      reason: "TERMINAL_STATUS",
      message: "This request has already been resolved.",
      statusCode: 409,
    };
  }

  const allowedFrom: readonly RequestStatus[] = definition.allowedFrom;
  if (!allowedFrom.includes(currentStatus)) {
    return {
      valid: false,
      reason: "TRANSITION_NOT_ALLOWED",
      message: `This request cannot be ${ACTION_VERBS[action]} in its current status.`,
      statusCode: 409,
    };
  }

  return {
    valid: true,
    currentStatus,
    action,
    targetStatus: definition.targetStatus,
  };
}

/**
 * Validates internal consistency of the static transition registry.
 */
export function assertTransitionRegistryConsistent(): void {
  for (const action of ALL_WORKFLOW_ACTIONS) {
    const def = TRANSITION_REGISTRY[action];
    const allowedFrom: readonly RequestStatus[] = def.allowedFrom;
    if (allowedFrom.length === 0) {
      throw new Error(`Transition "${action}" must declare at least one source status.`);
    }
    for (const source of allowedFrom) {
      if (source === def.targetStatus) {
        throw new Error(`Transition "${action}" cannot be a self-transition on ${source}.`);
      }
      if (TERMINAL_STATUS_SET.has(source)) {
        throw new Error(`Transition "${action}" cannot leave terminal status ${source}.`);
      }
    }
  }
}
