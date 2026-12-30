import { resolveApiContext } from "@/server/api/request-context";
import { apiSuccess } from "@/server/api/response";
import { withApiErrorHandling } from "@/server/api/route-handler";
import { parseRouteId } from "@/server/api/validation";
import { getRequestHistoryForWorkspace } from "@/server/services/request.service";

export async function GET(
  request: Request,
  routeContext: { params: Promise<{ id: string }> }
) {
  return withApiErrorHandling(async () => {
    const context = await resolveApiContext(request);
    const { id } = await routeContext.params;
    const requestId = parseRouteId(id);

    const events = await getRequestHistoryForWorkspace(requestId, context);

    return apiSuccess({
      requestId,
      events: events.map((event) => ({
        id: event.id,
        fromStatus: event.fromStatus,
        toStatus: event.toStatus,
        actor: {
          id: event.actorId,
          name: event.actorName ?? "Unknown user",
          ...(event.actorRole ? { role: event.actorRole } : {}),
          ...(event.actorAvatarUrl
            ? { avatarUrl: event.actorAvatarUrl }
            : {}),
        },
        occurredAt: event.occurredAt,
      })),
    });
  });
}
