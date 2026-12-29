import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { RequestStatus, UserRole } from "@prisma/client";
import {
  createIsolatedTestDatabase,
  type IsolatedTestDatabase,
} from "../../helpers/test-db";
import {
  findUserByEmail,
  findUserById,
  findUsersByRole,
} from "@/server/repositories/user.repository";
import {
  countRequests,
  createRequest,
  findRequestById,
  findRequestByIdWithHistory,
  findRequestsByCreator,
  findRequestsByStatus,
  getRequestStatusSummary,
  listRequests,
} from "@/server/repositories/request.repository";
import {
  appendWorkflowEvent,
  countWorkflowEventsByRequestId,
  findWorkflowEventsByRequestId,
} from "@/server/repositories/workflow-event.repository";
import { toSerializedRequest } from "@/server/mappers/request.mapper";
import { toSerializedUser } from "@/server/mappers/user.mapper";
import { toSerializedWorkflowEvent } from "@/server/mappers/workflow-event.mapper";

describe("Repository operations and mappers", () => {
  let testDb: IsolatedTestDatabase;
  let creatorId: string;
  let otherCreatorId: string;
  let reviewerId: string;

  beforeEach(async () => {
    testDb = createIsolatedTestDatabase();

    const creator = await testDb.prisma.user.create({
      data: {
        name: "Creator One",
        email: "creator1@example.com",
        role: UserRole.Creator,
      },
    });
    const otherCreator = await testDb.prisma.user.create({
      data: {
        name: "Creator Two",
        email: "creator2@example.com",
        role: UserRole.Creator,
      },
    });
    const reviewer = await testDb.prisma.user.create({
      data: {
        name: "Reviewer One",
        email: "reviewer1@example.com",
        role: UserRole.Reviewer,
      },
    });

    creatorId = creator.id;
    otherCreatorId = otherCreator.id;
    reviewerId = reviewer.id;
  });

  afterEach(async () => {
    await testDb.cleanup();
  });

  it("finds existing and missing users and filters by role", async () => {
    const byId = await findUserById(creatorId, testDb.prisma);
    expect(byId?.email).toBe("creator1@example.com");

    const missing = await findUserById("missing-id", testDb.prisma);
    expect(missing).toBeNull();

    const byEmail = await findUserByEmail(
      "  CREATOR1@EXAMPLE.COM  ",
      testDb.prisma
    );
    expect(byEmail?.id).toBe(creatorId);

    const creators = await findUsersByRole(UserRole.Creator, testDb.prisma);
    expect(creators).toHaveLength(2);

    const reviewers = await findUsersByRole(UserRole.Reviewer, testDb.prisma);
    expect(reviewers).toHaveLength(1);
    expect(reviewers[0]?.id).toBe(reviewerId);

    const serialized = toSerializedUser(reviewers[0]!);
    expect(typeof serialized.createdAt).toBe("string");
    expect(new Date(serialized.createdAt).toISOString()).toBe(
      serialized.createdAt
    );
  });

  it("supports filtering, pagination, deterministic sorting, counts, and status summaries", async () => {
    const r1 = await testDb.prisma.request.create({
      data: {
        id: "req-1",
        title: "First",
        description: "First desc",
        status: RequestStatus.Draft,
        createdBy: creatorId,
        createdAt: new Date("2026-12-01T10:00:00.000Z"),
      },
    });
    await testDb.prisma.request.create({
      data: {
        id: "req-2",
        title: "Second",
        description: "Second desc",
        status: RequestStatus.Submitted,
        createdBy: creatorId,
        createdAt: new Date("2026-12-02T10:00:00.000Z"),
      },
    });
    await testDb.prisma.request.create({
      data: {
        id: "req-3",
        title: "Third",
        description: "Third desc",
        status: RequestStatus.Submitted,
        createdBy: otherCreatorId,
        createdAt: new Date("2026-12-02T10:00:00.000Z"),
      },
    });
    await testDb.prisma.request.create({
      data: {
        id: "req-4",
        title: "Fourth",
        description: "Fourth desc",
        status: RequestStatus.Approved,
        createdBy: creatorId,
        createdAt: new Date("2026-12-03T10:00:00.000Z"),
      },
    });

    // Creator retrieval
    const creatorPage = await findRequestsByCreator(
      creatorId,
      { page: 1, limit: 2 },
      testDb.prisma
    );
    expect(creatorPage.total).toBe(3);
    expect(creatorPage.totalPages).toBe(2);
    expect(creatorPage.items.map((r) => r.id)).toEqual(["req-4", "req-2"]);

    // Status filter + deterministic tie-break on createdAt
    const submitted = await findRequestsByStatus(
      RequestStatus.Submitted,
      { page: 1, limit: 10 },
      testDb.prisma
    );
    expect(submitted.items.map((r) => r.id)).toEqual(["req-3", "req-2"]);

    // Pagination clamping (negative page / oversized limit)
    const clamped = await listRequests(
      {},
      { page: -5, limit: 999 },
      testDb.prisma
    );
    expect(clamped.page).toBe(1);
    expect(clamped.limit).toBe(100);
    expect(clamped.total).toBe(4);

    // Counts & summaries
    expect(await countRequests({ status: RequestStatus.Submitted }, testDb.prisma)).toBe(2);
    expect(await countRequests({ createdBy: creatorId }, testDb.prisma)).toBe(3);

    const summary = await getRequestStatusSummary({}, testDb.prisma);
    expect(summary.total).toBe(4);
    expect(summary.byStatus).toEqual({
      Draft: 1,
      Submitted: 2,
      Approved: 1,
      Rejected: 0,
      Cancelled: 0,
    });

    const creatorSummary = await getRequestStatusSummary(
      { createdBy: creatorId },
      testDb.prisma
    );
    expect(creatorSummary.total).toBe(3);
    expect(creatorSummary.byStatus.Submitted).toBe(1);

    // Missing vs existing lookup + mapper serialization
    expect(await findRequestById("missing", testDb.prisma)).toBeNull();
    const serialized = toSerializedRequest(r1);
    expect(serialized.createdAt).toBe("2026-12-01T10:00:00.000Z");
  });

  it("retrieves workflow events chronologically and supports include-history fetch", async () => {
    const request = await createRequest(
      {
        title: "VPN access",
        description: "Need staging VPN profile.",
        createdBy: creatorId,
      },
      testDb.prisma
    );

    await appendWorkflowEvent(
      {
        requestId: request.id,
        actorId: creatorId,
        fromStatus: RequestStatus.Draft,
        toStatus: RequestStatus.Submitted,
        occurredAt: new Date("2026-12-10T10:15:00.000Z"),
      },
      testDb.prisma
    );
    await appendWorkflowEvent(
      {
        requestId: request.id,
        actorId: creatorId,
        fromStatus: null,
        toStatus: RequestStatus.Draft,
        occurredAt: new Date("2026-12-10T10:00:00.000Z"),
      },
      testDb.prisma
    );

    const events = await findWorkflowEventsByRequestId(
      request.id,
      testDb.prisma
    );
    expect(events).toHaveLength(2);
    expect(events.map((e) => e.toStatus)).toEqual([
      RequestStatus.Draft,
      RequestStatus.Submitted,
    ]);
    expect(
      await countWorkflowEventsByRequestId(request.id, testDb.prisma)
    ).toBe(2);

    const withHistory = await findRequestByIdWithHistory(
      request.id,
      testDb.prisma
    );
    expect(withHistory?.workflowEvents).toHaveLength(2);

    const serializedEvent = toSerializedWorkflowEvent(events[0]!);
    expect(serializedEvent.requestId).toBe(request.id);
    expect(serializedEvent.occurredAt).toBe("2026-12-10T10:00:00.000Z");
  });
});
