import { reviewHistoryQuerySchema } from "@/features/review/schemas/review-query.schema";
import { resolveApiContext } from "@/server/api/request-context";
import { apiSuccess } from "@/server/api/response";
import { withApiErrorHandling } from "@/server/api/route-handler";
import { parseQueryParams } from "@/server/api/validation";
import { listDecisionHistoryForWorkspace } from "@/server/services/review.service";

export async function GET(request: Request) {
  return withApiErrorHandling(async () => {
    const context = await resolveApiContext(request);
    const query = parseQueryParams(request, reviewHistoryQuerySchema);
    const history = await listDecisionHistoryForWorkspace(context, query);
    return apiSuccess(history);
  });
}
