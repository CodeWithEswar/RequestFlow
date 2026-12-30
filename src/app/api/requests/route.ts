import { createRequestSchema } from "@/schemas/request.schema";
import { requestListQuerySchema } from "@/schemas/request-query.schema";
import { resolveApiContext } from "@/server/api/request-context";
import { apiSuccess } from "@/server/api/response";
import { withApiErrorHandling } from "@/server/api/route-handler";
import { parseJsonBody, parseQueryParams } from "@/server/api/validation";
import { buildRequestVisibilityWhere } from "@/server/authorization/request-visibility";
import { toSerializedRequest } from "@/server/mappers/request.mapper";
import { listRequests } from "@/server/repositories/request.repository";
import { createRequestForWorkspace } from "@/server/services/request.service";

export async function GET(request: Request) {
  return withApiErrorHandling(async () => {
    const context = await resolveApiContext(request);
    const query = parseQueryParams(request, requestListQuerySchema);
    const visibilityWhere = buildRequestVisibilityWhere(context.user);

    const result = await listRequests(
      {
        visibilityWhere,
        status: query.status,
        search: query.search,
      },
      {
        page: query.page,
        limit: query.pageSize,
      },
      context.db,
      {
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      }
    );

    return apiSuccess({
      items: result.items.map(toSerializedRequest),
      pagination: {
        page: result.page,
        pageSize: result.limit,
        total: result.total,
        totalPages: result.totalPages,
        hasNextPage: result.page < result.totalPages,
        hasPreviousPage: result.page > 1 && result.totalPages > 0,
      },
    });
  });
}

export async function POST(request: Request) {
  return withApiErrorHandling(async () => {
    const context = await resolveApiContext(request, { requireCsrf: true });
    const input = await parseJsonBody(request, createRequestSchema);
    const created = await createRequestForWorkspace(input, context);

    return apiSuccess(created.request, 201, {
      Location: `/api/requests/${created.request.id}`,
    });
  });
}
