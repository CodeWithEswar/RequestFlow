import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthSource, RequestStatus, UserRole } from "@prisma/client";
import {
  createIsolatedTestDatabase,
  type IsolatedTestDatabase,
} from "../../helpers/test-db";
import type { AuthenticatedUser } from "@/server/auth/auth.types";
import {
  buildRequestVisibilityWhere,
  buildWorkflowHistoryVisibilityWhere,
  toAuthorizationError,
} from "@/server/authorization/authorization.service";
import {
  countRequests,
  findRequestByIdWithVisibility,
  getRequestStatusSummary,
  listRequests,
} from "@/server/repositories/request.repository";
import { findVisibleWorkflowEvents } from "@/server/repositories/workflow-event.repository";
import { PERMISSIONS } from "@/constants/permissions";
import { ERROR_CODES } from "@/constants/error-codes";
import { AppError } from "@/server/errors/app-error";

const mockRequireUser = vi.fn();
vi.mock("@/server/auth/current-user", () => ({
  requireUser: () => mockRequireUser(),
  getCurrentUser: () => mockRequireUser(),
}));

import {
  requirePermission,
  requireRequestAccess,
  requireRequestOwnership,
  requireRole,
} from "@/server/authorization/guards";

describe("Authorization visibility scoping and server guards", () => {
  let testDb: IsolatedTestDatabase;
  let creatorA: AuthenticatedUser;
  let creatorB: AuthenticatedUser;
  let reviewerA: AuthenticatedUser;
  let draftAId: string;
  let submittedAId: string;
  let approvedBId: string;
  let cancelledFromDraftAId: string;
  let cancelledAfterSubAId: string;
  let cancelledAmbiguousAId: string;

  beforeEach(async () => {
    vi.resetAllMocks();
    testDb = createIsolatedTestDatabase();

    const dbCreatorA = await testDb.prisma.user.create({
      data: {
        name: "Creator A",
        email: "creator-a@example.com",
        role: UserRole.Creator,
        authSource: AuthSource.demo,
      },
    });
    const dbCreatorB = await testDb.prisma.user.create({
      data: {
        name: "Creator B",
        email: "creator-b@example.com",
        role: UserRole.Creator,
        authSource: AuthSource.supabase,
        authUserId: "sb-creator-b",
      },
    });
    const dbReviewerA = await testDb.prisma.user.create({
      data: {
        name: "Reviewer A",
        email: "reviewer-a@example.com",
        role: UserRole.Reviewer,
        authSource: AuthSource.supabase,
        authUserId: "sb-reviewer-a",
      },
    });

    creatorA = {
      id: dbCreatorA.id,
      name: dbCreatorA.name,
      email: dbCreatorA.email,
      avatarUrl: null,
      role: dbCreatorA.role,
      authSource: dbCreatorA.authSource,
    };
    creatorB = {
      id: dbCreatorB.id,
      name: dbCreatorB.name,
      email: dbCreatorB.email,
      avatarUrl: null,
      role: dbCreatorB.role,
      authSource: dbCreatorB.authSource,
    };
    reviewerA = {
      id: dbReviewerA.id,
      name: dbReviewerA.name,
      email: dbReviewerA.email,
      avatarUrl: null,
      role: dbReviewerA.role,
      authSource: dbReviewerA.authSource,
    };

    const draftA = await testDb.prisma.request.create({
      data: {
        title: "Secret Draft Laptop",
        description: "Creator A private draft.",
        status: RequestStatus.Draft,
        createdBy: creatorA.id,
        workflowEvents: {
          create: {
            actorId: creatorA.id,
            fromStatus: null,
            toStatus: RequestStatus.Draft,
          },
        },
      },
    });
    draftAId = draftA.id;

    const submittedA = await testDb.prisma.request.create({
      data: {
        title: "Shared Submitted License",
        description: "Visible to Reviewer A.",
        status: RequestStatus.Submitted,
        createdBy: creatorA.id,
        workflowEvents: {
          create: [
            { actorId: creatorA.id, fromStatus: null, toStatus: RequestStatus.Draft },
            {
              actorId: creatorA.id,
              fromStatus: RequestStatus.Draft,
              toStatus: RequestStatus.Submitted,
            },
          ],
        },
      },
    });
    submittedAId = submittedA.id;

    const approvedB = await testDb.prisma.request.create({
      data: {
        title: "Creator B Approved Travel",
        description: "Owned by Creator B, visible to Reviewer.",
        status: RequestStatus.Approved,
        createdBy: creatorB.id,
        workflowEvents: {
          create: [
            { actorId: creatorB.id, fromStatus: null, toStatus: RequestStatus.Draft },
            {
              actorId: creatorB.id,
              fromStatus: RequestStatus.Draft,
              toStatus: RequestStatus.Submitted,
            },
            {
              actorId: reviewerA.id,
              fromStatus: RequestStatus.Submitted,
              toStatus: RequestStatus.Approved,
            },
          ],
        },
      },
    });
    approvedBId = approvedB.id;

    const cancelledFromDraft = await testDb.prisma.request.create({
      data: {
        title: "Cancelled From Draft",
        description: "Must stay hidden from Reviewer.",
        status: RequestStatus.Cancelled,
        createdBy: creatorA.id,
        workflowEvents: {
          create: [
            { actorId: creatorA.id, fromStatus: null, toStatus: RequestStatus.Draft },
            {
              actorId: creatorA.id,
              fromStatus: RequestStatus.Draft,
              toStatus: RequestStatus.Cancelled,
            },
          ],
        },
      },
    });
    cancelledFromDraftAId = cancelledFromDraft.id;

    const cancelledAfterSub = await testDb.prisma.request.create({
      data: {
        title: "Cancelled After Submitted",
        description: "Entered review, so Reviewer can inspect history.",
        status: RequestStatus.Cancelled,
        createdBy: creatorA.id,
        workflowEvents: {
          create: [
            { actorId: creatorA.id, fromStatus: null, toStatus: RequestStatus.Draft },
            {
              actorId: creatorA.id,
              fromStatus: RequestStatus.Draft,
              toStatus: RequestStatus.Submitted,
            },
            {
              actorId: creatorA.id,
              fromStatus: RequestStatus.Submitted,
              toStatus: RequestStatus.Cancelled,
            },
          ],
        },
      },
    });
    cancelledAfterSubAId = cancelledAfterSub.id;

    const cancelledAmbiguous = await testDb.prisma.request.create({
      data: {
        title: "Ambiguous Cancelled Without History",
        description: "No workflow events; must stay hidden from Reviewer.",
        status: RequestStatus.Cancelled,
        createdBy: creatorA.id,
      },
    });
    cancelledAmbiguousAId = cancelledAmbiguous.id;
  });

  afterEach(async () => {
    await testDb.cleanup();
  });

  it("scopes repository lists, search, counts, summaries, and pagination at DB level", async () => {
    const creatorAScope = buildRequestVisibilityWhere(creatorA);
    const creatorAPage = await listRequests(
      { visibilityWhere: creatorAScope },
      { page: 1, limit: 10 },
      testDb.prisma
    );
    expect(creatorAPage.total).toBe(5);
    expect(creatorAPage.items.map((r) => r.id)).not.toContain(approvedBId);

    const creatorASearch = await listRequests(
      { visibilityWhere: creatorAScope, search: "Creator B" },
      { page: 1, limit: 10 },
      testDb.prisma
    );
    expect(creatorASearch.total).toBe(0);

    const reviewerScope = buildRequestVisibilityWhere(reviewerA);
    const reviewerPage = await listRequests(
      { visibilityWhere: reviewerScope },
      { page: 1, limit: 2 },
      testDb.prisma
    );
    // Reviewer sees ONLY: Submitted, Approved, Cancelled-after-Submitted (3 total)
    expect(reviewerPage.total).toBe(3);
    expect(reviewerPage.totalPages).toBe(2);
    expect(
      await countRequests({ visibilityWhere: reviewerScope }, testDb.prisma)
    ).toBe(3);

    const reviewerSummary = await getRequestStatusSummary(
      { visibilityWhere: reviewerScope },
      testDb.prisma
    );
    expect(reviewerSummary.total).toBe(3);
    expect(reviewerSummary.byStatus.Draft).toBe(0);
    expect(reviewerSummary.byStatus.Cancelled).toBe(1);

    expect(
      await findRequestByIdWithVisibility(
        draftAId,
        reviewerScope,
        testDb.prisma
      )
    ).toBeNull();
    expect(
      await findRequestByIdWithVisibility(
        cancelledFromDraftAId,
        reviewerScope,
        testDb.prisma
      )
    ).toBeNull();
    expect(
      await findRequestByIdWithVisibility(
        cancelledAmbiguousAId,
        reviewerScope,
        testDb.prisma
      )
    ).toBeNull();
    expect(
      await findRequestByIdWithVisibility(
        cancelledAfterSubAId,
        reviewerScope,
        testDb.prisma
      )
    ).not.toBeNull();

    // Workflow history respects parent request visibility
    expect(
      await findVisibleWorkflowEvents(
        buildWorkflowHistoryVisibilityWhere(creatorB, submittedAId),
        testDb.prisma
      )
    ).toEqual([]);
    expect(
      await findVisibleWorkflowEvents(
        buildWorkflowHistoryVisibilityWhere(reviewerA, submittedAId),
        testDb.prisma
      )
    ).toHaveLength(2);
    expect(
      await findVisibleWorkflowEvents(
        buildWorkflowHistoryVisibilityWhere(reviewerA, draftAId),
        testDb.prisma
      )
    ).toEqual([]);
  });

  it("enforces consistent 401, 403, and 404 responses across server guards", async () => {
    // 401 unauthenticated
    mockRequireUser.mockRejectedValueOnce(
      new AppError(ERROR_CODES.UNAUTHORIZED, "Authentication required.", 401)
    );
    await expect(requirePermission(PERMISSIONS.REQUEST_CREATE)).rejects.toMatchObject({
      code: ERROR_CODES.UNAUTHORIZED,
      statusCode: 401,
    });

    // 403 forbidden operation
    await expect(
      requirePermission(PERMISSIONS.REQUEST_APPROVE, creatorA)
    ).rejects.toMatchObject({
      code: ERROR_CODES.FORBIDDEN,
      statusCode: 403,
    });
    await expect(
      requireRole([UserRole.Reviewer], creatorA)
    ).rejects.toMatchObject({
      code: ERROR_CODES.FORBIDDEN,
      statusCode: 403,
    });

    // 404 hidden private resources (IDOR / enumeration protection)
    await expect(
      requireRequestAccess(draftAId, creatorB, testDb.prisma)
    ).rejects.toMatchObject({
      code: ERROR_CODES.NOT_FOUND,
      statusCode: 404,
    });
    await expect(
      requireRequestAccess(draftAId, reviewerA, testDb.prisma)
    ).rejects.toMatchObject({
      code: ERROR_CODES.NOT_FOUND,
      statusCode: 404,
    });
    await expect(
      requireRequestAccess("does-not-exist", creatorA, testDb.prisma)
    ).rejects.toMatchObject({
      code: ERROR_CODES.NOT_FOUND,
      statusCode: 404,
    });

    // Ownership checks
    const owned = await requireRequestOwnership(
      draftAId,
      creatorA,
      testDb.prisma
    );
    expect(owned.request.id).toBe(draftAId);

    await expect(
      requireRequestOwnership(draftAId, creatorB, testDb.prisma)
    ).rejects.toMatchObject({
      code: ERROR_CODES.NOT_FOUND,
      statusCode: 404,
    });
    await expect(
      requireRequestOwnership(submittedAId, reviewerA, testDb.prisma)
    ).rejects.toMatchObject({
      code: ERROR_CODES.FORBIDDEN,
      statusCode: 403,
    });

    // Error translation contract
    expect(
      toAuthorizationError({ allowed: false, reason: "UNAUTHENTICATED" })
        .statusCode
    ).toBe(401);
    expect(
      toAuthorizationError({ allowed: false, reason: "RESOURCE_NOT_OWNED" })
        .statusCode
    ).toBe(404);
    expect(
      toAuthorizationError({ allowed: false, reason: "PERMISSION_DENIED" })
        .statusCode
    ).toBe(403);
  });
});
