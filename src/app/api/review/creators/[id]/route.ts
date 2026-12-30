import { RequestStatus } from "@prisma/client";
import { USER_ROLES } from "@/constants/roles";
import { resolveApiContext } from "@/server/api/request-context";
import { apiSuccess } from "@/server/api/response";
import { withApiErrorHandling } from "@/server/api/route-handler";
import { parseRouteId } from "@/server/api/validation";
import { toAuthorizationError } from "@/server/authorization/authorization.service";
import { buildRequestVisibilityWhere } from "@/server/authorization/request-visibility";
import { ERROR_CODES } from "@/constants/error-codes";
import { AppError } from "@/server/errors/app-error";

/**
 * Reviewer-scoped Creator profile summary.
 * Strictly enforces Reviewer role and centralized visibility rules so private
 * Draft requests are NEVER counted or exposed.
 */
export async function GET(
  request: Request,
  routeContext: { params: Promise<{ id: string }> }
) {
  return withApiErrorHandling(async () => {
    const context = await resolveApiContext(request);
    if (context.user.role !== USER_ROLES.REVIEWER) {
      throw toAuthorizationError({
        allowed: false,
        reason: "ROLE_NOT_ALLOWED",
      });
    }

    const { id } = await routeContext.params;
    const creatorId = parseRouteId(id);

    const creator = await context.db.user.findUnique({
      where: { id: creatorId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        createdAt: true,
      },
    });

    if (!creator) {
      throw new AppError(ERROR_CODES.NOT_FOUND, "Creator not found.", 404);
    }

    const visibilityWhere = buildRequestVisibilityWhere(context.user);
    const scopedWhere = {
      AND: [visibilityWhere, { createdBy: creatorId }],
    };

    const [grouped, recentRequests] = await Promise.all([
      context.db.request.groupBy({
        by: ["status"],
        where: scopedWhere,
        _count: { status: true },
      }),
      context.db.request.findMany({
        where: scopedWhere,
        select: {
          id: true,
          title: true,
          status: true,
          updatedAt: true,
        },
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        take: 5,
      }),
    ]);

    const counts = {
      submitted: 0,
      approved: 0,
      rejected: 0,
      cancelled: 0,
      total: 0,
    };

    for (const row of grouped) {
      if (row.status === RequestStatus.Submitted) {
        counts.submitted = row._count.status;
      } else if (row.status === RequestStatus.Approved) {
        counts.approved = row._count.status;
      } else if (row.status === RequestStatus.Rejected) {
        counts.rejected = row._count.status;
      } else if (row.status === RequestStatus.Cancelled) {
        counts.cancelled = row._count.status;
      }
      counts.total += row._count.status;
    }

    return apiSuccess({
      creator: {
        id: creator.id,
        name: creator.name,
        email: creator.email,
        role: creator.role,
        avatarUrl: creator.avatarUrl,
        memberSince: creator.createdAt.toISOString(),
      },
      stats: counts,
      recentRequests: recentRequests.map((item) => ({
        id: item.id,
        title: item.title,
        status: item.status,
        updatedAt: item.updatedAt.toISOString(),
      })),
    });
  });
}
