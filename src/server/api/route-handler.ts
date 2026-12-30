import "server-only";

import type { NextResponse } from "next/server";
import { apiError } from "@/server/api/response";

export async function withApiErrorHandling(
  handler: () => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    return await handler();
  } catch (error) {
    return apiError(error);
  }
}
