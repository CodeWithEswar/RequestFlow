import { reviewQueueQuerySchema } from "@/features/review/schemas/review-query.schema";
import { resolveApiContext } from "@/server/api/request-context";
import { apiSuccess } from "@/server/api/response";
import { withApiErrorHandling } from "@/server/api/route-handler";
import { parseQueryParams } from "@/server/api/validation";
import { listReviewQueueForWorkspace } from "@/server/services/review.service";

export async function GET(request: Request) {
  return withApiErrorHandling(async () => {
    const context = await resolveApiContext(request);
    const query = parseQueryParams(request, reviewQueueQuerySchema);
    const queue = await listReviewQueueForWorkspace(context, query);
    return apiSuccess(queue);
  });
}
