import { resolveApiContext } from "@/server/api/request-context";
import { apiSuccess } from "@/server/api/response";
import { withApiErrorHandling } from "@/server/api/route-handler";
import { parseRouteId } from "@/server/api/validation";
import { getRequestByIdForWorkspace } from "@/server/services/request.service";

export async function GET(
  request: Request,
  routeContext: { params: Promise<{ id: string }> }
) {
  return withApiErrorHandling(async () => {
    const context = await resolveApiContext(request);
    const { id } = await routeContext.params;
    const requestId = parseRouteId(id);

    const detail = await getRequestByIdForWorkspace(requestId, context);

    return apiSuccess({
      requestId: detail.request.id,
      status: detail.request.status,
      actions: detail.eligibleActions,
    });
  });
}
