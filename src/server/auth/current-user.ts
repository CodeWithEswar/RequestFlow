import "server-only";

import { cookies } from "next/headers";
import { getWorkspaceConfig, isWorkspaceEnabled } from "@/config/workspace.config";
import { ERROR_CODES } from "@/constants/error-codes";
import { createSupabaseServerClientForConfig } from "@/lib/supabase/server";
import { getDatabaseForWorkspace } from "@/server/database/database-resolver";
import { AppError } from "@/server/errors/app-error";
import {
  DEMO_SESSION_COOKIE_NAME,
  invalidateDemoSession,
} from "@/server/auth/demo-auth.service";
import type { AuthenticatedUser } from "@/server/auth/auth.types";
import { resolveWorkspaceContext } from "@/server/workspace/workspace-context";
import { readWorkspacePreference } from "@/server/workspace/workspace-cookie";
import { WORKSPACE_COOKIE_NAME, type WorkspaceType } from "@/types/workspace";

/**
 * Resolves the currently authenticated user bound to the active verified
 * workspace context (Cloud Supabase or Local Demo).
 */
export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const context = await resolveWorkspaceContext();
  return context ? context.user : null;
}

export async function requireUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AppError(
      ERROR_CODES.UNAUTHORIZED,
      "Authentication required.",
      401
    );
  }
  return user;
}

/**
 * Signs out active session(s) cleanly and returns the appropriate next route.
 * - Invalidates any Local DemoSession in `localPrisma` and clears `rf_demo_session`.
 * - Calls Supabase `signOut({ scope: "local" })` when Cloud is enabled and SB cookies exist.
 */
export async function signOutCurrentUser(): Promise<{
  previousWorkspace: WorkspaceType | null;
  redirectTo: string;
}> {
  const config = getWorkspaceConfig();
  const cookieStore = await cookies();
  const previousWorkspace = readWorkspacePreference(
    cookieStore.get(WORKSPACE_COOKIE_NAME)?.value
  );

  // Clear local demo session if present
  const rawDemoToken = cookieStore.get(DEMO_SESSION_COOKIE_NAME)?.value;
  if (rawDemoToken) {
    try {
      await invalidateDemoSession(rawDemoToken, getDatabaseForWorkspace("local"));
    } catch {
      // Proceed to clear cookie even if session DB lookup failed
    }
    cookieStore.set(DEMO_SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: config.appOrigin.startsWith("https://"),
      path: "/",
      maxAge: 0,
    });
  }

  // Clear Supabase session if Cloud is configured and cookies exist
  const hasSbCookie = cookieStore
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-"));

  if (
    hasSbCookie &&
    isWorkspaceEnabled("cloud", config) &&
    config.supabaseUrl &&
    config.supabasePublishableKey
  ) {
    try {
      const supabase = await createSupabaseServerClientForConfig(
        config.supabaseUrl,
        config.supabasePublishableKey
      );
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      // Best-effort local scope sign-out
    }
  }

  // Always sweep any leftover Supabase SSR cookie chunks (e.g. sb-*-auth-token.0/.1)
  // so stale chunks cannot accumulate across sign-ins and trigger HTTP 431.
  for (const cookie of cookieStore.getAll()) {
    if (cookie.name.startsWith("sb-")) {
      cookieStore.set(cookie.name, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: config.appOrigin.startsWith("https://"),
        path: "/",
        maxAge: 0,
      });
    }
  }

  const redirectTo =
    previousWorkspace === "cloud"
      ? "/login/cloud"
      : previousWorkspace === "local"
        ? "/login/local"
        : "/workspace";

  return { previousWorkspace, redirectTo };
}
