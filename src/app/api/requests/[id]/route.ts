import { updateRequestSchema } from "@/schemas/request.schema";
import { resolveApiContext } from "@/server/api/request-context";
import { apiSuccess } from "@/server/api/response";
import { withApiErrorHandling } from "@/server/api/route-handler";
import { parseJsonBody, parseRouteId } from "@/server/api/validation";
import {
  getRequestByIdForWorkspace,
  updateDraftRequestForWorkspace,
} from "@/server/services/request.service";

export async function GET(
  request: Request,
  routeContext: { params: Promise<{ id: string }> }
) {
  return withApiErrorHandling(async () => {
    const context = await resolveApiContext(request);
    const { id } = await routeContext.params;
    const requestId = parseRouteId(id);

    const detail = await getRequestByIdForWorkspace(requestId, context);

    // Fetch sanitized creator display info in a single scoped lookup
    const creator = await context.db.user.findUnique({
      where: { id: detail.request.createdBy },
      select: { id: true, name: true, role: true, avatarUrl: true },
    });

    return apiSuccess({
      ...detail.request,
      creator: creator ?? {
        id: detail.request.createdBy,
        name: "Unknown user",
        role: "Creator",
        avatarUrl: null,
      },
      eligibleActions: detail.eligibleActions,
    });
  });
}

export async function PATCH(
  request: Request,
  routeContext: { params: Promise<{ id: string }> }
) {
  return withApiErrorHandling(async () => {
    const context = await resolveApiContext(request, { requireCsrf: true });
    const { id } = await routeContext.params;
    const requestId = parseRouteId(id);
    const input = await parseJsonBody(request, updateRequestSchema);

    const updated = await updateDraftRequestForWorkspace(
      requestId,
      input,
      context
    );

    return apiSuccess(updated);
  });
}
