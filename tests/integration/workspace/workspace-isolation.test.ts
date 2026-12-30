import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthSource, RequestStatus, UserRole } from "@prisma/client";
import {
  createIsolatedTestDatabase,
  type IsolatedTestDatabase,
} from "../../helpers/test-db";
import { buildRequestVisibilityWhere } from "@/server/authorization/request-visibility";
import {
  findRequestByIdWithVisibility,
  listRequests,
} from "@/server/repositories/request.repository";
import {
  canApproveRequest,
  canCreateRequest,
} from "@/server/authorization/request-policy";
import type { AuthenticatedUser } from "@/server/auth/auth.types";
import { seedDatabase } from "../../../prisma/seed";

const mockSignOutCurrentUser = vi.fn();
vi.mock("@/server/auth/current-user", () => ({
  signOutCurrentUser: () => mockSignOutCurrentUser(),
}));

import { POST as postWorkspace } from "@/app/api/workspace/route";
import { POST as postSwitchWorkspace } from "@/app/api/workspace/switch/route";

describe("Dual workspace database isolation, RBAC parity, and API routes", () => {
  let cloudDb: IsolatedTestDatabase;
  let localDb: IsolatedTestDatabase;
  const savedEnv = { ...process.env };

  beforeEach(async () => {
    vi.resetAllMocks();
    cloudDb = createIsolatedTestDatabase();
    localDb = createIsolatedTestDatabase();
    await seedDatabase(localDb.prisma);

    process.env.APP_ORIGIN = "http://localhost:3000";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
    process.env.CLOUD_DATABASE_URL =
      "postgresql://postgres:secret@localhost:5432/postgres";
    delete process.env.ENABLE_CLOUD_WORKSPACE;
    delete process.env.ENABLE_LOCAL_WORKSPACE;
    delete process.env.VERCEL;
  });

  afterEach(async () => {
    process.env = { ...savedEnv };
    await cloudDb.cleanup();
    await localDb.cleanup();
  });

  it("isolates identical request IDs across Cloud and Local SQLite databases with zero crossover", async () => {
    const cloudUser = await cloudDb.prisma.user.create({
      data: {
        authUserId: "sb-cloud-creator",
        name: "Cloud Alice",
        email: "alice@example.com",
        role: UserRole.Creator,
        authSource: AuthSource.supabase,
      },
    });

    await cloudDb.prisma.request.create({
      data: {
        id: "shared-id-001",
        title: "Cloud Confidential Request",
        description: "Must never appear in Local workspace.",
        status: RequestStatus.Draft,
        createdBy: cloudUser.id,
      },
    });

    await localDb.prisma.request.create({
      data: {
        id: "shared-id-001",
        title: "Local Demo Request",
        description: "Must never appear in Cloud workspace.",
        status: RequestStatus.Draft,
        createdBy: "seed-user-creator",
      },
    });

    const cloudAuthUser: AuthenticatedUser = {
      id: cloudUser.id,
      name: cloudUser.name,
      email: cloudUser.email,
      avatarUrl: null,
      role: cloudUser.role,
      authSource: "supabase",
      workspace: "cloud",
    };

    const localAuthUser: AuthenticatedUser = {
      id: "seed-user-creator",
      name: "Demo Creator",
      email: "creator@example.com",
      avatarUrl: null,
      role: UserRole.Creator,
      authSource: "demo",
      workspace: "local",
    };

    const fromCloud = await findRequestByIdWithVisibility(
      "shared-id-001",
      buildRequestVisibilityWhere(cloudAuthUser),
      cloudDb.prisma
    );
    const fromLocal = await findRequestByIdWithVisibility(
      "shared-id-001",
      buildRequestVisibilityWhere(localAuthUser),
      localDb.prisma
    );

    expect(fromCloud?.title).toBe("Cloud Confidential Request");
    expect(fromLocal?.title).toBe("Local Demo Request");

    // Cross-workspace user cannot see the other DB's record
    expect(
      await findRequestByIdWithVisibility(
        "shared-id-001",
        buildRequestVisibilityWhere(cloudAuthUser),
        localDb.prisma
      )
    ).toBeNull();

    // Cloud DB stays free of seeded demo accounts
    const cloudList = await listRequests({}, {}, cloudDb.prisma);
    expect(cloudList.total).toBe(1);
    expect(
      await cloudDb.prisma.user.findUnique({
        where: { id: "seed-user-creator" },
      })
    ).toBeNull();

    // RBAC parity across both modes
    const cloudReviewer: AuthenticatedUser = {
      ...cloudAuthUser,
      role: UserRole.Reviewer,
    };
    const localReviewer: AuthenticatedUser = {
      ...localAuthUser,
      role: UserRole.Reviewer,
    };

    expect(canCreateRequest(cloudAuthUser)).toEqual(
      canCreateRequest(localAuthUser)
    );
    expect(
      canApproveRequest(cloudReviewer, {
        id: "x",
        status: RequestStatus.Submitted,
        createdBy: "someone",
      })
    ).toEqual(
      canApproveRequest(localReviewer, {
        id: "x",
        status: RequestStatus.Submitted,
        createdBy: "someone",
      })
    );
  });

  it("validates workspace selection and switch API routes, signing out on switch", async () => {
    const invalid = await postWorkspace(
      new Request("http://localhost:3000/api/workspace", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ workspace: "invalid" }),
      })
    );
    expect(invalid.status).toBe(400);

    const selectLocal = await postWorkspace(
      new Request("http://localhost:3000/api/workspace", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ workspace: "local" }),
      })
    );
    expect(selectLocal.status).toBe(200);
    expect(selectLocal.headers.get("set-cookie")).toContain("rf_workspace=local");

    // Unavailable workspace rejected
    process.env.VERCEL = "1";
    const blockedLocal = await postWorkspace(
      new Request("http://localhost:3000/api/workspace", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ workspace: "local" }),
      })
    );
    expect(blockedLocal.status).toBe(403);
    delete process.env.VERCEL;

    // Switching signs out previous session and sets target cookie
    mockSignOutCurrentUser.mockResolvedValueOnce({
      previousWorkspace: "local",
      redirectTo: "/login/local",
    });

    const switched = await postSwitchWorkspace(
      new Request("http://localhost:3000/api/workspace/switch", {
        method: "POST",
        headers: {
          origin: "http://localhost:3000",
          "content-type": "application/json",
        },
        body: JSON.stringify({ workspace: "cloud" }),
      })
    );
    expect(switched.status).toBe(200);
    expect(mockSignOutCurrentUser).toHaveBeenCalledTimes(1);
    expect(switched.headers.get("set-cookie")).toContain("rf_workspace=cloud");
    const switchedJson = (await switched.json()) as {
      success: boolean;
      data: { redirectTo: string };
    };
    expect(switchedJson.data.redirectTo).toBe("/login/cloud");
  });
});
