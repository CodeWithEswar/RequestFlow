import { resolveApiContext } from "@/server/api/request-context";
import { apiSuccess } from "@/server/api/response";
import { withApiErrorHandling } from "@/server/api/route-handler";
import {
  parseEmptyMutationBody,
  parseRouteId,
} from "@/server/api/validation";
import { getActionEligibility } from "@/server/workflow/action-eligibility";
import { approveRequestForWorkspace } from "@/server/services/request.service";

export async function POST(
  request: Request,
  routeContext: { params: Promise<{ id: string }> }
) {
  return withApiErrorHandling(async () => {
    const context = await resolveApiContext(request, { requireCsrf: true });
    const { id } = await routeContext.params;
    const requestId = parseRouteId(id);
    await parseEmptyMutationBody(request);

    const { request: updated, event } = await approveRequestForWorkspace(
      requestId,
      context
    );

    return apiSuccess({
      request: updated,
      previousStatus: event.fromStatus,
      resultingStatus: event.toStatus,
      eligibleActions: getActionEligibility(context.user, {
        ...updated,
        workflowEvents: [{ fromStatus: event.fromStatus, toStatus: event.toStatus }],
      }),
    });
  });
}
