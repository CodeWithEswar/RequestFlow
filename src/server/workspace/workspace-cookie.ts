import "server-only";

import type { NextResponse } from "next/server";
import type { ResponseCookies } from "next/dist/compiled/@edge-runtime/cookies";
import { validateWorkspaceType } from "@/config/workspace.config";
import { WORKSPACE_COOKIE_NAME, type WorkspaceType } from "@/types/workspace";

const WORKSPACE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days

export function readWorkspacePreference(
  rawCookieValue: string | undefined
): WorkspaceType | null {
  return validateWorkspaceType(rawCookieValue);
}

export function buildWorkspaceCookieOptions(appOrigin: string) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: appOrigin.startsWith("https://"),
    path: "/",
    maxAge: WORKSPACE_COOKIE_MAX_AGE_SECONDS,
  };
}

export function setWorkspacePreferenceCookie(
  target: NextResponse | { cookies: Pick<ResponseCookies, "set"> },
  workspace: WorkspaceType,
  appOrigin: string
): void {
  target.cookies.set(
    WORKSPACE_COOKIE_NAME,
    workspace,
    buildWorkspaceCookieOptions(appOrigin)
  );
}
