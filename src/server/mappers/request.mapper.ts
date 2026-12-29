import "server-only";

import type { Request as PrismaRequest } from "@prisma/client";
import type { Request, SerializedRequest } from "@/types/request";

export function toDomainRequest(
  request: Pick<
    PrismaRequest,
    "id" | "title" | "description" | "status" | "createdBy"
  >
): Request {
  return {
    id: request.id,
    title: request.title,
    description: request.description,
    status: request.status,
    createdBy: request.createdBy,
  };
}

export function toSerializedRequest(
  request: PrismaRequest
): SerializedRequest {
  return {
    id: request.id,
    title: request.title,
    description: request.description,
    status: request.status,
    createdBy: request.createdBy,
    createdAt: request.createdAt.toISOString(),
    updatedAt: request.updatedAt.toISOString(),
  };
}
