import { AuthSource, RequestStatus, UserRole } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { updateRequestSchema } from "@/schemas/request.schema";
import {
  approveRequestForWorkspace,
  cancelRequestForWorkspace,
  createRequestForWorkspace,
  getRequestByIdForWorkspace,
  getRequestHistoryForWorkspace,
  submitRequestForWorkspace,
  updateDraftRequestForWorkspace,
} from "@/server/services/request.service";
import type { WorkspaceContext } from "@/server/workspace/workspace-context";
import {
  createIsolatedTestDatabase,
  type IsolatedTestDatabase,
} from "../../helpers/test-db";

describe("Phase 10 Creator workspace lifecycle, draft editing, ownership & concurrency", () => {
  let db: IsolatedTestDatabase;
  let otherDb: IsolatedTestDatabase;

  beforeEach(() => {
    db = createIsolatedTestDatabase();
    otherDb = createIsolatedTestDatabase();
  });

  afterEach(async () => {
    await db.cleanup();
    await otherDb.cleanup();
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

  it("validates updateRequestSchema strictly (rejects mass assignment & whitespace)", () => {
    expect(
      updateRequestSchema.safeParse({ title: "  Valid  ", description: "  Desc  " })
        .success
    ).toBe(true);
    expect(
      updateRequestSchema.safeParse({ title: "   ", description: "Desc" }).success
    ).toBe(false);
    expect(
      updateRequestSchema.safeParse({
        title: "Title",
        description: "Desc",
        status: "Approved",
      }).success
    ).toBe(false);
    expect(
      updateRequestSchema.safeParse({
        title: "Title",
        description: "Desc",
        createdBy: "someone-else",
      }).success
    ).toBe(false);
  });

  it("supports full Creator lifecycle: create -> edit draft -> submit -> verify history & lock edits", async () => {
    const creator = await seedUser(
      db,
      "u-creator-1",
      UserRole.Creator,
      "c1@example.com",
      "Creator One"
    );
    const ctx = makeContext(db, "local", creator);

    // 1. Create Draft
    const created = await createRequestForWorkspace(
      { title: "Initial title", description: "Initial description" },
      ctx
    );
    expect(created.request.status).toBe(RequestStatus.Draft);

    // 2. Edit owned Draft (must NOT fabricate WorkflowEvent)
    const edited = await updateDraftRequestForWorkspace(
      created.request.id,
      { title: "Updated monitor request", description: "Need 27-inch 4K monitor" },
      ctx
    );
    expect(edited.request.title).toBe("Updated monitor request");
    expect(edited.request.description).toBe("Need 27-inch 4K monitor");
    expect(edited.request.status).toBe(RequestStatus.Draft);

    const historyAfterEdit = await getRequestHistoryForWorkspace(
      created.request.id,
      ctx
    );
    expect(historyAfterEdit).toHaveLength(1);
    expect(historyAfterEdit[0]?.toStatus).toBe(RequestStatus.Draft);

    // 3. Submit Draft
    const submitted = await submitRequestForWorkspace(created.request.id, ctx);
    expect(submitted.request.status).toBe(RequestStatus.Submitted);

    // 4. Editing after submission must fail with 409 CONFLICT
    await expect(
      updateDraftRequestForWorkspace(
        created.request.id,
        { title: "Too late", description: "Should fail" },
        ctx
      )
    ).rejects.toMatchObject({ statusCode: 409 });

    // 5. History records Created -> Submitted accurately
    const historyAfterSubmit = await getRequestHistoryForWorkspace(
      created.request.id,
      ctx
    );
    expect(historyAfterSubmit).toHaveLength(2);
    expect(historyAfterSubmit[1]?.fromStatus).toBe(RequestStatus.Draft);
    expect(historyAfterSubmit[1]?.toStatus).toBe(RequestStatus.Submitted);
  });

  it("enforces ownership, role restrictions, and workspace isolation on draft edits", async () => {
    const creatorA = await seedUser(
      db,
      "u-creator-a",
      UserRole.Creator,
      "ca@example.com",
      "Creator A"
    );
    const creatorB = await seedUser(
      db,
      "u-creator-b",
      UserRole.Creator,
      "cb@example.com",
      "Creator B"
    );
    const reviewer = await seedUser(
      db,
      "u-reviewer",
      UserRole.Reviewer,
      "rev@example.com",
      "Reviewer"
    );
    const cloudCreator = await seedUser(
      otherDb,
      "u-creator-a",
      UserRole.Creator,
      "ca@example.com",
      "Cloud Creator A"
    );

    const ctxA = makeContext(db, "local", creatorA);
    const ctxB = makeContext(db, "local", creatorB);
    const ctxRev = makeContext(db, "local", reviewer);
    const ctxCloud = makeContext(otherDb, "cloud", cloudCreator);

    const created = await createRequestForWorkspace(
      { title: "Private Draft A", description: "Top secret" },
      ctxA
    );

    // Creator B cannot read or edit Creator A's draft (404)
    await expect(
      getRequestByIdForWorkspace(created.request.id, ctxB)
    ).rejects.toMatchObject({ statusCode: 404 });
    await expect(
      updateDraftRequestForWorkspace(
        created.request.id,
        { title: "Hijack", description: "Nope" },
        ctxB
      )
    ).rejects.toMatchObject({ statusCode: 404 });

    // Reviewer cannot edit drafts (403)
    await expect(
      updateDraftRequestForWorkspace(
        created.request.id,
        { title: "Rev edit", description: "Nope" },
        ctxRev
      )
    ).rejects.toMatchObject({ statusCode: 403 });

    // Cloud workspace cannot see or edit Local draft (404)
    await expect(
      updateDraftRequestForWorkspace(
        created.request.id,
        { title: "Cross-workspace", description: "Nope" },
        ctxCloud
      )
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it("handles cancellation eligibility and concurrent draft edit vs submit safely", async () => {
    const creator = await seedUser(
      db,
      "u-creator",
      UserRole.Creator,
      "c@example.com",
      "Creator"
    );
    const reviewer = await seedUser(
      db,
      "u-reviewer",
      UserRole.Reviewer,
      "r@example.com",
      "Reviewer"
    );

    const ctxCreator = makeContext(db, "local", creator);
    const ctxReviewer = makeContext(db, "local", reviewer);

    // Cancel Draft succeeds
    const draft = await createRequestForWorkspace(
      { title: "Cancelable Draft", description: "Will cancel" },
      ctxCreator
    );
    const cancelled = await cancelRequestForWorkspace(
      draft.request.id,
      ctxCreator
    );
    expect(cancelled.request.status).toBe(RequestStatus.Cancelled);

    // Duplicate cancel fails with 409
    await expect(
      cancelRequestForWorkspace(draft.request.id, ctxCreator)
    ).rejects.toMatchObject({ statusCode: 409 });

    // Approved request cannot be cancelled (409)
    const approvedDraft = await createRequestForWorkspace(
      { title: "Approve Me", description: "Soon approved" },
      ctxCreator
    );
    await submitRequestForWorkspace(approvedDraft.request.id, ctxCreator);
    await approveRequestForWorkspace(approvedDraft.request.id, ctxReviewer);
    await expect(
      cancelRequestForWorkspace(approvedDraft.request.id, ctxCreator)
    ).rejects.toMatchObject({ statusCode: 409 });

    // Concurrent edit vs submit: submit succeeds and edit never overwrites submitted state
    const raceDraft = await createRequestForWorkspace(
      { title: "Original Race Title", description: "Original" },
      ctxCreator
    );
    const results = await Promise.allSettled([
      submitRequestForWorkspace(raceDraft.request.id, ctxCreator),
      updateDraftRequestForWorkspace(
        raceDraft.request.id,
        { title: "Stale Edit", description: "Race" },
        ctxCreator
      ),
    ]);
    expect(results[0]?.status).toBe("fulfilled");
    const finalRecord = await getRequestByIdForWorkspace(
      raceDraft.request.id,
      ctxCreator
    );
    expect(finalRecord.request.status).toBe(RequestStatus.Submitted);
  });
});
