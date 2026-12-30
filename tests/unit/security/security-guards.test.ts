import { describe, expect, it } from "vitest";
import {
  isHostedPlatform,
  isLoopbackUrl,
  validateSafeRedirectPath,
} from "@/config/auth.config";
import { REQUEST_STATUSES, type RequestStatus } from "@/constants/request-status";
import { WORKFLOW_ACTIONS, type WorkflowAction } from "@/constants/workflow-actions";
import { validateTransition } from "@/server/workflow/transition-validator";

describe("redirect and host security guards", () => {
  it("allows safe same-origin relative redirect paths", () => {
    expect(validateSafeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(validateSafeRedirectPath("/requests?status=Draft")).toBe(
      "/requests?status=Draft"
    );
    expect(validateSafeRedirectPath("/review/seed-req-submitted")).toBe(
      "/review/seed-req-submitted"
    );
  });

  it("blocks open-redirect and header-injection vectors", () => {
    expect(validateSafeRedirectPath("https://evil.example.com")).toBe("/dashboard");
    expect(validateSafeRedirectPath("//evil.example.com/phish")).toBe("/dashboard");
    expect(validateSafeRedirectPath("/\\evil.example.com")).toBe("/dashboard");
    expect(validateSafeRedirectPath("/dashboard\r\nSet-Cookie: bad=1")).toBe(
      "/dashboard"
    );
    expect(validateSafeRedirectPath("javascript:alert(1)")).toBe("/dashboard");
    expect(validateSafeRedirectPath(null, "/workspace")).toBe("/workspace");
  });

  it("identifies loopback URLs accurately", () => {
    expect(isLoopbackUrl("http://localhost:3000")).toBe(true);
    expect(isLoopbackUrl("http://127.0.0.1:3000")).toBe(true);
    expect(isLoopbackUrl("http://[::1]:3000")).toBe(true);
    expect(isLoopbackUrl("https://requestflow.example.com")).toBe(false);
    expect(isLoopbackUrl("not-a-url")).toBe(false);
  });

  it("detects hosted deployment environments for fail-closed demo mode", () => {
    expect(isHostedPlatform({})).toBe(false);
    expect(isHostedPlatform({ VERCEL: "1" })).toBe(true);
    expect(isHostedPlatform({ RAILWAY_ENVIRONMENT: "production" })).toBe(true);
    expect(isHostedPlatform({ NETLIFY: "true" })).toBe(true);
  });
});

describe("complete 5x4 workflow transition matrix", () => {
  const EXPECTED_VALID: Partial<Record<RequestStatus, WorkflowAction[]>> = {
    [REQUEST_STATUSES.DRAFT]: [WORKFLOW_ACTIONS.SUBMIT, WORKFLOW_ACTIONS.CANCEL],
    [REQUEST_STATUSES.SUBMITTED]: [
      WORKFLOW_ACTIONS.APPROVE,
      WORKFLOW_ACTIONS.REJECT,
      WORKFLOW_ACTIONS.CANCEL,
    ],
    [REQUEST_STATUSES.APPROVED]: [],
    [REQUEST_STATUSES.REJECTED]: [],
    [REQUEST_STATUSES.CANCELLED]: [],
  };

  for (const status of Object.values(REQUEST_STATUSES)) {
    for (const action of Object.values(WORKFLOW_ACTIONS)) {
      const shouldAllow = Boolean(EXPECTED_VALID[status]?.includes(action));
      it(`${status} + ${action} -> ${shouldAllow ? "ALLOWED" : "DENIED"}`, () => {
        const result = validateTransition(status, action);
        expect(result.valid).toBe(shouldAllow);
      });
    }
  }
});
