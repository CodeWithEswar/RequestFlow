import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mockGetCurrentUser = vi.fn();
const mockRequireUser = vi.fn();
const mockSignOutCurrentUser = vi.fn();
const mockCreateDemoSession = vi.fn();
const mockExchangeCodeForSession = vi.fn();
const mockSupabaseGetUser = vi.fn();
const mockSyncSupabaseIdentity = vi.fn();

vi.mock("@/server/auth/current-user", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
  requireUser: () => mockRequireUser(),
  signOutCurrentUser: () => mockSignOutCurrentUser(),
}));

vi.mock("@/server/auth/demo-auth.service", async () => {
  const actual = await vi.importActual<
    typeof import("@/server/auth/demo-auth.service")
  >("@/server/auth/demo-auth.service");
  return {
    ...actual,
    createDemoSession: (...args: unknown[]) => mockCreateDemoSession(...args),
  };
});

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClientForConfig: async () => ({
    auth: {
      exchangeCodeForSession: (...args: unknown[]) =>
        mockExchangeCodeForSession(...args),
      getUser: () => mockSupabaseGetUser(),
    },
  }),
  createSupabaseServerClient: async () => ({
    auth: {
      exchangeCodeForSession: (...args: unknown[]) =>
        mockExchangeCodeForSession(...args),
      getUser: () => mockSupabaseGetUser(),
    },
  }),
}));

vi.mock("@/server/auth/identity-sync.service", () => ({
  syncSupabaseIdentity: (...args: unknown[]) =>
    mockSyncSupabaseIdentity(...args),
}));

import { GET as getMe } from "@/app/api/auth/me/route";
import {
  GET as getLogout,
  POST as postLogout,
} from "@/app/api/auth/logout/route";
import { POST as postDemo } from "@/app/api/auth/demo/route";
import { GET as getCallback } from "@/app/auth/callback/route";
import { ERROR_CODES } from "@/constants/error-codes";
import { AppError } from "@/server/errors/app-error";

describe("Authentication API routes and mocked OAuth callback", () => {
  const savedEnv = { ...process.env };

  beforeEach(() => {
    vi.resetAllMocks();
    process.env.APP_ORIGIN = "http://localhost:3000";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
    process.env.CLOUD_DATABASE_URL = "postgresql://localhost/requestflow_callback_test";
    delete process.env.ENABLE_CLOUD_WORKSPACE;
    delete process.env.ENABLE_LOCAL_WORKSPACE;
    delete process.env.ENABLE_LOCAL_DEMO_AUTH;
    delete process.env.VERCEL;
  });

  afterEach(() => {
    process.env = { ...savedEnv };
  });

  it("returns sanitized user with no-store header on GET /api/auth/me and 401 when unauthenticated", async () => {
    mockRequireUser.mockResolvedValueOnce({
      id: "seed-user-creator",
      name: "Demo Creator",
      email: "creator@example.com",
      avatarUrl: null,
      role: "Creator",
      authSource: "demo",
      workspace: "local",
    });

    const ok = await getMe();
    expect(ok.status).toBe(200);
    expect(ok.headers.get("Cache-Control")).toBe("no-store, private");
    const okJson = (await ok.json()) as {
      success: boolean;
      data: Record<string, unknown>;
    };
    expect(okJson.success).toBe(true);
    expect(okJson.data.token).toBeUndefined();
    expect(okJson.data.role).toBe("Creator");

    mockRequireUser.mockRejectedValueOnce(
      new AppError(ERROR_CODES.UNAUTHORIZED, "Authentication required.", 401)
    );
    const unauth = await getMe();
    expect(unauth.status).toBe(401);
    expect(unauth.headers.get("Cache-Control")).toBe("no-store, private");
  });

  it("enforces origin check and POST-only method on /api/auth/logout", async () => {
    const getRes = await getLogout();
    expect(getRes.status).toBe(405);

    const badOrigin = await postLogout(
      new Request("http://localhost:3000/api/auth/logout", {
        method: "POST",
        headers: { origin: "https://evil.example.com" },
      })
    );
    expect(badOrigin.status).toBe(403);

    mockSignOutCurrentUser.mockResolvedValueOnce({
      previousWorkspace: "local",
      redirectTo: "/login/local",
    });
    const good = await postLogout(
      new Request("http://localhost:3000/api/auth/logout", {
        method: "POST",
        headers: { origin: "http://localhost:3000" },
      })
    );
    expect(good.status).toBe(200);
    expect(good.headers.get("Cache-Control")).toBe("no-store, private");
  });

  it("sets HttpOnly demo cookie and binds Local workspace cookie without leaking raw token", async () => {
    const expiresAt = new Date(Date.now() + 3600_000);
    mockCreateDemoSession.mockResolvedValueOnce({
      rawToken: "super-secret-raw-token-value-1234567890",
      expiresAt,
      user: {
        id: "seed-user-creator",
        name: "Demo Creator",
        email: "creator@example.com",
        avatarUrl: null,
        role: "Creator",
        authSource: "demo",
      },
    });

    const res = await postDemo(
      new Request("http://localhost:3000/api/auth/demo", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ account: "creator" }),
      })
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store, private");
    const rawBody = await res.text();
    expect(rawBody).not.toContain("super-secret-raw-token-value");
    const cookieHeader = res.headers.get("set-cookie") ?? "";
    expect(cookieHeader).toContain("rf_demo_session=");
    expect(cookieHeader).toContain("rf_workspace=local");
    expect(cookieHeader.toLowerCase()).toContain("httponly");

    // Reject extra fields
    const invalid = await postDemo(
      new Request("http://localhost:3000/api/auth/demo", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ account: "creator", role: "Reviewer" }),
      })
    );
    expect(invalid.status).toBe(400);
  });

  it("blocks OAuth before exchanging a code when Cloud storage is missing", async () => {
    delete process.env.CLOUD_DATABASE_URL;
    const response = await getCallback(
      new NextRequest("http://localhost:3000/auth/callback?code=unused")
    );
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/auth-error?reason=mode_unavailable"
    );
    expect(mockExchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("handles mocked Supabase OAuth callback bound to Cloud workspace", async () => {
    // Missing code
    const missing = await getCallback(
      new NextRequest("http://localhost:3000/auth/callback")
    );
    expect(missing.headers.get("location")).toBe(
      "http://localhost:3000/auth-error?reason=missing_code"
    );

    // Cancelled
    const cancelled = await getCallback(
      new NextRequest("http://localhost:3000/auth/callback?error=access_denied")
    );
    expect(cancelled.headers.get("location")).toBe(
      "http://localhost:3000/auth-error?reason=cancelled"
    );

    // Exchange failure
    mockExchangeCodeForSession.mockResolvedValueOnce({
      error: new Error("bad code"),
    });
    const failed = await getCallback(
      new NextRequest("http://localhost:3000/auth/callback?code=bad")
    );
    expect(failed.headers.get("location")).toBe(
      "http://localhost:3000/auth-error?reason=exchange_failed"
    );

    // Success with open-redirect sanitized to /dashboard and Cloud workspace cookie set
    mockExchangeCodeForSession.mockResolvedValueOnce({ error: null });
    mockSupabaseGetUser.mockResolvedValueOnce({
      data: {
        user: {
          id: "sb-123",
          email: "alice@example.com",
          user_metadata: { full_name: "Alice" },
        },
      },
      error: null,
    });
    mockSyncSupabaseIdentity.mockResolvedValueOnce({
      id: "local-1",
      name: "Alice",
      email: "alice@example.com",
      avatarUrl: null,
      role: "Creator",
      authSource: "supabase",
    });

    const success = await getCallback(
      new NextRequest(
        "http://localhost:3000/auth/callback?code=good&next=https://evil.example.com"
      )
    );
    expect(success.headers.get("location")).toBe(
      "http://localhost:3000/dashboard"
    );
    expect(success.headers.get("set-cookie")).toContain("rf_workspace=cloud");

    // Conflict during sync
    mockExchangeCodeForSession.mockResolvedValueOnce({ error: null });
    mockSupabaseGetUser.mockResolvedValueOnce({
      data: {
        user: {
          id: "sb-conflict",
          email: "creator@example.com",
          user_metadata: {},
        },
      },
      error: null,
    });
    mockSyncSupabaseIdentity.mockRejectedValueOnce(
      new AppError(ERROR_CODES.CONFLICT, "Conflict", 409)
    );

    const conflict = await getCallback(
      new NextRequest("http://localhost:3000/auth/callback?code=good")
    );
    expect(conflict.headers.get("location")).toBe(
      "http://localhost:3000/auth-error?reason=identity_conflict"
    );
  });
});
