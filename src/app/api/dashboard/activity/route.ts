import { activityQuerySchema } from "@/schemas/request-query.schema";
import { resolveApiContext } from "@/server/api/request-context";
import { apiSuccess } from "@/server/api/response";
import { withApiErrorHandling } from "@/server/api/route-handler";
import { parseQueryParams } from "@/server/api/validation";
import { getDashboardActivityForWorkspace } from "@/server/services/dashboard.service";

export async function GET(request: Request) {
  return withApiErrorHandling(async () => {
    const context = await resolveApiContext(request);
    const { limit } = parseQueryParams(request, activityQuerySchema);
    const items = await getDashboardActivityForWorkspace(context, limit);
    return apiSuccess({ items });
  });
}
