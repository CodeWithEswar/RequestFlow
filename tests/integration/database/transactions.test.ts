import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RequestStatus, UserRole } from "@prisma/client";
import {
  createIsolatedTestDatabase,
  type IsolatedTestDatabase,
} from "../../helpers/test-db";
import {
  createRequestWithInitialEvent,
  transitionRequestStatusWithEvent,
} from "@/server/repositories/request-persistence";
import { findWorkflowEventsByRequestId } from "@/server/repositories/workflow-event.repository";
import { AppError } from "@/server/errors/app-error";

describe("Transactions and optimistic concurrency", () => {
  let testDb: IsolatedTestDatabase;
  let creatorId: string;
  let reviewerId: string;

  beforeEach(async () => {
    testDb = createIsolatedTestDatabase();

    const creator = await testDb.prisma.user.create({
      data: {
        name: "Creator",
        email: "tx-creator@example.com",
        role: UserRole.Creator,
      },
    });
    const reviewer = await testDb.prisma.user.create({
      data: {
        name: "Reviewer",
        email: "tx-reviewer@example.com",
        role: UserRole.Reviewer,
      },
    });

    creatorId = creator.id;
    reviewerId = reviewer.id;
  });

  afterEach(async () => {
    await testDb.cleanup();
  });

  it("atomically creates a Draft request and its initial WorkflowEvent", async () => {
    const { request, event } = await createRequestWithInitialEvent(
      {
        title: "Laptop upgrade",
        description: "Upgrade RAM to 32GB.",
        createdBy: creatorId,
      },
      testDb.prisma
    );

    expect(request.status).toBe(RequestStatus.Draft);
    expect(event.requestId).toBe(request.id);
    expect(event.fromStatus).toBeNull();
    expect(event.toStatus).toBe(RequestStatus.Draft);
    expect(event.actorId).toBe(creatorId);
  });

  it("rolls back request creation if initial event creation fails", async () => {
    const originalTransaction = testDb.prisma.$transaction.bind(testDb.prisma);
    const spy = vi
      .spyOn(testDb.prisma, "$transaction")
      .mockImplementationOnce(async (callback) => {
        if (typeof callback !== "function") {
          throw new Error("Expected interactive transaction");
        }
        return originalTransaction(async (tx) => {
          vi.spyOn(tx.workflowEvent, "create").mockRejectedValueOnce(
            new Error("Simulated event insert failure")
          );
          return callback(tx);
        });
      });

    await expect(
      createRequestWithInitialEvent(
        {
          title: "Should rollback",
          description: "Request must not persist when event insert fails.",
          createdBy: creatorId,
        },
        testDb.prisma
      )
    ).rejects.toThrow("Simulated event insert failure");

    spy.mockRestore();

    const remainingRequests = await testDb.prisma.request.count();
    const remainingEvents = await testDb.prisma.workflowEvent.count();
    expect(remainingRequests).toBe(0);
    expect(remainingEvents).toBe(0);
  });

  it("conditionally updates status and records event atomically", async () => {
    const { request } = await createRequestWithInitialEvent(
      {
        title: "Software access",
        description: "Access to CI dashboard.",
        createdBy: creatorId,
      },
      testDb.prisma
    );

    const result = await transitionRequestStatusWithEvent(
      {
        requestId: request.id,
        expectedStatus: RequestStatus.Draft,
        newStatus: RequestStatus.Submitted,
        actorId: creatorId,
      },
      testDb.prisma
    );

    expect(result.status).toBe("updated");
    if (result.status === "updated") {
      expect(result.request.status).toBe(RequestStatus.Submitted);
      expect(result.event.fromStatus).toBe(RequestStatus.Draft);
      expect(result.event.toStatus).toBe(RequestStatus.Submitted);
    }

    const events = await findWorkflowEventsByRequestId(
      request.id,
      testDb.prisma
    );
    expect(events).toHaveLength(2);
  });

  it("rolls back status update if event insertion fails", async () => {
    const { request } = await createRequestWithInitialEvent(
      {
        title: "Rollback status test",
        description: "Invalid actor FK should abort the transaction.",
        createdBy: creatorId,
      },
      testDb.prisma
    );

    await expect(
      transitionRequestStatusWithEvent(
        {
          requestId: request.id,
          expectedStatus: RequestStatus.Draft,
          newStatus: RequestStatus.Submitted,
          actorId: "missing-actor-id",
        },
        testDb.prisma
      )
    ).rejects.toBeInstanceOf(AppError);

    const reloaded = await testDb.prisma.request.findUnique({
      where: { id: request.id },
    });
    expect(reloaded?.status).toBe(RequestStatus.Draft);

    const events = await findWorkflowEventsByRequestId(
      request.id,
      testDb.prisma
    );
    expect(events).toHaveLength(1);
  });

  it("returns explicit conflict for stale expected status and not_found for missing request", async () => {
    const missing = await transitionRequestStatusWithEvent(
      {
        requestId: "nonexistent-request-id",
        expectedStatus: RequestStatus.Draft,
        newStatus: RequestStatus.Submitted,
        actorId: creatorId,
      },
      testDb.prisma
    );
    expect(missing).toEqual({ status: "not_found" });

    const { request } = await createRequestWithInitialEvent(
      {
        title: "Conflict test",
        description: "Simulate stale client state.",
        createdBy: creatorId,
      },
      testDb.prisma
    );

    const stale = await transitionRequestStatusWithEvent(
      {
        requestId: request.id,
        expectedStatus: RequestStatus.Submitted,
        newStatus: RequestStatus.Approved,
        actorId: reviewerId,
      },
      testDb.prisma
    );
    expect(stale).toEqual({
      status: "conflict",
      currentStatus: RequestStatus.Draft,
    });
  });

  it("allows only one winner when competing status updates run concurrently", async () => {
    const { request } = await createRequestWithInitialEvent(
      {
        title: "Race condition test",
        description: "Only one of approve or reject may succeed.",
        createdBy: creatorId,
      },
      testDb.prisma
    );

    await transitionRequestStatusWithEvent(
      {
        requestId: request.id,
        expectedStatus: RequestStatus.Draft,
        newStatus: RequestStatus.Submitted,
        actorId: creatorId,
      },
      testDb.prisma
    );

    const [approveResult, rejectResult] = await Promise.all([
      transitionRequestStatusWithEvent(
        {
          requestId: request.id,
          expectedStatus: RequestStatus.Submitted,
          newStatus: RequestStatus.Approved,
          actorId: reviewerId,
        },
        testDb.prisma
      ),
      transitionRequestStatusWithEvent(
        {
          requestId: request.id,
          expectedStatus: RequestStatus.Submitted,
          newStatus: RequestStatus.Rejected,
          actorId: reviewerId,
        },
        testDb.prisma
      ),
    ]);

    const outcomes = [approveResult.status, rejectResult.status].sort();
    expect(outcomes).toEqual(["conflict", "updated"]);

    const events = await findWorkflowEventsByRequestId(
      request.id,
      testDb.prisma
    );
    // Draft (create) + Submitted + exactly ONE terminal outcome event
    expect(events).toHaveLength(3);
  });
});
