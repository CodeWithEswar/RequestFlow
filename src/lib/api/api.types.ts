import type { RequestStatus } from "@/constants/request-status";
import type { UserRole } from "@/constants/roles";
import type { SerializedRequest } from "@/types/request";
import type { WorkflowActionEligibility } from "@/types/workflow";

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface RequestListResponse {
  items: SerializedRequest[];
  pagination: PaginationMeta;
}

export interface RequestDetailResponse extends SerializedRequest {
  creator: {
    id: string;
    name: string;
    role: UserRole;
    avatarUrl?: string | null;
  };
  eligibleActions: WorkflowActionEligibility[];
}

export interface RequestTransitionResponse {
  request: SerializedRequest;
  previousStatus: RequestStatus | null;
  resultingStatus: RequestStatus;
  eligibleActions: WorkflowActionEligibility[];
}

export interface RequestUpdateResponse {
  request: SerializedRequest;
  eligibleActions: WorkflowActionEligibility[];
}

export interface RequestHistoryResponse {
  requestId: string;
  events: {
    id: string;
    fromStatus: RequestStatus | null;
    toStatus: RequestStatus;
    actor: {
      id: string;
      name: string;
      role?: UserRole;
      avatarUrl?: string | null;
    };
    occurredAt: string;
  }[];
}

export interface RequestActionsResponse {
  requestId: string;
  status: RequestStatus;
  actions: WorkflowActionEligibility[];
}
