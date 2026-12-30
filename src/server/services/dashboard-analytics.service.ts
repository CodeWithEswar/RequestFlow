import "server-only";

import { RequestStatus, type Prisma } from "@prisma/client";
import { USER_ROLES } from "@/constants/roles";
import { buildRequestVisibilityWhere } from "@/server/authorization/request-visibility";
import { getRequestStatusSummary } from "@/server/repositories/request.repository";
import type { WorkspaceContext } from "@/server/workspace/workspace-context";
import type { DashboardAnalyticsQuery } from "@/features/dashboard/schemas/dashboard-query.schema";
import {
  buildActivitySeries,
  calculateApprovalRate,
  calculateAverageDecisionTimeMs,
  calculateComparison,
  calculatePendingAgeMs,
  calculatePercentage,
  calculateRejectionRate,
  resolveDateRangeBounds,
  type DecisionDurationSample,
} from "@/features/dashboard/utils/analytics-calculations";
import type {
  DashboardAnalyticsResponse,
  DashboardPendingQueueItem,
  DashboardStatusDatum,
} from "@/types/dashboard";

const ALL_STATUSES: readonly RequestStatus[] = [
  RequestStatus.Draft,
  RequestStatus.Submitted,
  RequestStatus.Approved,
  RequestStatus.Rejected,
  RequestStatus.Cancelled,
];

const REVIEWER_STATUSES: readonly RequestStatus[] = [
  RequestStatus.Submitted,
  RequestStatus.Approved,
  RequestStatus.Rejected,
  RequestStatus.Cancelled,
];

function buildEventRangeFilter(
  start: Date | null,
  end: Date | null
): Prisma.DateTimeFilter | undefined {
  if (!start && !end) return undefined;
  return {
    ...(start ? { gte: start } : {}),
    ...(end ? { lt: end } : {}),
  };
}

function summarizePeriodEvents(
  events: readonly { fromStatus: RequestStatus | null; toStatus: RequestStatus }[]
) {
  let created = 0;
  let submitted = 0;
  let approved = 0;
  let rejected = 0;
  let cancelled = 0;

  for (const event of events) {
    if (event.fromStatus === null && event.toStatus === RequestStatus.Draft) {
      created += 1;
    } else if (event.toStatus === RequestStatus.Submitted) {
      submitted += 1;
    } else if (event.toStatus === RequestStatus.Approved) {
      approved += 1;
    } else if (event.toStatus === RequestStatus.Rejected) {
      rejected += 1;
    } else if (event.toStatus === RequestStatus.Cancelled) {
      cancelled += 1;
    }
  }

  return {
    created,
    submitted,
    approved,
    rejected,
    cancelled,
    decided: approved + rejected,
  };
}

/**
 * Computes authorized, event-driven dashboard analytics scoped strictly to the
 * verified `WorkspaceContext`.
 *
 * Security invariants:
 * - Visibility scope (`buildRequestVisibilityWhere`) is applied BEFORE every
 *   aggregation, event query, and preview query.
 * - Request descriptions are never fetched for analytics.
 * - Global Reviewer counts are kept strictly separate from `myDecisions`.
 */
export async function getDashboardAnalyticsForWorkspace(
  context: WorkspaceContext,
  query: DashboardAnalyticsQuery,
  now: Date = new Date()
): Promise<DashboardAnalyticsResponse> {
  const { user, workspace, db } = context;
  const isReviewer = user.role === USER_ROLES.REVIEWER;
  const visibilityWhere = buildRequestVisibilityWhere(user);
  const bounds = resolveDateRangeBounds(query.range, now, query.from, query.to);

  const createdAtFilter = buildEventRangeFilter(bounds.start, bounds.end);
  const occurredAtFilter = buildEventRangeFilter(bounds.start, bounds.end);
  const previousOccurredAtFilter = buildEventRangeFilter(
    bounds.previousStart,
    bounds.previousEnd
  );

  // Execute independent authorized queries concurrently without N+1 calls.
  const [
    currentSummary,
    periodDistributionRows,
    periodEvents,
    previousEvents,
    decidedRequestsWithEvents,
    pendingSubmittedRequests,
    recentRequestsRows,
  ] = await Promise.all([
    // 1. Current authoritative workspace totals
    getRequestStatusSummary({ visibilityWhere }, db),

    // 2. Distribution of requests created within the selected period
    db.request.groupBy({
      by: ["status"],
      where: createdAtFilter
        ? { AND: [visibilityWhere, { createdAt: createdAtFilter }] }
        : visibilityWhere,
      _count: { status: true },
    }),

    // 3. Workflow events inside the selected period (minimal projection)
    db.workflowEvent.findMany({
      where: {
        request: visibilityWhere,
        ...(occurredAtFilter ? { occurredAt: occurredAtFilter } : {}),
      },
      select: {
        fromStatus: true,
        toStatus: true,
        actorId: true,
        occurredAt: true,
      },
      orderBy: [{ occurredAt: "asc" }, { id: "asc" }],
      take: 10_000,
    }),

    // 4. Preceding equivalent period events (only when bounded)
    previousOccurredAtFilter
      ? db.workflowEvent.findMany({
          where: {
            request: visibilityWhere,
            occurredAt: previousOccurredAtFilter,
          },
          select: {
            fromStatus: true,
            toStatus: true,
          },
          take: 10_000,
        })
      : Promise.resolve(null),

    // 5. Minimal event timestamps for average decision turnaround inside period
    db.request.findMany({
      where: {
        AND: [
          visibilityWhere,
          { status: { in: [RequestStatus.Approved, RequestStatus.Rejected] } },
          occurredAtFilter
            ? {
                workflowEvents: {
                  some: {
                    toStatus: {
                      in: [RequestStatus.Approved, RequestStatus.Rejected],
                    },
                    occurredAt: occurredAtFilter,
                  },
                },
              }
            : {},
        ],
      },
      select: {
        id: true,
        workflowEvents: {
          select: { toStatus: true, occurredAt: true },
          orderBy: [{ occurredAt: "asc" }, { id: "asc" }],
        },
      },
      take: 1_000,
    }),

    // 6. Currently pending Submitted requests (always current, independent of range)
    db.request.findMany({
      where: {
        AND: [visibilityWhere, { status: RequestStatus.Submitted }],
      },
      select: {
        id: true,
        title: true,
        createdAt: true,
        creator: { select: { name: true, avatarUrl: true } },
        workflowEvents: {
          where: { toStatus: RequestStatus.Submitted },
          select: { occurredAt: true },
          orderBy: [{ occurredAt: "desc" }, { id: "desc" }],
          take: 1,
        },
      },
      take: 200,
    }),

    // 7. Recent authorized requests preview (no descriptions)
    db.request.findMany({
      where: visibilityWhere,
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        ...(isReviewer ? { creator: { select: { name: true } } } : {}),
      },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      take: 5,
    }),
  ]);

  // Build period status distribution strictly for permitted statuses.
  const permittedStatuses = isReviewer ? REVIEWER_STATUSES : ALL_STATUSES;
  const periodCounts = new Map<RequestStatus, number>();
  for (const status of permittedStatuses) {
    periodCounts.set(status, 0);
  }
  let periodDistributionTotal = 0;
  for (const row of periodDistributionRows) {
    if (!periodCounts.has(row.status)) continue;
    periodCounts.set(row.status, row._count.status);
    periodDistributionTotal += row._count.status;
  }

  const statusDistributionItems: DashboardStatusDatum[] =
    permittedStatuses.map((status) => {
      const count = periodCounts.get(status) ?? 0;
      return {
        status,
        count,
        percentage: calculatePercentage(count, periodDistributionTotal),
      };
    });

  // Event-driven activity & outcomes
  const activitySeries = buildActivitySeries(periodEvents, bounds);
  const currentPeriodCounts = summarizePeriodEvents(periodEvents);
  const previousPeriodCounts = previousEvents
    ? summarizePeriodEvents(previousEvents)
    : null;

  // Reviewer personal decisions inside the selected period
  let myDecisions: DashboardAnalyticsResponse["myDecisions"];
  if (isReviewer) {
    let myApproved = 0;
    let myRejected = 0;
    for (const event of periodEvents) {
      if (event.actorId !== user.id) continue;
      if (event.toStatus === RequestStatus.Approved) myApproved += 1;
      else if (event.toStatus === RequestStatus.Rejected) myRejected += 1;
    }
    myDecisions = {
      approved: myApproved,
      rejected: myRejected,
      total: myApproved + myRejected,
    };
  }

  // Average decision turnaround (decidedAt - submittedAt)
  const durationSamples: DecisionDurationSample[] = [];
  for (const req of decidedRequestsWithEvents) {
    const submittedEvent = [...req.workflowEvents]
      .reverse()
      .find((e) => e.toStatus === RequestStatus.Submitted);
    const decisionEvent = [...req.workflowEvents]
      .reverse()
      .find(
        (e) =>
          e.toStatus === RequestStatus.Approved ||
          e.toStatus === RequestStatus.Rejected
      );
    if (submittedEvent && decisionEvent) {
      durationSamples.push({
        submittedAt: submittedEvent.occurredAt,
        decidedAt: decisionEvent.occurredAt,
      });
    }
  }
  const { averageMs: averageDecisionTimeMs, sampleCount: decisionSampleCount } =
    calculateAverageDecisionTimeMs(durationSamples);

  // Pending review queue sorted oldest-first using authoritative submission event timestamp
  const pendingItems: DashboardPendingQueueItem[] = pendingSubmittedRequests
    .map((req) => {
      const subEvent = req.workflowEvents[0];
      const submittedAtDate = subEvent?.occurredAt ?? req.createdAt;
      const waitingMs = calculatePendingAgeMs(submittedAtDate, now) ?? 0;
      return {
        id: req.id,
        title: req.title,
        creatorName: req.creator.name,
        creatorAvatarUrl: req.creator.avatarUrl,
        submittedAt: submittedAtDate.toISOString(),
        waitingMs,
        submissionTimestampSource: subEvent
        ? ("event" as const)
        : ("created_fallback" as const),
      };
    })
    .sort((a, b) => b.waitingMs - a.waitingMs);

  const oldestPending = pendingItems[0] ?? null;

  return {
    scope: {
      role: user.role,
      workspace,
    },
    dateRange: {
      key: bounds.key,
      label: bounds.label,
      start: bounds.start ? bounds.start.toISOString() : null,
      end: bounds.end ? bounds.end.toISOString() : null,
      previousStart: bounds.previousStart
        ? bounds.previousStart.toISOString()
        : null,
      previousEnd: bounds.previousEnd ? bounds.previousEnd.toISOString() : null,
      bucketInterval: bounds.bucketInterval,
    },
    currentTotals: {
      total: currentSummary.total,
      byStatus: currentSummary.byStatus,
    },
    statusDistribution: {
      total: periodDistributionTotal,
      items: statusDistributionItems,
    },
    activitySeries,
    outcomes: {
      approved: currentPeriodCounts.approved,
      rejected: currentPeriodCounts.rejected,
      cancelled: currentPeriodCounts.cancelled,
      decidedTotal: currentPeriodCounts.decided,
      approvalRate: calculateApprovalRate(
        currentPeriodCounts.approved,
        currentPeriodCounts.rejected
      ),
      rejectionRate: calculateRejectionRate(
        currentPeriodCounts.approved,
        currentPeriodCounts.rejected
      ),
    },
    ...(myDecisions ? { myDecisions } : {}),
    processing: {
      averageDecisionTimeMs,
      decisionSampleCount,
      pendingCount: pendingItems.length,
      oldestPendingAgeMs: oldestPending ? oldestPending.waitingMs : null,
      oldestPendingRequestId: oldestPending ? oldestPending.id : null,
      oldestPendingTitle: oldestPending ? oldestPending.title : null,
    },
    comparisons: previousPeriodCounts
      ? {
          created: calculateComparison(
            currentPeriodCounts.created,
            previousPeriodCounts.created
          ),
          submitted: calculateComparison(
            currentPeriodCounts.submitted,
            previousPeriodCounts.submitted
          ),
          decided: calculateComparison(
            currentPeriodCounts.decided,
            previousPeriodCounts.decided
          ),
        }
      : null,
    recentRequests: recentRequestsRows.map((row) => ({
      id: row.id,
      title: row.title,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      ...(isReviewer && "creator" in row && row.creator
        ? { creatorName: (row.creator as { name: string }).name }
        : {}),
    })),
    pendingQueue: isReviewer ? pendingItems.slice(0, 5) : [],
    dataAvailability: {
      hasAnyRequests: currentSummary.total > 0,
      hasPeriodEvents: periodEvents.length > 0,
      hasDecisionDurations: decisionSampleCount > 0,
      hasComparisons: Boolean(previousPeriodCounts),
    },
    generatedAt: now.toISOString(),
  };
}
