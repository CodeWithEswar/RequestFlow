import type { RequestStatus } from "@/constants/request-status";

export interface Request {
  id: string;
  title: string;
  description: string;
  status: RequestStatus;
  createdBy: string;
}

export interface SerializedRequest extends Request {
  createdAt: string;
  updatedAt: string;
}
