import type { RequestStatus } from "@/constants/request-status";

export type AuthorizationDenialReason =
  | "UNAUTHENTICATED"
  | "ROLE_NOT_ALLOWED"
  | "PERMISSION_DENIED"
  | "RESOURCE_NOT_OWNED"
  | "RESOURCE_NOT_VISIBLE";

export type AuthorizationDecision =
  | { allowed: true }
  | { allowed: false; reason: AuthorizationDenialReason };

export interface RequestWorkflowEventRef {
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
}

export interface RequestAuthContext {
  id: string;
  status: RequestStatus;
  createdBy: string;
  workflowEvents?: readonly RequestWorkflowEventRef[];
}
