import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AuthSource, UserRole } from "@prisma/client";
import {
  createIsolatedTestDatabase,
  type IsolatedTestDatabase,
} from "../../helpers/test-db";
import {
  sanitizeAvatarUrl,
  syncSupabaseIdentity,
} from "@/server/auth/identity-sync.service";
import { assignRoleToSupabaseUser } from "@/server/auth/role-provisioning.service";
import { AppError } from "@/server/errors/app-error";

describe("Supabase identity synchronization and role provisioning", () => {
  let testDb: IsolatedTestDatabase;

  beforeEach(() => {
    testDb = createIsolatedTestDatabase();
  });

  afterEach(async () => {
    await testDb.cleanup();
  });

  it("provisions new verified Google identity with Creator role by default and sanitizes avatar URL", async () => {
    const user = await syncSupabaseIdentity(
      {
        authUserId: "sb-user-1",
        email: "  NewUser@Example.COM ",
        name: "  Jane   Doe  ",
        avatarUrl: "javascript:alert(1)",
      },
      testDb.prisma
    );

    expect(user.email).toBe("newuser@example.com");
    expect(user.name).toBe("Jane Doe");
    expect(user.avatarUrl).toBeNull();
    expect(user.role).toBe(UserRole.Creator);
    expect(user.authSource).toBe(AuthSource.supabase);
    expect(sanitizeAvatarUrl("https://lh3.googleusercontent.com/a/avatar")).toBe(
      "https://lh3.googleusercontent.com/a/avatar"
    );
  });

  it("reuses linked identity on repeat login, updates safe profile fields, and preserves existing role", async () => {
    const first = await syncSupabaseIdentity(
      {
        authUserId: "sb-user-2",
        email: "reviewer.real@example.com",
        name: "Initial Name",
        avatarUrl: "https://lh3.googleusercontent.com/a/one",
      },
      testDb.prisma
    );

    // Promote through trusted server-only provisioning
    const promoted = await assignRoleToSupabaseUser(
      { authUserId: "sb-user-2", role: UserRole.Reviewer },
      testDb.prisma
    );
    expect(promoted.role).toBe(UserRole.Reviewer);

    // Repeat sign-in updates display name & avatar but preserves id & Reviewer role
    const second = await syncSupabaseIdentity(
      {
        authUserId: "sb-user-2",
        email: "reviewer.real@example.com",
        name: "Updated Name",
        avatarUrl: "https://lh3.googleusercontent.com/a/two",
      },
      testDb.prisma
    );

    expect(second.id).toBe(first.id);
    expect(second.name).toBe("Updated Name");
    expect(second.avatarUrl).toBe("https://lh3.googleusercontent.com/a/two");
    expect(second.role).toBe(UserRole.Reviewer);
    expect(await testDb.prisma.user.count()).toBe(1);
  });

  it("refuses automatic email linking and protects demo identities from OAuth takeover", async () => {
    await testDb.prisma.user.create({
      data: {
        id: "seed-user-creator",
        name: "Demo Creator",
        email: "creator@example.com",
        role: UserRole.Creator,
        authSource: AuthSource.demo,
      },
    });

    await expect(
      syncSupabaseIdentity(
        {
          authUserId: "sb-attacker",
          email: "creator@example.com",
          name: "Attacker",
        },
        testDb.prisma
      )
    ).rejects.toMatchObject({
      code: "CONFLICT",
      statusCode: 409,
    });

    // Existing non-demo local user with matching email must also not be auto-linked
    await testDb.prisma.user.create({
      data: {
        name: "Existing Local",
        email: "local@example.com",
        role: UserRole.Reviewer,
        authSource: AuthSource.supabase,
      },
    });

    await expect(
      syncSupabaseIdentity(
        {
          authUserId: "sb-other",
          email: "local@example.com",
          name: "Other",
        },
        testDb.prisma
      )
    ).rejects.toBeInstanceOf(AppError);
  });

  it("handles concurrent first-time callbacks for the same authUserId without duplicate rows", async () => {
    const [a, b] = await Promise.all([
      syncSupabaseIdentity(
        {
          authUserId: "sb-concurrent",
          email: "concurrent@example.com",
          name: "Concurrent User",
        },
        testDb.prisma
      ),
      syncSupabaseIdentity(
        {
          authUserId: "sb-concurrent",
          email: "concurrent@example.com",
          name: "Concurrent User",
        },
        testDb.prisma
      ),
    ]);

    expect(a.id).toBe(b.id);
    expect(await testDb.prisma.user.count()).toBe(1);
  });

  it("refuses to reassign role on demo users via administrative helper", async () => {
    await testDb.prisma.user.create({
      data: {
        id: "seed-user-creator",
        authUserId: "fake-auth-id",
        name: "Demo Creator",
        email: "creator@example.com",
        role: UserRole.Creator,
        authSource: AuthSource.demo,
      },
    });

    await expect(
      assignRoleToSupabaseUser(
        { authUserId: "fake-auth-id", role: UserRole.Reviewer },
        testDb.prisma
      )
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      statusCode: 403,
    });
  });
});
