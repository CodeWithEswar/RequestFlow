import "server-only";

import { NextResponse } from "next/server";
import { errorResponse, successResponse } from "@/server/errors/api-response";

const PRIVATE_NO_STORE = "no-store, private";

export function apiSuccess<T>(
  data: T,
  status = 200,
  extraHeaders?: Record<string, string>
): NextResponse {
  const response = successResponse(data, status);
  response.headers.set("Cache-Control", PRIVATE_NO_STORE);
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      response.headers.set(key, value);
    }
  }
  return response;
}

export function apiError(
  error: unknown,
  extraHeaders?: Record<string, string>
): NextResponse {
  const response = errorResponse(error);
  response.headers.set("Cache-Control", PRIVATE_NO_STORE);
  if (extraHeaders) {
    for (const [key, value] of Object.entries(extraHeaders)) {
      response.headers.set(key, value);
    }
  }
  return response;
}
