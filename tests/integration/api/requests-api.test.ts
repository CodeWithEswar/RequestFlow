import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthSource, RequestStatus, UserRole } from "@prisma/client";
import {
  createIsolatedTestDatabase,
  type IsolatedTestDatabase,
} from "../../helpers/test-db";
import type { WorkspaceContext } from "@/server/workspace/workspace-context";
import { ERROR_CODES } from "@/constants/error-codes";
import { AppError } from "@/server/errors/app-error";

const mockRequireWorkspaceContext = vi.fn<() => Promise<WorkspaceContext>>();

vi.mock("@/server/workspace/workspace-context", async () => {
  const actual = await vi.importActual<
    typeof import("@/server/workspace/workspace-context")
  >("@/server/workspace/workspace-context");
  return {
    ...actual,
    requireWorkspaceContext: () => mockRequireWorkspaceContext(),
  };
});

import { GET as listRequestsRoute, POST as createRequestRoute } from "@/app/api/requests/route";
import { GET as getRequestRoute } from "@/app/api/requests/[id]/route";
import { POST as submitRoute } from "@/app/api/requests/[id]/submit/route";
import { POST as approveRoute } from "@/app/api/requests/[id]/approve/route";
import { POST as rejectRoute } from "@/app/api/requests/[id]/reject/route";
import { POST as cancelRoute } from "@/app/api/requests/[id]/cancel/route";
import { GET as historyRoute } from "@/app/api/requests/[id]/history/route";
import { GET as actionsRoute } from "@/app/api/requests/[id]/actions/route";
import { GET as summaryRoute } from "@/app/api/dashboard/summary/route";
import { GET as activityRoute } from "@/app/api/dashboard/activity/route";

const ORIGIN = "http://localhost:3000";

function makeJsonPost(url: string, body: unknown, origin = ORIGIN) {
  return new Request(url, {
    method: "POST",
    headers: {
      origin,
      "content-type": "application/json",
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("REST API integration, security, concurrency, and workspace isolation", () => {
  let cloudDb: IsolatedTestDatabase;
  let localDb: IsolatedTestDatabase;
  let creatorA: WorkspaceContext;
  let creatorB: WorkspaceContext;
  let reviewerA: WorkspaceContext;
  let localCreator: WorkspaceContext;
  const savedEnv = { ...process.env };

  beforeEach(async () => {
    vi.resetAllMocks();
    process.env.APP_ORIGIN = ORIGIN;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";

    cloudDb = createIsolatedTestDatabase();
    localDb = createIsolatedTestDatabase();

    const makeCtx = async (
      db: IsolatedTestDatabase,
      workspace: "cloud" | "local",
      data: {
        name: string;
        email: string;
        role: UserRole;
        authSource: AuthSource;
        authUserId?: string;
      }
    ): Promise<WorkspaceContext> => {
      const row = await db.prisma.user.create({ data });
      return {
        workspace,
        authSource: data.authSource,
        role: row.role,
        db: db.prisma,
        user: {
          id: row.id,
          name: row.name,
          email: row.email,
          avatarUrl: null,
          role: row.role,
          authSource: row.authSource,
          workspace,
        },
      };
    };

    creatorA = await makeCtx(cloudDb, "cloud", {
      name: "Creator A",
      email: "ca@example.com",
      role: UserRole.Creator,
      authSource: AuthSource.supabase,
      authUserId: "sb-ca",
    });
    creatorB = await makeCtx(cloudDb, "cloud", {
      name: "Creator B",
      email: "cb@example.com",
      role: UserRole.Creator,
      authSource: AuthSource.supabase,
      authUserId: "sb-cb",
    });
    reviewerA = await makeCtx(cloudDb, "cloud", {
      name: "Reviewer A",
      email: "ra@example.com",
      role: UserRole.Reviewer,
      authSource: AuthSource.supabase,
      authUserId: "sb-ra",
    });
    localCreator = await makeCtx(localDb, "local", {
      name: "Demo Creator",
      email: "creator@example.com",
      role: UserRole.Creator,
      authSource: AuthSource.demo,
    });
  });

  afterEach(async () => {
    process.env = { ...savedEnv };
    await cloudDb.cleanup();
    await localDb.cleanup();
  });

  it("validates creation inputs, content-type, CSRF origin, mass assignment, and auth", async () => {
    // 401 unauthenticated
    mockRequireWorkspaceContext.mockRejectedValueOnce(
      new AppError(ERROR_CODES.UNAUTHORIZED, "Authentication required.", 401)
    );
    const unauth = await createRequestRoute(
      makeJsonPost(`${ORIGIN}/api/requests`, {
        title: "Test",
        description: "Test desc",
      })
    );
    expect(unauth.status).toBe(401);
    expect(unauth.headers.get("Cache-Control")).toBe("no-store, private");

    // 403 bad CSRF origin
    const badOrigin = await createRequestRoute(
      makeJsonPost(
        `${ORIGIN}/api/requests`,
        { title: "Test", description: "Desc" },
        "https://evil.example.com"
      )
    );
    expect(badOrigin.status).toBe(403);

    // 415 wrong content type
    mockRequireWorkspaceContext.mockResolvedValue(creatorA);
    const wrongType = await createRequestRoute(
      new Request(`${ORIGIN}/api/requests`, {
        method: "POST",
        headers: { origin: ORIGIN, "content-type": "text/plain" },
        body: "hello",
      })
    );
    expect(wrongType.status).toBe(415);

    // 400 malformed JSON
    const malformed = await createRequestRoute(
      makeJsonPost(`${ORIGIN}/api/requests`, "{bad-json")
    );
    expect(malformed.status).toBe(400);

    // 400 mass assignment (extra status / createdBy)
    const massAssign = await createRequestRoute(
      makeJsonPost(`${ORIGIN}/api/requests`, {
        title: "Test",
        description: "Desc",
        status: "Approved",
        createdBy: creatorB.user.id,
      })
    );
    expect(massAssign.status).toBe(400);

    // 400 oversized body
    const oversized = await createRequestRoute(
      makeJsonPost(`${ORIGIN}/api/requests`, {
        title: "Big",
        description: "x".repeat(70_000),
      })
    );
    expect(oversized.status).toBe(400);

    // 403 Reviewer cannot create
    mockRequireWorkspaceContext.mockResolvedValueOnce(reviewerA);
    const revCreate = await createRequestRoute(
      makeJsonPost(`${ORIGIN}/api/requests`, {
        title: "Forbidden",
        description: "Reviewer cannot create.",
      })
    );
    expect(revCreate.status).toBe(403);

    // 201 Creator creates Draft with Location header
    mockRequireWorkspaceContext.mockResolvedValueOnce(creatorA);
    const created = await createRequestRoute(
      makeJsonPost(`${ORIGIN}/api/requests`, {
        title: "  Workstation  ",
        description: "Need laptop for development.",
      })
    );
    expect(created.status).toBe(201);
    const json = (await created.json()) as {
      success: true;
      data: { id: string; title: string; status: string; createdBy: string };
    };
    expect(json.data.title).toBe("Workstation");
    expect(json.data.status).toBe("Draft");
    expect(json.data.createdBy).toBe(creatorA.user.id);
    expect(created.headers.get("Location")).toBe(
      `/api/requests/${json.data.id}`
    );
  });

  it("runs complete lifecycle API flows, enforces RBAC/404/409, and handles concurrent races", async () => {
    // 1. Creator A creates
    mockRequireWorkspaceContext.mockResolvedValueOnce(creatorA);
    const cRes = await createRequestRoute(
      makeJsonPost(`${ORIGIN}/api/requests`, {
        title: "Software seat",
        description: "Project tracker seat.",
      })
    );
    const requestId = ((await cRes.json()) as { data: { id: string } }).data.id;

    // 2. Creator B & Reviewer A get 404 on private Draft
    mockRequireWorkspaceContext.mockResolvedValueOnce(creatorB);
    expect(
      (
        await getRequestRoute(new Request(`${ORIGIN}/api/requests/${requestId}`), {
          params: Promise.resolve({ id: requestId }),
        })
      ).status
    ).toBe(404);

    mockRequireWorkspaceContext.mockResolvedValueOnce(reviewerA);
    expect(
      (
        await getRequestRoute(new Request(`${ORIGIN}/api/requests/${requestId}`), {
          params: Promise.resolve({ id: requestId }),
        })
      ).status
    ).toBe(404);

    // 3. Creator A checks actions (Submit & Cancel)
    mockRequireWorkspaceContext.mockResolvedValueOnce(creatorA);
    const actionsJson = (await (
      await actionsRoute(
        new Request(`${ORIGIN}/api/requests/${requestId}/actions`),
        { params: Promise.resolve({ id: requestId }) }
      )
    ).json()) as { data: { actions: { action: string; allowed: boolean }[] } };
    expect(
      actionsJson.data.actions.filter((a) => a.allowed).map((a) => a.action)
    ).toEqual(["Submit", "Cancel"]);

    // 4. Reject extra payload fields on transition
    mockRequireWorkspaceContext.mockResolvedValueOnce(creatorA);
    expect(
      (
        await submitRoute(
          makeJsonPost(`${ORIGIN}/api/requests/${requestId}/submit`, {
            status: "Approved",
          }),
          { params: Promise.resolve({ id: requestId }) }
        )
      ).status
    ).toBe(400);

    // 5. Creator A submits -> 200 Submitted
    mockRequireWorkspaceContext.mockResolvedValueOnce(creatorA);
    const subRes = await submitRoute(
      makeJsonPost(`${ORIGIN}/api/requests/${requestId}/submit`, {}),
      { params: Promise.resolve({ id: requestId }) }
    );
    expect(subRes.status).toBe(200);
    expect(((await subRes.json()) as { data: { resultingStatus: string } }).data.resultingStatus).toBe("Submitted");

    // 6. Duplicate submit -> 409 INVALID_TRANSITION
    mockRequireWorkspaceContext.mockResolvedValueOnce(creatorA);
    expect(
      (
        await submitRoute(
          makeJsonPost(`${ORIGIN}/api/requests/${requestId}/submit`, {}),
          { params: Promise.resolve({ id: requestId }) }
        )
      ).status
    ).toBe(409);

    // 7. Creator A cannot approve -> 403
    mockRequireWorkspaceContext.mockResolvedValueOnce(creatorA);
    expect(
      (
        await approveRoute(
          makeJsonPost(`${ORIGIN}/api/requests/${requestId}/approve`, {}),
          { params: Promise.resolve({ id: requestId }) }
        )
      ).status
    ).toBe(403);

    // 8. Concurrent Approve vs Reject -> exactly 1 succeeds (200), 1 conflicts (409)
    mockRequireWorkspaceContext.mockResolvedValue(reviewerA);
    const [appRes, rejRes] = await Promise.all([
      approveRoute(
        makeJsonPost(`${ORIGIN}/api/requests/${requestId}/approve`, {}),
        { params: Promise.resolve({ id: requestId }) }
      ),
      rejectRoute(
        makeJsonPost(`${ORIGIN}/api/requests/${requestId}/reject`, {}),
        { params: Promise.resolve({ id: requestId }) }
      ),
    ]);
    expect([appRes.status, rejRes.status].sort()).toEqual([200, 409]);

    // 9. History has 3 deterministic events with sanitized actor names
    mockRequireWorkspaceContext.mockResolvedValueOnce(creatorA);
    const histJson = (await (
      await historyRoute(
        new Request(`${ORIGIN}/api/requests/${requestId}/history`),
        { params: Promise.resolve({ id: requestId }) }
      )
    ).json()) as {
      data: {
        events: { toStatus: string; actor: { name: string } }[];
      };
    };
    expect(histJson.data.events).toHaveLength(3);
    expect(histJson.data.events[0]?.toStatus).toBe("Draft");
    expect(histJson.data.events[1]?.toStatus).toBe("Submitted");
    expect(histJson.data.events[2]?.actor.name).toBe("Reviewer A");

    // 10. Cancel on terminal request -> 409
    mockRequireWorkspaceContext.mockResolvedValueOnce(creatorA);
    expect(
      (
        await cancelRoute(
          makeJsonPost(`${ORIGIN}/api/requests/${requestId}/cancel`, {}),
          { params: Promise.resolve({ id: requestId }) }
        )
      ).status
    ).toBe(409);
  });

  it("filters activity before pagination and handles events with identical timestamps", async () => {
    mockRequireWorkspaceContext.mockResolvedValue(localCreator);
    const read = async (query: string) =>
      activityRoute(new Request(`${ORIGIN}/api/dashboard/activity?${query}`));
    const timestamp = new Date("2026-01-03T12:30:00.000Z");
    for (const title of ["Hardware A", "Hardware B", "Travel"]) {
      const result = await createRequestRoute(
        makeJsonPost(`${ORIGIN}/api/requests`, { title, description: "New equipment request" })
      );
      expect(result.status).toBe(201);
    }
    await localDb.prisma.workflowEvent.updateMany({ data: { occurredAt: timestamp } });
    const query = "limit=1&search=hardware&status=Draft&since=2026-01-03T00:00:00.000Z";
    const first = (await (await read(query)).json()).data;
    expect(first.hasMore).toBe(true);
    expect(first.items).toHaveLength(1);
    const cursor = new URLSearchParams({
      before: first.items[0].occurredAt, beforeId: first.items[0].id,
    });
    const second = (await (await read(`${query}&${cursor}`)).json()).data;
    expect(second.hasMore).toBe(false);
    expect([first.items[0].requestTitle, second.items[0].requestTitle].sort())
      .toEqual(["Hardware A", "Hardware B"]);
    expect((await (await read("search=demo+creator")).json()).data.items).toHaveLength(3);
    expect((await (await read("status=Approved")).json()).data.items).toHaveLength(0);
    expect((await (await read("since=2026-01-04T00:00:00.000Z")).json()).data.items).toHaveLength(0);
    expect((await read("beforeId=invalid")).status).toBe(400);
    expect((await read("status=unknown")).status).toBe(400);
  });

  it("supports search, filter, sort, pagination, dashboard summaries/activity, and workspace isolation", async () => {
    // Seed empty dashboard check
    mockRequireWorkspaceContext.mockResolvedValueOnce(creatorA);
    const emptySummary = (await (
      await summaryRoute(new Request(`${ORIGIN}/api/dashboard/summary`))
    ).json()) as { data: { total: number } };
    expect(emptySummary.data.total).toBe(0);

    // Invalid query rejected
    mockRequireWorkspaceContext.mockResolvedValueOnce(creatorA);
    expect(
      (
        await listRequestsRoute(
          new Request(`${ORIGIN}/api/requests?sortBy=passwordHash`)
        )
      ).status
    ).toBe(400);

    // Create requests in Cloud DB
    mockRequireWorkspaceContext.mockResolvedValue(creatorA);
    await createRequestRoute(
      makeJsonPost(`${ORIGIN}/api/requests`, {
        title: "Alpha Draft",
        description: "Private draft.",
      })
    );
    const r2 = await createRequestRoute(
      makeJsonPost(`${ORIGIN}/api/requests`, {
        title: "Beta Submitted",
        description: "For review.",
      })
    );
    const r2Id = ((await r2.json()) as { data: { id: string } }).data.id;
    await submitRoute(
      makeJsonPost(`${ORIGIN}/api/requests/${r2Id}/submit`, {}),
      { params: Promise.resolve({ id: r2Id }) }
    );

    // Reviewer list sees ONLY Beta Submitted
    mockRequireWorkspaceContext.mockResolvedValue(reviewerA);
    const revList = (await (
      await listRequestsRoute(
        new Request(`${ORIGIN}/api/requests?page=1&pageSize=10&sortBy=title&sortOrder=asc`)
      )
    ).json()) as {
      data: {
        items: { title: string }[];
        pagination: { total: number; hasNextPage: boolean };
      };
    };
    expect(revList.data.pagination.total).toBe(1);
    expect(revList.data.items[0]?.title).toBe("Beta Submitted");

    // Reviewer summary separates visible totals from myDecisions
    const revSum = (await (
      await summaryRoute(new Request(`${ORIGIN}/api/dashboard/summary`))
    ).json()) as {
      data: {
        pendingReview: number;
        visibleTotal: number;
        myDecisions: { approved: number; rejected: number };
      };
    };
    expect(revSum.data.pendingReview).toBe(1);
    expect(revSum.data.visibleTotal).toBe(1);
    expect(revSum.data.myDecisions).toEqual({ approved: 0, rejected: 0 });

    // Reviewer activity hides Draft events
    const revAct = (await (
      await activityRoute(
        new Request(`${ORIGIN}/api/dashboard/activity?limit=10`)
      )
    ).json()) as { data: { items: { requestId: string }[] } };
    expect(revAct.data.items.every((item) => item.requestId === r2Id)).toBe(
      true
    );

    // Local workspace sees zero Cloud requests
    mockRequireWorkspaceContext.mockResolvedValue(localCreator);
    const localList = (await (
      await listRequestsRoute(new Request(`${ORIGIN}/api/requests`))
    ).json()) as { data: { pagination: { total: number } } };
    expect(localList.data.pagination.total).toBe(0);

    // Route invalid ID -> 400
    expect(
      (
        await getRequestRoute(
          new Request(`${ORIGIN}/api/requests/bad!id`),
          { params: Promise.resolve({ id: "bad!id" }) }
        )
      ).status
    ).toBe(400);

    expect(
      (await cloudDb.prisma.request.findUnique({ where: { id: r2Id } }))?.status
    ).toBe(RequestStatus.Submitted);
  });
});
