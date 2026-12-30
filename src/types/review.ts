import type { RequestStatus } from "@/constants/request-status";
import type { UserRole } from "@/constants/roles";
import type { PaginationMeta } from "@/lib/api/api.types";

export interface ReviewQueueItem {
  id: string;
  title: string;
  status: RequestStatus;
  creatorName: string;
  creatorAvatarUrl?: string | null;
  createdAt: string;
  updatedAt: string;
  submittedAt: string;
  submissionTimestampSource: "event" | "created_fallback";
  waitingMs: number | null;
  decidedAt: string | null;
  decidedByName: string | null;
  decidedByAvatarUrl?: string | null;
  processingTimeMs: number | null;
}

export interface ReviewQueueResponse {
  items: ReviewQueueItem[];
  pagination: PaginationMeta;
  /** Next pending submitted request ID (outside the current one when navigating from Studio). */
  nextPendingId: string | null;
}

export interface DecisionHistoryItem {
  id: string;
  requestId: string;
  requestTitle: string;
  requestStatus: RequestStatus;
  creatorName: string;
  creatorAvatarUrl?: string | null;
  decision: "Approved" | "Rejected";
  actor: {
    id: string;
    name: string;
    role: UserRole;
    avatarUrl?: string | null;
  };
  occurredAt: string;
  processingTimeMs: number | null;
}

export interface DecisionHistoryResponse {
  items: DecisionHistoryItem[];
  pagination: PaginationMeta;
}
