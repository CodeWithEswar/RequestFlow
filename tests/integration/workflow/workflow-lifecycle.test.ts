import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthSource, RequestStatus, UserRole } from "@prisma/client";
import {
  createIsolatedTestDatabase,
  type IsolatedTestDatabase,
} from "../../helpers/test-db";
import type { WorkspaceContext } from "@/server/workspace/workspace-context";
import {
  approveRequestForWorkspace,
  cancelRequestForWorkspace,
  createRequestForWorkspace,
  getRequestByIdForWorkspace,
  getRequestHistoryForWorkspace,
  rejectRequestForWorkspace,
  submitRequestForWorkspace,
} from "@/server/services/request.service";
import { checkHistoryConsistency } from "@/server/workflow/workflow-history.service";
import { executeTransition } from "@/server/workflow/workflow-engine";
import { WORKFLOW_ACTIONS } from "@/constants/workflow-actions";

async function makeUser(
  db: IsolatedTestDatabase,
  data: {
    id?: string;
    name: string;
    email: string;
    role: UserRole;
    authSource: AuthSource;
    authUserId?: string;
  }
) {
  const row = await db.prisma.user.create({ data });
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    avatarUrl: null,
    role: row.role,
    authSource: row.authSource,
  };
}

describe("Centralized workflow lifecycle, concurrency, and workspace isolation", () => {
  let cloudDb: IsolatedTestDatabase;
  let localDb: IsolatedTestDatabase;
  let cloudCreatorCtx: WorkspaceContext;
  let cloudOtherCreatorCtx: WorkspaceContext;
  let cloudReviewerCtx: WorkspaceContext;
  let localCreatorCtx: WorkspaceContext;
  let localReviewerCtx: WorkspaceContext;

  beforeEach(async () => {
    cloudDb = createIsolatedTestDatabase();
    localDb = createIsolatedTestDatabase();

    const cloudCreator = await makeUser(cloudDb, {
      name: "Cloud Creator",
      email: "cc@example.com",
      role: UserRole.Creator,
      authSource: AuthSource.supabase,
      authUserId: "sb-cc",
    });
    const cloudOtherCreator = await makeUser(cloudDb, {
      name: "Other Creator",
      email: "oc@example.com",
      role: UserRole.Creator,
      authSource: AuthSource.supabase,
      authUserId: "sb-oc",
    });
    const cloudReviewer = await makeUser(cloudDb, {
      name: "Cloud Reviewer",
      email: "cr@example.com",
      role: UserRole.Reviewer,
      authSource: AuthSource.supabase,
      authUserId: "sb-cr",
    });

    const localCreator = await makeUser(localDb, {
      id: "seed-user-creator",
      name: "Demo Creator",
      email: "creator@example.com",
      role: UserRole.Creator,
      authSource: AuthSource.demo,
    });
    const localReviewer = await makeUser(localDb, {
      id: "seed-user-reviewer",
      name: "Demo Reviewer",
      email: "reviewer@example.com",
      role: UserRole.Reviewer,
      authSource: AuthSource.demo,
    });

    cloudCreatorCtx = {
      workspace: "cloud",
      authSource: "supabase",
      user: cloudCreator,
      role: cloudCreator.role,
      db: cloudDb.prisma,
    };
    cloudOtherCreatorCtx = {
      workspace: "cloud",
      authSource: "supabase",
      user: cloudOtherCreator,
      role: cloudOtherCreator.role,
      db: cloudDb.prisma,
    };
    cloudReviewerCtx = {
      workspace: "cloud",
      authSource: "supabase",
      user: cloudReviewer,
      role: cloudReviewer.role,
      db: cloudDb.prisma,
    };
    localCreatorCtx = {
      workspace: "local",
      authSource: "demo",
      user: localCreator,
      role: localCreator.role,
      db: localDb.prisma,
    };
    localReviewerCtx = {
      workspace: "local",
      authSource: "demo",
      user: localReviewer,
      role: localReviewer.role,
      db: localDb.prisma,
    };
  });

  afterEach(async () => {
    await cloudDb.cleanup();
    await localDb.cleanup();
  });

  it("executes full lifecycle scenarios A (Approve), B (Reject), C (Cancel Draft), and D (Cancel Submitted)", async () => {
    // Scenario A: Create -> Submit -> Approve
    const { request: a } = await createRequestForWorkspace(
      { title: "Laptop", description: "Need dev laptop." },
      cloudCreatorCtx
    );
    expect(a.status).toBe(RequestStatus.Draft);
    await submitRequestForWorkspace(a.id, cloudCreatorCtx);
    const aApproved = await approveRequestForWorkspace(a.id, cloudReviewerCtx);
    expect(aApproved.request.status).toBe(RequestStatus.Approved);

    const aHistory = await getRequestHistoryForWorkspace(a.id, cloudCreatorCtx);
    expect(aHistory.map((e) => e.toStatus)).toEqual([
      "Draft",
      "Submitted",
      "Approved",
    ]);
    expect(aHistory[2]?.actorName).toBe("Cloud Reviewer");
    expect(
      checkHistoryConsistency(a.id, aApproved.request.status, aHistory)
    ).toEqual({ consistent: true, issues: [] });

    // Scenario B: Create -> Submit -> Reject (terminal)
    const { request: b } = await createRequestForWorkspace(
      { title: "Course", description: "External training." },
      cloudCreatorCtx
    );
    await submitRequestForWorkspace(b.id, cloudCreatorCtx);
    const bRejected = await rejectRequestForWorkspace(b.id, cloudReviewerCtx);
    expect(bRejected.request.status).toBe(RequestStatus.Rejected);
    await expect(
      cancelRequestForWorkspace(b.id, cloudCreatorCtx)
    ).rejects.toMatchObject({ code: "INVALID_TRANSITION", statusCode: 409 });

    // Scenario C: Create -> Cancel
    const { request: c } = await createRequestForWorkspace(
      { title: "Monitor", description: "No longer needed." },
      cloudCreatorCtx
    );
    const cCancelled = await cancelRequestForWorkspace(c.id, cloudCreatorCtx);
    expect(cCancelled.request.status).toBe(RequestStatus.Cancelled);
    // Reviewer cannot read request cancelled directly from Draft
    await expect(
      getRequestByIdForWorkspace(c.id, cloudReviewerCtx)
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });

    // Scenario D: Create -> Submit -> Cancel
    const { request: d } = await createRequestForWorkspace(
      { title: "VPN", description: "Temporary access." },
      cloudCreatorCtx
    );
    await submitRequestForWorkspace(d.id, cloudCreatorCtx);
    await cancelRequestForWorkspace(d.id, cloudCreatorCtx);
    // Reviewer CAN inspect history because it entered review
    const dHistory = await getRequestHistoryForWorkspace(d.id, cloudReviewerCtx);
    expect(dHistory.map((e) => e.toStatus)).toEqual([
      "Draft",
      "Submitted",
      "Cancelled",
    ]);
  });

  it("enforces RBAC, ownership, and hidden-draft protections before transitions", async () => {
    await expect(
      createRequestForWorkspace(
        { title: "Blocked", description: "Reviewer cannot create." },
        cloudReviewerCtx
      )
    ).rejects.toMatchObject({ code: "FORBIDDEN", statusCode: 403 });

    const { request } = await createRequestForWorkspace(
      { title: "Private Draft", description: "Only owner may touch." },
      cloudCreatorCtx
    );

    await expect(
      submitRequestForWorkspace(request.id, cloudOtherCreatorCtx)
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
    await expect(
      cancelRequestForWorkspace(request.id, cloudOtherCreatorCtx)
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
    await expect(
      getRequestHistoryForWorkspace(request.id, cloudOtherCreatorCtx)
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
    await expect(
      approveRequestForWorkspace(request.id, cloudReviewerCtx)
    ).rejects.toMatchObject({ code: "NOT_FOUND", statusCode: 404 });
    await expect(
      approveRequestForWorkspace(request.id, cloudCreatorCtx)
    ).rejects.toMatchObject({ code: "FORBIDDEN", statusCode: 403 });
    await expect(
      submitRequestForWorkspace(request.id, cloudReviewerCtx)
    ).rejects.toMatchObject({ code: "FORBIDDEN", statusCode: 403 });
  });

  it("rolls back status update if WorkflowEvent insertion fails", async () => {
    const { request } = await createRequestForWorkspace(
      { title: "Atomic test", description: "Event insert failure must rollback." },
      cloudCreatorCtx
    );

    const originalTx = cloudDb.prisma.$transaction.bind(cloudDb.prisma);
    const spy = vi
      .spyOn(cloudDb.prisma, "$transaction")
      .mockImplementationOnce(async (cb) => {
        if (typeof cb !== "function") throw new Error("Expected fn");
        return originalTx(async (tx) => {
          vi.spyOn(tx.workflowEvent, "create").mockRejectedValueOnce(
            new Error("Simulated audit failure")
          );
          return cb(tx);
        });
      });

    await expect(
      executeTransition({
        requestId: request.id,
        action: WORKFLOW_ACTIONS.SUBMIT,
        actorId: cloudCreatorCtx.user.id,
        expectedStatus: RequestStatus.Draft,
        requireOwnerId: cloudCreatorCtx.user.id,
        db: cloudDb.prisma,
      })
    ).rejects.toThrow("Simulated audit failure");

    spy.mockRestore();

    const reloaded = await cloudDb.prisma.request.findUnique({
      where: { id: request.id },
      include: { workflowEvents: true },
    });
    expect(reloaded?.status).toBe(RequestStatus.Draft);
    expect(reloaded?.workflowEvents).toHaveLength(1);
  });

  it("allows only one winner under concurrent approve-vs-reject and duplicate submit", async () => {
    const { request } = await createRequestForWorkspace(
      { title: "Race test", description: "Test optimistic concurrency." },
      cloudCreatorCtx
    );

    // Duplicate submit race
    const submitResults = await Promise.allSettled([
      submitRequestForWorkspace(request.id, cloudCreatorCtx),
      submitRequestForWorkspace(request.id, cloudCreatorCtx),
    ]);
    expect(submitResults.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(submitResults.filter((r) => r.status === "rejected")).toHaveLength(1);

    // Concurrent Approve vs Reject race
    const decisionResults = await Promise.allSettled([
      approveRequestForWorkspace(request.id, cloudReviewerCtx),
      rejectRequestForWorkspace(request.id, cloudReviewerCtx),
    ]);
    expect(decisionResults.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(decisionResults.filter((r) => r.status === "rejected")).toHaveLength(1);

    const history = await getRequestHistoryForWorkspace(
      request.id,
      cloudReviewerCtx
    );
    expect(history).toHaveLength(3);
  });

  it("isolates Cloud and Local workflow mutations even with identical request IDs", async () => {
    await cloudDb.prisma.request.create({
      data: {
        id: "same-req-id",
        title: "Cloud Laptop",
        description: "In Cloud DB.",
        status: RequestStatus.Draft,
        createdBy: cloudCreatorCtx.user.id,
        workflowEvents: {
          create: {
            actorId: cloudCreatorCtx.user.id,
            fromStatus: null,
            toStatus: RequestStatus.Draft,
          },
        },
      },
    });
    await localDb.prisma.request.create({
      data: {
        id: "same-req-id",
        title: "Local Laptop",
        description: "In Local DB.",
        status: RequestStatus.Draft,
        createdBy: localCreatorCtx.user.id,
        workflowEvents: {
          create: {
            actorId: localCreatorCtx.user.id,
            fromStatus: null,
            toStatus: RequestStatus.Draft,
          },
        },
      },
    });

    // Submit & approve ONLY in Local workspace
    await submitRequestForWorkspace("same-req-id", localCreatorCtx);
    await approveRequestForWorkspace("same-req-id", localReviewerCtx);

    const localState = await getRequestByIdForWorkspace(
      "same-req-id",
      localReviewerCtx
    );
    const cloudState = await getRequestByIdForWorkspace(
      "same-req-id",
      cloudCreatorCtx
    );

    expect(localState.request.status).toBe(RequestStatus.Approved);
    expect(cloudState.request.status).toBe(RequestStatus.Draft);
  });
});
