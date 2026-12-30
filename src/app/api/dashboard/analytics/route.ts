import { dashboardAnalyticsQuerySchema } from "@/features/dashboard/schemas/dashboard-query.schema";
import { resolveApiContext } from "@/server/api/request-context";
import { apiSuccess } from "@/server/api/response";
import { withApiErrorHandling } from "@/server/api/route-handler";
import { parseQueryParams } from "@/server/api/validation";
import { getDashboardAnalyticsForWorkspace } from "@/server/services/dashboard-analytics.service";

export async function GET(request: Request) {
  return withApiErrorHandling(async () => {
    const context = await resolveApiContext(request);
    const query = parseQueryParams(request, dashboardAnalyticsQuerySchema);
    const analytics = await getDashboardAnalyticsForWorkspace(context, query);
    return apiSuccess(analytics);
  });
}
