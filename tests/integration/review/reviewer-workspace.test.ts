import { AuthSource, RequestStatus, UserRole } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  approveRequestForWorkspace,
  cancelRequestForWorkspace,
  createRequestForWorkspace,
  getRequestByIdForWorkspace,
  rejectRequestForWorkspace,
  submitRequestForWorkspace,
} from "@/server/services/request.service";
import {
  listDecisionHistoryForWorkspace,
  listReviewQueueForWorkspace,
} from "@/server/services/review.service";
import type { WorkspaceContext } from "@/server/workspace/workspace-context";
import {
  createIsolatedTestDatabase,
  type IsolatedTestDatabase,
} from "../../helpers/test-db";

describe("Phase 11 Reviewer workspace E2E, RBAC, decision history, concurrency & isolation", () => {
  let localDb: IsolatedTestDatabase;
  let cloudDb: IsolatedTestDatabase;

  beforeEach(() => {
    localDb = createIsolatedTestDatabase();
    cloudDb = createIsolatedTestDatabase();
  });

  afterEach(async () => {
    await localDb.cleanup();
    await cloudDb.cleanup();
  });

  async function seedUser(
    targetDb: IsolatedTestDatabase,
    id: string,
    role: UserRole,
    email: string,
    name: string
  ) {
    return targetDb.prisma.user.create({
      data: { id, role, email, name, authSource: AuthSource.demo },
    });
  }

  function makeContext(
    targetDb: IsolatedTestDatabase,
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
      db: targetDb.prisma,
    };
  }

  it("executes Flows A (Approve), B (Reject), C (Cancel before decision), and verifies Decision History scopes", async () => {
    const creator = await seedUser(localDb, "u-c", UserRole.Creator, "c@example.com", "Creator One");
    const revA = await seedUser(localDb, "u-ra", UserRole.Reviewer, "ra@example.com", "Reviewer A");
    const revB = await seedUser(localDb, "u-rb", UserRole.Reviewer, "rb@example.com", "Reviewer B");

    const ctxC = makeContext(localDb, "local", creator);
    const ctxRA = makeContext(localDb, "local", revA);
    const ctxRB = makeContext(localDb, "local", revB);

    // Private draft (must NEVER appear in Reviewer queue)
    const privateDraft = await createRequestForWorkspace(
      { title: "Private Draft", description: "Hidden from reviewers" },
      ctxC
    );

    // Flow A: Create -> Submit -> Approve by Reviewer A
    const reqA = await createRequestForWorkspace(
      { title: "Laptop Upgrade", description: "Needs faster laptop" },
      ctxC
    );
    await submitRequestForWorkspace(reqA.request.id, ctxC);

    // Flow B: Create -> Submit -> Reject by Reviewer B
    const reqB = await createRequestForWorkspace(
      { title: "Travel Request", description: "Conference trip" },
      ctxC
    );
    await submitRequestForWorkspace(reqB.request.id, ctxC);

    // Flow C: Create -> Submit -> Cancel by Creator before decision
    const reqC = await createRequestForWorkspace(
      { title: "Old Accessory", description: "No longer needed" },
      ctxC
    );
    await submitRequestForWorkspace(reqC.request.id, ctxC);
    await cancelRequestForWorkspace(reqC.request.id, ctxC);

    // Queue hides private draft, shows 2 pending requests oldest-first
    const pendingQueue = await listReviewQueueForWorkspace(ctxRA, {
      status: "Submitted",
      sort: "oldestSubmitted",
      page: 1,
      pageSize: 20,
    });
    expect(pendingQueue.items.map((i) => i.id)).toEqual([
      reqA.request.id,
      reqB.request.id,
    ]);
    expect(pendingQueue.items.map((i) => i.id)).not.toContain(
      privateDraft.request.id
    );
    expect(pendingQueue.items[0]?.creatorName).toBe("Creator One");
    expect(pendingQueue.items[0]?.submissionTimestampSource).toBe("event");

    // Search matches Creator name
    const searched = await listReviewQueueForWorkspace(ctxRA, {
      status: "all",
      search: "Creator One",
      sort: "oldestSubmitted",
      page: 1,
      pageSize: 20,
    });
    expect(searched.items).toHaveLength(3); // reqA, reqB, and submitted-then-cancelled reqC

    // Approve reqA as Reviewer A; Reject reqB as Reviewer B
    await approveRequestForWorkspace(reqA.request.id, ctxRA);
    await rejectRequestForWorkspace(reqB.request.id, ctxRB);

    // Attempting to approve cancelled reqC fails with 409
    await expect(
      approveRequestForWorkspace(reqC.request.id, ctxRA)
    ).rejects.toMatchObject({ statusCode: 409 });

    // Decision history: all vs personal scope
    const allHistory = await listDecisionHistoryForWorkspace(ctxRA, {
      scope: "all",
      page: 1,
      pageSize: 20,
    });
    expect(allHistory.items).toHaveLength(2);

    const myHistoryA = await listDecisionHistoryForWorkspace(ctxRA, {
      scope: "mine",
      page: 1,
      pageSize: 20,
    });
    expect(myHistoryA.items).toHaveLength(1);
    expect(myHistoryA.items[0]?.requestId).toBe(reqA.request.id);
    expect(myHistoryA.items[0]?.decision).toBe("Approved");
    expect(myHistoryA.items[0]?.actor.name).toBe("Reviewer A");

    const myHistoryB = await listDecisionHistoryForWorkspace(ctxRB, {
      scope: "mine",
      page: 1,
      pageSize: 20,
    });
    expect(myHistoryB.items).toHaveLength(1);
    expect(myHistoryB.items[0]?.requestId).toBe(reqB.request.id);
    expect(myHistoryB.items[0]?.decision).toBe("Rejected");

    // Creator now sees authoritative Approved status
    const finalA = await getRequestByIdForWorkspace(reqA.request.id, ctxC);
    expect(finalA.request.status).toBe(RequestStatus.Approved);
  });

  it("enforces RBAC (Flow D) and prevents cross-workspace access (Flow F)", async () => {
    const creator = await seedUser(localDb, "u-c", UserRole.Creator, "c@example.com", "Creator");
    const rev = await seedUser(localDb, "u-r", UserRole.Reviewer, "r@example.com", "Reviewer");
    const cloudRev = await seedUser(cloudDb, "u-r", UserRole.Reviewer, "r@example.com", "Cloud Reviewer");

    const ctxC = makeContext(localDb, "local", creator);
    const ctxR = makeContext(localDb, "local", rev);
    const ctxCloudR = makeContext(cloudDb, "cloud", cloudRev);

    // Creator cannot access Reviewer queue or decision history (403)
    await expect(
      listReviewQueueForWorkspace(ctxC, {
        status: "Submitted",
        sort: "oldestSubmitted",
        page: 1,
        pageSize: 20,
      })
    ).rejects.toMatchObject({ statusCode: 403 });

    await expect(
      listDecisionHistoryForWorkspace(ctxC, {
        scope: "all",
        page: 1,
        pageSize: 20,
      })
    ).rejects.toMatchObject({ statusCode: 403 });

    // Local submitted request is invisible to Cloud Reviewer even with same user ID
    const req = await createRequestForWorkspace(
      { title: "Local Only", description: "Isolated" },
      ctxC
    );
    await submitRequestForWorkspace(req.request.id, ctxC);

    await expect(
      approveRequestForWorkspace(req.request.id, ctxCloudR)
    ).rejects.toMatchObject({ statusCode: 404 });

    const cloudQueue = await listReviewQueueForWorkspace(ctxCloudR, {
      status: "all",
      sort: "oldestSubmitted",
      page: 1,
      pageSize: 20,
    });
    expect(cloudQueue.items).toEqual([]);

    // Creator cannot approve their own request (403)
    await expect(
      approveRequestForWorkspace(req.request.id, ctxC)
    ).rejects.toMatchObject({ statusCode: 403 });

    // Reviewer cannot cancel Creator's request (403)
    await expect(
      cancelRequestForWorkspace(req.request.id, ctxR)
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it("allows only one winner under concurrent decisions (Flow E: approve vs reject)", async () => {
    const creator = await seedUser(localDb, "u-c", UserRole.Creator, "c@example.com", "Creator");
    const revA = await seedUser(localDb, "u-ra", UserRole.Reviewer, "ra@example.com", "Reviewer A");
    const revB = await seedUser(localDb, "u-rb", UserRole.Reviewer, "rb@example.com", "Reviewer B");

    const ctxC = makeContext(localDb, "local", creator);
    const ctxRA = makeContext(localDb, "local", revA);
    const ctxRB = makeContext(localDb, "local", revB);

    const req = await createRequestForWorkspace(
      { title: "Concurrent Decision", description: "Race test" },
      ctxC
    );
    await submitRequestForWorkspace(req.request.id, ctxC);

    const results = await Promise.allSettled([
      approveRequestForWorkspace(req.request.id, ctxRA),
      rejectRequestForWorkspace(req.request.id, ctxRB),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const decisionEvents = await localDb.prisma.workflowEvent.findMany({
      where: {
        requestId: req.request.id,
        toStatus: { in: [RequestStatus.Approved, RequestStatus.Rejected] },
      },
    });
    expect(decisionEvents).toHaveLength(1);
  });
});
