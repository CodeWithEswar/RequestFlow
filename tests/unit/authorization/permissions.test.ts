import { describe, expect, it } from "vitest";
import { ALL_PERMISSIONS, PERMISSIONS } from "@/constants/permissions";
import { USER_ROLES } from "@/constants/roles";
import { REQUEST_STATUSES } from "@/constants/request-status";
import {
  getRolePermissions,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
} from "@/lib/permissions";
import {
  canApproveRequest,
  canCancelRequest,
  canCreateRequest,
  canReadRequest,
  canReadWorkflowHistory,
  canRejectRequest,
  canSubmitRequest,
} from "@/server/authorization/request-policy";
import { hasRequestEnteredReview } from "@/server/authorization/request-visibility";
import type { AuthenticatedUser } from "@/server/auth/auth.types";

const creatorA: AuthenticatedUser = {
  id: "user-creator-a",
  name: "Creator A",
  email: "a@example.com",
  avatarUrl: null,
  role: USER_ROLES.CREATOR,
  authSource: "demo",
};

const creatorB: AuthenticatedUser = {
  id: "user-creator-b",
  name: "Creator B",
  email: "b@example.com",
  avatarUrl: null,
  role: USER_ROLES.CREATOR,
  authSource: "supabase",
};

const reviewerA: AuthenticatedUser = {
  id: "user-reviewer-a",
  name: "Reviewer A",
  email: "r@example.com",
  avatarUrl: null,
  role: USER_ROLES.REVIEWER,
  authSource: "supabase",
};

describe("RBAC permission matrix", () => {
  it("grants Creators exact least-privilege permissions and denies Reviewer actions", () => {
    expect(hasPermission(USER_ROLES.CREATOR, PERMISSIONS.DASHBOARD_VIEW)).toBe(true);
    expect(hasPermission(USER_ROLES.CREATOR, PERMISSIONS.REQUEST_CREATE)).toBe(true);
    expect(hasPermission(USER_ROLES.CREATOR, PERMISSIONS.REQUEST_READ_OWN)).toBe(true);
    expect(hasPermission(USER_ROLES.CREATOR, PERMISSIONS.REQUEST_SUBMIT)).toBe(true);
    expect(hasPermission(USER_ROLES.CREATOR, PERMISSIONS.REQUEST_CANCEL)).toBe(true);
    expect(hasPermission(USER_ROLES.CREATOR, PERMISSIONS.WORKFLOW_HISTORY_READ)).toBe(true);

    expect(hasPermission(USER_ROLES.CREATOR, PERMISSIONS.REQUEST_READ_REVIEWABLE)).toBe(false);
    expect(hasPermission(USER_ROLES.CREATOR, PERMISSIONS.REQUEST_APPROVE)).toBe(false);
    expect(hasPermission(USER_ROLES.CREATOR, PERMISSIONS.REQUEST_REJECT)).toBe(false);
  });

  it("grants Reviewers exact review permissions and denies Creator actions", () => {
    expect(hasPermission(USER_ROLES.REVIEWER, PERMISSIONS.DASHBOARD_VIEW)).toBe(true);
    expect(hasPermission(USER_ROLES.REVIEWER, PERMISSIONS.REQUEST_READ_REVIEWABLE)).toBe(true);
    expect(hasPermission(USER_ROLES.REVIEWER, PERMISSIONS.REQUEST_APPROVE)).toBe(true);
    expect(hasPermission(USER_ROLES.REVIEWER, PERMISSIONS.REQUEST_REJECT)).toBe(true);
    expect(hasPermission(USER_ROLES.REVIEWER, PERMISSIONS.WORKFLOW_HISTORY_READ)).toBe(true);

    expect(hasPermission(USER_ROLES.REVIEWER, PERMISSIONS.REQUEST_CREATE)).toBe(false);
    expect(hasPermission(USER_ROLES.REVIEWER, PERMISSIONS.REQUEST_READ_OWN)).toBe(false);
    expect(hasPermission(USER_ROLES.REVIEWER, PERMISSIONS.REQUEST_SUBMIT)).toBe(false);
    expect(hasPermission(USER_ROLES.REVIEWER, PERMISSIONS.REQUEST_CANCEL)).toBe(false);
  });

  it("denies unknown roles and unknown permissions by default", () => {
    expect(getRolePermissions("Admin")).toEqual([]);
    expect(getRolePermissions(null)).toEqual([]);
    expect(hasPermission("Admin", PERMISSIONS.DASHBOARD_VIEW)).toBe(false);
    expect(hasPermission(USER_ROLES.CREATOR, "request:delete")).toBe(false);
    expect(hasPermission(USER_ROLES.REVIEWER, "role:update")).toBe(false);
    expect(hasAllPermissions(USER_ROLES.CREATOR, ALL_PERMISSIONS)).toBe(false);
    expect(
      hasAllPermissions(USER_ROLES.CREATOR, [
        PERMISSIONS.REQUEST_CREATE,
        PERMISSIONS.REQUEST_SUBMIT,
      ])
    ).toBe(true);
    expect(
      hasAnyPermission(USER_ROLES.REVIEWER, [
        PERMISSIONS.REQUEST_CREATE,
        PERMISSIONS.REQUEST_APPROVE,
      ])
    ).toBe(true);
    expect(hasAnyPermission("Unknown", [PERMISSIONS.DASHBOARD_VIEW])).toBe(false);
  });
});

describe("Request ownership and Reviewer visibility policies", () => {
  const draftA = {
    id: "req-draft-a",
    status: REQUEST_STATUSES.DRAFT,
    createdBy: creatorA.id,
    workflowEvents: [{ fromStatus: null, toStatus: REQUEST_STATUSES.DRAFT }],
  };

  const submittedA = {
    id: "req-sub-a",
    status: REQUEST_STATUSES.SUBMITTED,
    createdBy: creatorA.id,
    workflowEvents: [
      { fromStatus: null, toStatus: REQUEST_STATUSES.DRAFT },
      { fromStatus: REQUEST_STATUSES.DRAFT, toStatus: REQUEST_STATUSES.SUBMITTED },
    ],
  };

  const cancelledFromDraftA = {
    id: "req-can-draft",
    status: REQUEST_STATUSES.CANCELLED,
    createdBy: creatorA.id,
    workflowEvents: [
      { fromStatus: null, toStatus: REQUEST_STATUSES.DRAFT },
      { fromStatus: REQUEST_STATUSES.DRAFT, toStatus: REQUEST_STATUSES.CANCELLED },
    ],
  };

  const cancelledAfterSubmittedA = {
    id: "req-can-sub",
    status: REQUEST_STATUSES.CANCELLED,
    createdBy: creatorA.id,
    workflowEvents: [
      { fromStatus: null, toStatus: REQUEST_STATUSES.DRAFT },
      { fromStatus: REQUEST_STATUSES.DRAFT, toStatus: REQUEST_STATUSES.SUBMITTED },
      { fromStatus: REQUEST_STATUSES.SUBMITTED, toStatus: REQUEST_STATUSES.CANCELLED },
    ],
  };

  const cancelledAmbiguous = {
    id: "req-can-ambiguous",
    status: REQUEST_STATUSES.CANCELLED,
    createdBy: creatorA.id,
    workflowEvents: [],
  };

  it("enforces Creator ownership strictly by local Prisma User ID", () => {
    expect(canCreateRequest(creatorA)).toEqual({ allowed: true });
    expect(canCreateRequest(reviewerA)).toEqual({
      allowed: false,
      reason: "PERMISSION_DENIED",
    });
    expect(canCreateRequest(null)).toEqual({
      allowed: false,
      reason: "UNAUTHENTICATED",
    });

    expect(canReadRequest(creatorA, draftA)).toEqual({ allowed: true });
    expect(canReadRequest(creatorB, draftA)).toEqual({
      allowed: false,
      reason: "RESOURCE_NOT_OWNED",
    });
    expect(canSubmitRequest(creatorA, draftA)).toEqual({ allowed: true });
    expect(canSubmitRequest(creatorB, draftA)).toEqual({
      allowed: false,
      reason: "RESOURCE_NOT_OWNED",
    });
    expect(canCancelRequest(creatorB, submittedA)).toEqual({
      allowed: false,
      reason: "RESOURCE_NOT_OWNED",
    });
    expect(canReadWorkflowHistory(creatorB, submittedA)).toEqual({
      allowed: false,
      reason: "RESOURCE_NOT_OWNED",
    });
    expect(canApproveRequest(creatorA, submittedA)).toEqual({
      allowed: false,
      reason: "PERMISSION_DENIED",
    });
    expect(canRejectRequest(creatorA, submittedA)).toEqual({
      allowed: false,
      reason: "PERMISSION_DENIED",
    });
  });

  it("hides Draft, Cancelled-from-Draft, and ambiguous Cancelled requests from Reviewers", () => {
    expect(hasRequestEnteredReview(draftA)).toBe(false);
    expect(hasRequestEnteredReview(cancelledFromDraftA)).toBe(false);
    expect(hasRequestEnteredReview(cancelledAmbiguous)).toBe(false);
    expect(hasRequestEnteredReview(submittedA)).toBe(true);
    expect(hasRequestEnteredReview(cancelledAfterSubmittedA)).toBe(true);

    expect(canReadRequest(reviewerA, draftA)).toEqual({
      allowed: false,
      reason: "RESOURCE_NOT_VISIBLE",
    });
    expect(canReadRequest(reviewerA, cancelledFromDraftA)).toEqual({
      allowed: false,
      reason: "RESOURCE_NOT_VISIBLE",
    });
    expect(canReadRequest(reviewerA, cancelledAmbiguous)).toEqual({
      allowed: false,
      reason: "RESOURCE_NOT_VISIBLE",
    });
    expect(canReadRequest(reviewerA, submittedA)).toEqual({ allowed: true });
    expect(canReadRequest(reviewerA, cancelledAfterSubmittedA)).toEqual({
      allowed: true,
    });
    expect(canApproveRequest(reviewerA, draftA)).toEqual({
      allowed: false,
      reason: "RESOURCE_NOT_VISIBLE",
    });
    expect(canRejectRequest(reviewerA, submittedA)).toEqual({ allowed: true });
    expect(canSubmitRequest(reviewerA, draftA)).toEqual({
      allowed: false,
      reason: "PERMISSION_DENIED",
    });
    expect(canCancelRequest(reviewerA, submittedA)).toEqual({
      allowed: false,
      reason: "PERMISSION_DENIED",
    });
  });
});
