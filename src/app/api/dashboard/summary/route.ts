import { resolveApiContext } from "@/server/api/request-context";
import { apiSuccess } from "@/server/api/response";
import { withApiErrorHandling } from "@/server/api/route-handler";
import { getDashboardSummaryForWorkspace } from "@/server/services/dashboard.service";

export async function GET(request: Request) {
  return withApiErrorHandling(async () => {
    const context = await resolveApiContext(request);
    const summary = await getDashboardSummaryForWorkspace(context);
    return apiSuccess(summary);
  });
}
