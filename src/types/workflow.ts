import type { RequestStatus } from "@/constants/request-status";
import type { WorkflowAction } from "@/constants/workflow-actions";
import type { Permission } from "@/constants/permissions";
import type { UserRole } from "@/constants/roles";

export type WorkflowStepState =
  | "completed"
  | "current"
  | "upcoming"
  | "unknown"
  | "inactive";

export interface WorkflowStep {
  id: string;
  title: string;
  description: string;
  state: WorkflowStepState;
}

export interface WorkflowEvent {
  id: string;
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  actorId: string;
  actorName?: string;
  actorAvatarUrl?: string | null;
  occurredAt: string;
}

export interface SerializedWorkflowEvent extends WorkflowEvent {
  requestId: string;
  actorRole?: UserRole;
}

export interface TransitionDefinition {
  readonly action: WorkflowAction;
  readonly allowedFrom: readonly RequestStatus[];
  readonly targetStatus: RequestStatus;
  readonly requiredPermission: Permission;
  readonly requiresOwnership: boolean;
}

export type TransitionDenialReason =
  | "UNKNOWN_STATUS"
  | "UNKNOWN_ACTION"
  | "TERMINAL_STATUS"
  | "SELF_TRANSITION"
  | "TRANSITION_NOT_ALLOWED";

export type TransitionValidationResult =
  | {
      valid: true;
      currentStatus: RequestStatus;
      action: WorkflowAction;
      targetStatus: RequestStatus;
    }
  | {
      valid: false;
      reason: TransitionDenialReason;
      message: string;
      statusCode: 400 | 409;
    };

export interface WorkflowActionEligibility {
  action: WorkflowAction;
  allowed: boolean;
  targetStatus: RequestStatus;
  reason?: string;
}

export interface HistoryConsistencyReport {
  consistent: boolean;
  issues: string[];
}
