import { getPublicStatus } from "@/server/services/status.service";
import { errorResponse, successResponse } from "@/server/errors/api-response";

/**
 * Public sanitized system status endpoint used by `/status`.
 * Uses short server snapshot coalescing + CDN cache headers so traffic bursts
 * never hammer Supabase PostgreSQL or Auth health endpoints.
 */
export async function GET() {
  try {
    const status = await getPublicStatus();
    const response = successResponse(status, 200);
    response.headers.set(
      "Cache-Control",
      "public, s-maxage=30, stale-while-revalidate=60"
    );
    return response;
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
}
