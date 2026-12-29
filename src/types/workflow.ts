import type { RequestStatus } from "@/constants/request-status";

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
  occurredAt: string;
}
