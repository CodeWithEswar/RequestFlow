import "server-only";

import { cache } from "react";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { AuthSource, type PrismaClient } from "@prisma/client";
import {
  getWorkspaceConfig,
  isWorkspaceEnabled,
  type ResolvedWorkspaceConfig,
} from "@/config/workspace.config";
import { ERROR_CODES } from "@/constants/error-codes";
import { createSupabaseServerClientForConfig } from "@/lib/supabase/server";
import { getDatabaseForWorkspace } from "@/server/database/database-resolver";
import { AppError } from "@/server/errors/app-error";
import {
  DEMO_SESSION_COOKIE_NAME,
  getDemoSessionUser,
} from "@/server/auth/demo-auth.service";
import type { AuthenticatedUser } from "@/server/auth/auth.types";
import { WORKSPACE_COOKIE_NAME, type WorkspaceType } from "@/types/workspace";
import { readWorkspacePreference } from "@/server/workspace/workspace-cookie";
import { isSessionBoundToWorkspace } from "@/server/workspace/workspace-policy";
import type { UserRole } from "@/constants/roles";

export interface WorkspaceContext {
  workspace: WorkspaceType;
  authSource: "supabase" | "demo";
  user: AuthenticatedUser;
  role: UserRole;
  db: PrismaClient;
}

async function resolveCloudSessionUser(
  config: ResolvedWorkspaceConfig
): Promise<AuthenticatedUser | null> {
  if (
    !isWorkspaceEnabled("cloud", config) ||
    !config.supabaseUrl ||
    !config.supabasePublishableKey
  ) {
    return null;
  }

  const supabase = await createSupabaseServerClientForConfig(
    config.supabaseUrl,
    config.supabasePublishableKey
  );
  const {
    data: { user: supabaseUser },
    error,
  } = await supabase.auth.getUser();

  if (error || !supabaseUser) {
    return null;
  }

  const cloudDb = getDatabaseForWorkspace("cloud");
  const localUser = await cloudDb.user.findUnique({
    where: { authUserId: supabaseUser.id },
  });

  if (!localUser || localUser.authSource !== AuthSource.supabase) {
    return null;
  }

  if (!isSessionBoundToWorkspace("cloud", localUser.authSource)) {
    return null;
  }

  return {
    id: localUser.id,
    name: localUser.name,
    email: localUser.email,
    avatarUrl: localUser.avatarUrl,
    role: localUser.role,
    authSource: localUser.authSource,
    workspace: "cloud",
  };
}

async function resolveLocalSessionUser(
  config: ResolvedWorkspaceConfig
): Promise<AuthenticatedUser | null> {
  if (!isWorkspaceEnabled("local", config)) {
    return null;
  }

  const cookieStore = await cookies();
  const rawToken = cookieStore.get(DEMO_SESSION_COOKIE_NAME)?.value;
  if (!rawToken) {
    return null;
  }

  const localDb = getDatabaseForWorkspace("local");
  const user = await getDemoSessionUser(
    rawToken,
    {
      mode: "demo",
      appOrigin: config.appOrigin,
      enableLocalDemoAuth: true,
      isHostedEnvironment: config.isHostedEnvironment,
      isLoopbackOrigin: config.isLoopbackOrigin,
    },
    localDb
  );

  if (!user || !isSessionBoundToWorkspace("local", user.authSource)) {
    return null;
  }

  return {
    ...user,
    workspace: "local",
  };
}

/**
 * Resolves the request-scoped, verified WorkspaceContext.
 *
 * Security invariants:
 * - If `rf_workspace` preference cookie is set, strictly checks ONLY that
 *   workspace's auth mechanism and database (no cross-workspace fallback).
 * - If no preference cookie is set, resumes an existing valid session only
 *   when that session's workspace is server-enabled.
 * - Never mutates process.env or global workspace state.
 */
async function resolveWorkspaceContextUncached(
  env: Record<string, string | undefined>
): Promise<WorkspaceContext | null> {
  await io();
  const config = getWorkspaceConfig(env);
  const cookieStore = await cookies();
  const preferredWorkspace = readWorkspacePreference(
    cookieStore.get(WORKSPACE_COOKIE_NAME)?.value
  );

  if (preferredWorkspace === "cloud") {
    const user = await resolveCloudSessionUser(config);
    if (!user) return null;
    return {
      workspace: "cloud",
      authSource: "supabase",
      user,
      role: user.role,
      db: getDatabaseForWorkspace("cloud"),
    };
  }

  if (preferredWorkspace === "local") {
    const user = await resolveLocalSessionUser(config);
    if (!user) return null;
    return {
      workspace: "local",
      authSource: "demo",
      user,
      role: user.role,
      db: getDatabaseForWorkspace("local"),
    };
  }

  // No preference cookie: resume a valid enabled session if one exists.
  const cloudUser = await resolveCloudSessionUser(config);
  if (cloudUser) {
    return {
      workspace: "cloud",
      authSource: "supabase",
      user: cloudUser,
      role: cloudUser.role,
      db: getDatabaseForWorkspace("cloud"),
    };
  }

  const localUser = await resolveLocalSessionUser(config);
  if (localUser) {
    return {
      workspace: "local",
      authSource: "demo",
      user: localUser,
      role: localUser.role,
      db: getDatabaseForWorkspace("local"),
    };
  }

  return null;
}

/**
 * Request-scoped React `cache()` memoization eliminates duplicate
 * `supabase.auth.getUser()` + DB user lookups when both ProtectedLayout and
 * the nested page Server Component resolve the session in one render pass.
 * Never shared across different requests or users.
 */
const resolveWorkspaceContextCached = cache(() =>
  resolveWorkspaceContextUncached(process.env)
);

export async function resolveWorkspaceContext(
  env?: Record<string, string | undefined>
): Promise<WorkspaceContext | null> {
  if (env && env !== process.env) {
    return resolveWorkspaceContextUncached(env);
  }
  return resolveWorkspaceContextCached();
}

export async function requireWorkspaceContext(): Promise<WorkspaceContext> {
  const context = await resolveWorkspaceContext();
  if (!context) {
    throw new AppError(
      ERROR_CODES.UNAUTHORIZED,
      "Authentication required.",
      401
    );
  }
  return context;
}
