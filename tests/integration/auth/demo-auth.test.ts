import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { UserRole } from "@prisma/client";
import {
  createIsolatedTestDatabase,
  type IsolatedTestDatabase,
} from "../../helpers/test-db";
import { getAuthConfig } from "@/config/auth.config";
import {
  createDemoSession,
  demoAccountSchema,
  getDemoSessionUser,
  hashDemoToken,
  invalidateDemoSession,
} from "@/server/auth/demo-auth.service";
import { seedDatabase } from "../../../prisma/seed";

describe("Local demonstration authentication", () => {
  let testDb: IsolatedTestDatabase;
  const demoConfig = getAuthConfig({
    AUTH_MODE: "demo",
    ENABLE_LOCAL_DEMO_AUTH: "true",
    APP_ORIGIN: "http://localhost:3000",
  });
  const supabaseConfig = getAuthConfig({
    AUTH_MODE: "supabase",
    APP_ORIGIN: "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  });

  beforeEach(async () => {
    testDb = createIsolatedTestDatabase();
    await seedDatabase(testDb.prisma);
  });

  afterEach(async () => {
    await testDb.cleanup();
  });

  it("creates opaque server-side sessions for Creator and Reviewer and never stores raw token", async () => {
    const creator = await createDemoSession("creator", demoConfig, testDb.prisma);
    expect(creator.user.role).toBe(UserRole.Creator);
    expect(creator.user.authSource).toBe("demo");

    const stored = await testDb.prisma.demoSession.findFirst({
      where: { userId: creator.user.id },
    });
    expect(stored).not.toBeNull();
    expect(stored?.tokenHash).not.toBe(creator.rawToken);
    expect(stored?.tokenHash).toBe(hashDemoToken(creator.rawToken));

    const resolved = await getDemoSessionUser(
      creator.rawToken,
      demoConfig,
      testDb.prisma
    );
    expect(resolved?.id).toBe(creator.user.id);

    const reviewer = await createDemoSession("reviewer", demoConfig, testDb.prisma);
    expect(reviewer.user.role).toBe(UserRole.Reviewer);
  });

  it("rejects arbitrary account names and extra fields via strict schema", () => {
    expect(demoAccountSchema.safeParse({ account: "admin" }).success).toBe(false);
    expect(
      demoAccountSchema.safeParse({ account: "creator", role: "Reviewer" }).success
    ).toBe(false);
    expect(
      demoAccountSchema.safeParse({ account: "creator", email: "x@y.com" }).success
    ).toBe(false);
  });

  it("blocks demo authentication in Supabase mode", async () => {
    await expect(
      createDemoSession("creator", supabaseConfig, testDb.prisma)
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
      statusCode: 403,
    });
  });

  it("rejects invalid and expired tokens and invalidates sessions on logout", async () => {
    const session = await createDemoSession("creator", demoConfig, testDb.prisma);

    expect(
      await getDemoSessionUser("short", demoConfig, testDb.prisma)
    ).toBeNull();
    expect(
      await getDemoSessionUser("x".repeat(48), demoConfig, testDb.prisma)
    ).toBeNull();

    await invalidateDemoSession(session.rawToken, testDb.prisma);
    expect(
      await getDemoSessionUser(session.rawToken, demoConfig, testDb.prisma)
    ).toBeNull();

    // Idempotent repeat logout
    await expect(
      invalidateDemoSession(session.rawToken, testDb.prisma)
    ).resolves.toBeUndefined();

    // Expired session rejected & cleaned up
    const expired = await createDemoSession("reviewer", demoConfig, testDb.prisma);
    await testDb.prisma.demoSession.update({
      where: { tokenHash: hashDemoToken(expired.rawToken) },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    expect(
      await getDemoSessionUser(expired.rawToken, demoConfig, testDb.prisma)
    ).toBeNull();
    expect(
      await testDb.prisma.demoSession.findUnique({
        where: { tokenHash: hashDemoToken(expired.rawToken) },
      })
    ).toBeNull();
  });

  it("keeps demo sessions isolated from real Supabase users", async () => {
    const realDb = createIsolatedTestDatabase();
    try {
      const realUser = await realDb.prisma.user.create({
        data: {
          authUserId: "sb-real-user",
          name: "Real User",
          email: "real@example.com",
          role: UserRole.Reviewer,
          authSource: "supabase",
        },
      });

      const demoSession = await createDemoSession(
        "creator",
        demoConfig,
        testDb.prisma
      );

      // Demo session token cannot resolve anything in real database
      expect(
        await getDemoSessionUser(demoSession.rawToken, demoConfig, realDb.prisma)
      ).toBeNull();
      expect(await realDb.prisma.user.findUnique({ where: { id: realUser.id } })).not.toBeNull();
    } finally {
      await realDb.cleanup();
    }
  });
});
