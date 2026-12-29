import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { AuthSource, UserRole, type PrismaClient } from "@prisma/client";
import { z } from "zod";
import {
  isLocalDemoAllowed,
  type ResolvedAuthConfig,
} from "@/config/auth.config";
import { ERROR_CODES } from "@/constants/error-codes";
import { prisma } from "@/server/database/prisma";
import { AppError } from "@/server/errors/app-error";
import type { AuthenticatedUser } from "@/server/auth/auth.types";

export const DEMO_SESSION_COOKIE_NAME = "rf_demo_session";
export const DEMO_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

export const demoAccountSchema = z
  .object({
    account: z.enum(["creator", "reviewer"]),
  })
  .strict();

export type DemoAccountKey = z.infer<typeof demoAccountSchema>["account"];

export const DEMO_ACCOUNTS = {
  creator: {
    id: "seed-user-creator",
    email: "creator@example.com",
    role: UserRole.Creator,
  },
  reviewer: {
    id: "seed-user-reviewer",
    email: "reviewer@example.com",
    role: UserRole.Reviewer,
  },
} as const satisfies Record<
  DemoAccountKey,
  { id: string; email: string; role: UserRole }
>;

export function hashDemoToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

function assertDemoModeAllowed(config: ResolvedAuthConfig) {
  if (!isLocalDemoAllowed(config)) {
    throw new AppError(
      ERROR_CODES.FORBIDDEN,
      "Local demonstration authentication is disabled.",
      403
    );
  }
}

export async function createDemoSession(
  accountKey: DemoAccountKey,
  config: ResolvedAuthConfig,
  client: PrismaClient = prisma
): Promise<{ rawToken: string; expiresAt: Date; user: AuthenticatedUser }> {
  assertDemoModeAllowed(config);

  const expectedAccount = DEMO_ACCOUNTS[accountKey];
  const user = await client.user.findUnique({
    where: { id: expectedAccount.id },
  });

  if (
    !user ||
    user.authSource !== AuthSource.demo ||
    user.role !== expectedAccount.role
  ) {
    throw new AppError(
      ERROR_CODES.NOT_FOUND,
      "Demonstration account is not seeded. Run `npm run demo:setup`.",
      404
    );
  }

  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashDemoToken(rawToken);
  const expiresAt = new Date(Date.now() + DEMO_SESSION_TTL_MS);

  await client.demoSession.create({
    data: {
      tokenHash,
      userId: user.id,
      expiresAt,
    },
  });

  return {
    rawToken,
    expiresAt,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
      role: user.role,
      authSource: user.authSource,
    },
  };
}

export async function getDemoSessionUser(
  rawToken: string | undefined,
  config: ResolvedAuthConfig,
  client: PrismaClient = prisma
): Promise<AuthenticatedUser | null> {
  if (!isLocalDemoAllowed(config) || !rawToken || rawToken.length < 32) {
    return null;
  }

  const tokenHash = hashDemoToken(rawToken);
  const session = await client.demoSession.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!session) {
    return null;
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    await client.demoSession.deleteMany({ where: { id: session.id } });
    return null;
  }

  if (session.user.authSource !== AuthSource.demo) {
    await client.demoSession.deleteMany({ where: { id: session.id } });
    return null;
  }

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    avatarUrl: session.user.avatarUrl,
    role: session.user.role,
    authSource: session.user.authSource,
  };
}

export async function invalidateDemoSession(
  rawToken: string | undefined,
  client: PrismaClient = prisma
): Promise<void> {
  if (!rawToken || rawToken.length < 16) {
    return;
  }
  const tokenHash = hashDemoToken(rawToken);
  await client.demoSession.deleteMany({ where: { tokenHash } });
}
