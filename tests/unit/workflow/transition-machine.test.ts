import { describe, expect, it } from "vitest";
import { REQUEST_STATUSES } from "@/constants/request-status";
import {
  ALL_WORKFLOW_ACTIONS,
  WORKFLOW_ACTIONS,
} from "@/constants/workflow-actions";
import { USER_ROLES } from "@/constants/roles";
import {
  assertTransitionRegistryConsistent,
  getAllowedTransitions,
  getTransitionDefinition,
  isTerminalStatus,
  isValidTransition,
  resolveTargetStatus,
  validateTransition,
} from "@/server/workflow/transition-validator";
import { getActionEligibility } from "@/server/workflow/action-eligibility";
import { checkHistoryConsistency } from "@/server/workflow/workflow-history.service";
import type { AuthenticatedUser } from "@/server/auth/auth.types";

describe("Workflow state machine transition matrix", () => {
  it("has a consistent immutable registry with no self or terminal-exit edges", () => {
    expect(() => assertTransitionRegistryConsistent()).not.toThrow();
    expect(isTerminalStatus(REQUEST_STATUSES.DRAFT)).toBe(false);
    expect(isTerminalStatus(REQUEST_STATUSES.SUBMITTED)).toBe(false);
    expect(isTerminalStatus(REQUEST_STATUSES.APPROVED)).toBe(true);
    expect(isTerminalStatus(REQUEST_STATUSES.REJECTED)).toBe(true);
    expect(isTerminalStatus(REQUEST_STATUSES.CANCELLED)).toBe(true);
  });

  it("enforces the complete 5x4 status x action transition matrix", () => {
    const expected: Record<string, Record<string, string | null>> = {
      Draft: {
        Submit: "Submitted",
        Approve: null,
        Reject: null,
        Cancel: "Cancelled",
      },
      Submitted: {
        Submit: null,
        Approve: "Approved",
        Reject: "Rejected",
        Cancel: "Cancelled",
      },
      Approved: {
        Submit: null,
        Approve: null,
        Reject: null,
        Cancel: null,
      },
      Rejected: {
        Submit: null,
        Approve: null,
        Reject: null,
        Cancel: null,
      },
      Cancelled: {
        Submit: null,
        Approve: null,
        Reject: null,
        Cancel: null,
      },
    };

    for (const [status, actions] of Object.entries(expected)) {
      for (const action of ALL_WORKFLOW_ACTIONS) {
        const result = validateTransition(status, action);
        const expectedTarget = actions[action];
        if (expectedTarget) {
          expect(result).toEqual({
            valid: true,
            currentStatus: status,
            action,
            targetStatus: expectedTarget,
          });
          expect(isValidTransition(status, action)).toBe(true);
        } else {
          expect(result.valid).toBe(false);
          if (!result.valid) {
            expect(result.statusCode).toBe(409);
          }
          expect(isValidTransition(status, action)).toBe(false);
        }
      }
    }
  });

  it("rejects unknown statuses, unknown actions, and self-transitions", () => {
    expect(validateTransition("Unknown", WORKFLOW_ACTIONS.SUBMIT)).toMatchObject({
      valid: false,
      reason: "UNKNOWN_STATUS",
      statusCode: 400,
    });
    expect(validateTransition(REQUEST_STATUSES.DRAFT, "Delete")).toMatchObject({
      valid: false,
      reason: "UNKNOWN_ACTION",
      statusCode: 400,
    });
    expect(
      validateTransition(REQUEST_STATUSES.SUBMITTED, WORKFLOW_ACTIONS.SUBMIT)
    ).toMatchObject({
      valid: false,
      reason: "SELF_TRANSITION",
      statusCode: 409,
    });
    expect(
      validateTransition(REQUEST_STATUSES.CANCELLED, WORKFLOW_ACTIONS.CANCEL)
    ).toMatchObject({
      valid: false,
      reason: "SELF_TRANSITION",
      statusCode: 409,
    });
    expect(resolveTargetStatus("Approve")).toBe("Approved");
    expect(resolveTargetStatus("Unknown")).toBeNull();
    expect(getTransitionDefinition("Unknown")).toBeNull();
    expect(getAllowedTransitions("Draft").map((t) => t.action)).toEqual([
      "Submit",
      "Cancel",
    ]);
    expect(getAllowedTransitions("Rejected")).toEqual([]);
  });
});

describe("Pure action eligibility and history consistency checks", () => {
  const creator: AuthenticatedUser = {
    id: "creator-1",
    name: "Creator",
    email: "c@example.com",
    avatarUrl: null,
    role: USER_ROLES.CREATOR,
    authSource: "demo",
  };
  const otherCreator: AuthenticatedUser = { ...creator, id: "creator-2" };
  const reviewer: AuthenticatedUser = {
    id: "reviewer-1",
    name: "Reviewer",
    email: "r@example.com",
    avatarUrl: null,
    role: USER_ROLES.REVIEWER,
    authSource: "demo",
  };

  it("computes accurate action eligibility across roles, ownership, and terminal states", () => {
    const draft = {
      id: "r1",
      status: REQUEST_STATUSES.DRAFT,
      createdBy: creator.id,
      workflowEvents: [{ fromStatus: null, toStatus: REQUEST_STATUSES.DRAFT }],
    };
    const submitted = {
      id: "r2",
      status: REQUEST_STATUSES.SUBMITTED,
      createdBy: creator.id,
      workflowEvents: [
        { fromStatus: null, toStatus: REQUEST_STATUSES.DRAFT },
        { fromStatus: REQUEST_STATUSES.DRAFT, toStatus: REQUEST_STATUSES.SUBMITTED },
      ],
    };
    const approved = {
      id: "r3",
      status: REQUEST_STATUSES.APPROVED,
      createdBy: creator.id,
    };

    const allowedOf = (items: ReturnType<typeof getActionEligibility>) =>
      items.filter((i) => i.allowed).map((i) => i.action);

    expect(allowedOf(getActionEligibility(creator, draft))).toEqual([
      "Submit",
      "Cancel",
    ]);
    expect(allowedOf(getActionEligibility(creator, submitted))).toEqual([
      "Cancel",
    ]);
    expect(allowedOf(getActionEligibility(creator, approved))).toEqual([]);

    // Non-owner and Reviewer on private draft receive empty eligibility
    expect(getActionEligibility(otherCreator, draft)).toEqual([]);
    expect(getActionEligibility(reviewer, draft)).toEqual([]);

    expect(allowedOf(getActionEligibility(reviewer, submitted))).toEqual([
      "Approve",
      "Reject",
    ]);
    expect(allowedOf(getActionEligibility(reviewer, approved))).toEqual([]);

    // Unavailable workspace disables all actions
    expect(
      allowedOf(
        getActionEligibility(creator, draft, { workspaceAvailable: false })
      )
    ).toEqual([]);
    expect(getActionEligibility(null, draft)).toEqual([]);
  });

  it("validates coherent workflow histories and flags broken chains", () => {
    const ok = checkHistoryConsistency("r1", REQUEST_STATUSES.APPROVED, [
      { requestId: "r1", fromStatus: null, toStatus: "Draft" },
      { requestId: "r1", fromStatus: "Draft", toStatus: "Submitted" },
      { requestId: "r1", fromStatus: "Submitted", toStatus: "Approved" },
    ]);
    expect(ok).toEqual({ consistent: true, issues: [] });

    const broken = checkHistoryConsistency("r1", REQUEST_STATUSES.APPROVED, [
      { requestId: "r1", fromStatus: null, toStatus: "Draft" },
      { requestId: "r1", fromStatus: "Draft", toStatus: "Approved" },
      { requestId: "r2", fromStatus: "Submitted", toStatus: "Rejected" },
    ]);
    expect(broken.consistent).toBe(false);
    expect(broken.issues.length).toBeGreaterThanOrEqual(3);
  });
});
