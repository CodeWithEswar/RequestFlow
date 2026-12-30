import { AuthSource, RequestStatus, UserRole } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getDashboardAnalyticsForWorkspace } from "@/server/services/dashboard-analytics.service";
import type { WorkspaceContext } from "@/server/workspace/workspace-context";
import {
  createIsolatedTestDatabase,
  type IsolatedTestDatabase,
} from "../../helpers/test-db";

describe("dashboard analytics service integration", () => {
  let localDb: IsolatedTestDatabase;
  let cloudDb: IsolatedTestDatabase;

  beforeEach(async () => {
    localDb = createIsolatedTestDatabase();
    cloudDb = createIsolatedTestDatabase();
  });

  afterEach(async () => {
    await localDb.cleanup();
    await cloudDb.cleanup();
  });

  async function seedUser(
    db: IsolatedTestDatabase,
    id: string,
    role: UserRole,
    email: string,
    name: string
  ) {
    return db.prisma.user.create({
      data: {
        id,
        name,
        email,
        role,
        authSource: AuthSource.demo,
      },
    });
  }

  function makeContext(
    db: IsolatedTestDatabase,
    workspace: "local" | "cloud",
    user: { id: string; name: string; email: string; role: UserRole }
  ): WorkspaceContext {
    return {
      workspace,
      authSource: workspace === "local" ? "demo" : "supabase",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: null,
        role: user.role,
        authSource: workspace === "local" ? "demo" : "supabase",
        workspace,
      },
      role: user.role,
      db: db.prisma,
    };
  }

  it("handles empty databases gracefully without NaN or errors", async () => {
    const creator = await seedUser(
      localDb,
      "u-creator",
      UserRole.Creator,
      "creator@example.com",
      "Demo Creator"
    );
    const analytics = await getDashboardAnalyticsForWorkspace(
      makeContext(localDb, "local", creator),
      { range: "30d" },
      new Date("2026-12-30T12:00:00.000Z")
    );

    expect(analytics.currentTotals.total).toBe(0);
    expect(analytics.outcomes.approvalRate).toBeNull();
    expect(analytics.outcomes.rejectionRate).toBeNull();
    expect(analytics.processing.averageDecisionTimeMs).toBeNull();
    expect(analytics.processing.oldestPendingAgeMs).toBeNull();
    expect(analytics.dataAvailability.hasAnyRequests).toBe(false);
    expect(analytics.pendingQueue).toEqual([]);
    expect(analytics.recentRequests).toEqual([]);
  });

  it("scopes Creator vs Reviewer analytics, separates myDecisions, and isolates workspaces", async () => {
    const now = new Date("2026-12-30T12:00:00.000Z");

    const creator = await seedUser(
      localDb,
      "u-creator",
      UserRole.Creator,
      "c@example.com",
      "Creator One"
    );
    const reviewerA = await seedUser(
      localDb,
      "u-rev-a",
      UserRole.Reviewer,
      "ra@example.com",
      "Reviewer A"
    );
    const reviewerB = await seedUser(
      localDb,
      "u-rev-b",
      UserRole.Reviewer,
      "rb@example.com",
      "Reviewer B"
    );

    // 1. Private Draft (hidden from Reviewers)
    await localDb.prisma.request.create({
      data: {
        id: "req-draft",
        title: "Private Draft",
        description: "Hidden",
        status: RequestStatus.Draft,
        createdBy: creator.id,
        createdAt: new Date("2026-12-28T10:00:00.000Z"),
        workflowEvents: {
          create: {
            actorId: creator.id,
            fromStatus: null,
            toStatus: RequestStatus.Draft,
            occurredAt: new Date("2026-12-28T10:00:00.000Z"),
          },
        },
      },
    });

    // 2. Submitted (pending 2 hours)
    await localDb.prisma.request.create({
      data: {
        id: "req-sub",
        title: "Pending Laptop",
        description: "Waiting",
        status: RequestStatus.Submitted,
        createdBy: creator.id,
        createdAt: new Date("2026-12-20T08:00:00.000Z"),
        workflowEvents: {
          create: [
            {
              actorId: creator.id,
              fromStatus: null,
              toStatus: RequestStatus.Draft,
              occurredAt: new Date("2026-12-20T08:00:00.000Z"),
            },
            {
              actorId: creator.id,
              fromStatus: RequestStatus.Draft,
              toStatus: RequestStatus.Submitted,
              occurredAt: new Date("2026-12-30T10:00:00.000Z"),
            },
          ],
        },
      },
    });

    // 3. Approved by Reviewer A (submitted 4h before approval)
    await localDb.prisma.request.create({
      data: {
        id: "req-app",
        title: "Approved License",
        description: "Done",
        status: RequestStatus.Approved,
        createdBy: creator.id,
        createdAt: new Date("2026-12-25T08:00:00.000Z"),
        workflowEvents: {
          create: [
            {
              actorId: creator.id,
              fromStatus: null,
              toStatus: RequestStatus.Draft,
              occurredAt: new Date("2026-12-25T08:00:00.000Z"),
            },
            {
              actorId: creator.id,
              fromStatus: RequestStatus.Draft,
              toStatus: RequestStatus.Submitted,
              occurredAt: new Date("2026-12-26T08:00:00.000Z"),
            },
            {
              actorId: reviewerA.id,
              fromStatus: RequestStatus.Submitted,
              toStatus: RequestStatus.Approved,
              occurredAt: new Date("2026-12-26T12:00:00.000Z"),
            },
          ],
        },
      },
    });

    // 4. Rejected by Reviewer B (submitted 2h before rejection)
    await localDb.prisma.request.create({
      data: {
        id: "req-rej",
        title: "Rejected Travel",
        description: "Declined",
        status: RequestStatus.Rejected,
        createdBy: creator.id,
        createdAt: new Date("2026-12-27T08:00:00.000Z"),
        workflowEvents: {
          create: [
            {
              actorId: creator.id,
              fromStatus: null,
              toStatus: RequestStatus.Draft,
              occurredAt: new Date("2026-12-27T08:00:00.000Z"),
            },
            {
              actorId: creator.id,
              fromStatus: RequestStatus.Draft,
              toStatus: RequestStatus.Submitted,
              occurredAt: new Date("2026-12-27T09:00:00.000Z"),
            },
            {
              actorId: reviewerB.id,
              fromStatus: RequestStatus.Submitted,
              toStatus: RequestStatus.Rejected,
              occurredAt: new Date("2026-12-27T11:00:00.000Z"),
            },
          ],
        },
      },
    });

    // 5. Cancelled after Draft (must be excluded from Reviewer visibility & approval rates!)
    await localDb.prisma.request.create({
      data: {
        id: "req-can",
        title: "Cancelled Draft",
        description: "Withdrawn",
        status: RequestStatus.Cancelled,
        createdBy: creator.id,
        createdAt: new Date("2026-12-28T08:00:00.000Z"),
        workflowEvents: {
          create: [
            {
              actorId: creator.id,
              fromStatus: null,
              toStatus: RequestStatus.Draft,
              occurredAt: new Date("2026-12-28T08:00:00.000Z"),
            },
            {
              actorId: creator.id,
              fromStatus: RequestStatus.Draft,
              toStatus: RequestStatus.Cancelled,
              occurredAt: new Date("2026-12-28T09:00:00.000Z"),
            },
          ],
        },
      },
    });

    // Seed an unrelated Cloud DB record to confirm zero crossover
    const cloudCreator = await seedUser(
      cloudDb,
      "u-creator",
      UserRole.Creator,
      "cloud@example.com",
      "Cloud Creator"
    );
    await cloudDb.prisma.request.create({
      data: {
        id: "cloud-req-1",
        title: "Cloud Only Request",
        description: "Isolated",
        status: RequestStatus.Approved,
        createdBy: cloudCreator.id,
      },
    });

    const creatorAnalytics = await getDashboardAnalyticsForWorkspace(
      makeContext(localDb, "local", creator),
      { range: "30d" },
      now
    );
    expect(creatorAnalytics.currentTotals.total).toBe(5);
    expect(creatorAnalytics.outcomes.approved).toBe(1);
    expect(creatorAnalytics.outcomes.rejected).toBe(1);
    expect(creatorAnalytics.outcomes.cancelled).toBe(1);
    expect(creatorAnalytics.outcomes.approvalRate).toBe(50);
    expect(creatorAnalytics.outcomes.rejectionRate).toBe(50);
    expect(creatorAnalytics.processing.averageDecisionTimeMs).toBe(3 * 3_600_000); // avg(4h, 2h) = 3h

    const reviewerAnalytics = await getDashboardAnalyticsForWorkspace(
      makeContext(localDb, "local", reviewerA),
      { range: "30d" },
      now
    );
    // Private draft & draft-only cancellation hidden from Reviewer!
    expect(reviewerAnalytics.currentTotals.total).toBe(3);
    expect(
      reviewerAnalytics.statusDistribution.items.map((i) => i.status)
    ).not.toContain(RequestStatus.Draft);
    expect(reviewerAnalytics.outcomes.decidedTotal).toBe(2);
    expect(reviewerAnalytics.myDecisions).toEqual({
      approved: 1,
      rejected: 0,
      total: 1,
    });
    expect(reviewerAnalytics.pendingQueue).toHaveLength(1);
    expect(reviewerAnalytics.pendingQueue[0]?.id).toBe("req-sub");
    expect(reviewerAnalytics.pendingQueue[0]?.creatorName).toBe("Creator One");
    expect(reviewerAnalytics.pendingQueue[0]?.submissionTimestampSource).toBe(
      "event"
    );
    expect(reviewerAnalytics.pendingQueue[0]?.waitingMs).toBe(2 * 3_600_000);

    // Cloud DB remains completely isolated
    const cloudAnalytics = await getDashboardAnalyticsForWorkspace(
      makeContext(cloudDb, "cloud", cloudCreator),
      { range: "30d" },
      now
    );
    expect(cloudAnalytics.currentTotals.total).toBe(1);
    expect(cloudAnalytics.recentRequests[0]?.id).toBe("cloud-req-1");
  });
});
