import { NextResponse, type NextRequest } from "next/server";
import { validateSafeRedirectPath } from "@/config/auth.config";
import {
  getWorkspaceConfig,
  isWorkspaceEnabled,
} from "@/config/workspace.config";
import { createSupabaseServerClientForConfig } from "@/lib/supabase/server";
import { getDatabaseForWorkspace } from "@/server/database/database-resolver";
import { syncSupabaseIdentity } from "@/server/auth/identity-sync.service";
import { setWorkspacePreferenceCookie } from "@/server/workspace/workspace-cookie";
import { AppError } from "@/server/errors/app-error";

function redirectToError(origin: string, reason: string) {
  const url = new URL("/auth-error", origin);
  url.searchParams.set("reason", reason);
  return NextResponse.redirect(url);
}

/**
 * Cloud Workspace PKCE Google OAuth callback.
 * Always binds strictly to Cloud Workspace and syncs exclusively into `cloudPrisma`.
 * Never creates a Local demo session and never logs codes or tokens.
 */
export async function GET(request: NextRequest) {
  let config;
  try {
    config = getWorkspaceConfig();
  } catch {
    return NextResponse.redirect(
      new URL("/auth-error?reason=configuration", request.nextUrl.origin)
    );
  }

  const trustedOrigin = config.appOrigin;

  if (
    !isWorkspaceEnabled("cloud", config) ||
    !config.supabaseUrl ||
    !config.supabasePublishableKey
  ) {
    return redirectToError(trustedOrigin, "mode_unavailable");
  }

  const { searchParams } = request.nextUrl;
  const oauthError = searchParams.get("error");
  const code = searchParams.get("code");
  const safeNext = validateSafeRedirectPath(
    searchParams.get("next"),
    "/dashboard"
  );

  if (oauthError) {
    return redirectToError(
      trustedOrigin,
      oauthError === "access_denied" ? "cancelled" : "oauth_failed"
    );
  }

  if (!code) {
    return redirectToError(trustedOrigin, "missing_code");
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClientForConfig(
      config.supabaseUrl,
      config.supabasePublishableKey
    );
  } catch {
    return redirectToError(trustedOrigin, "configuration");
  }

  const { error: exchangeError } =
    await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    return redirectToError(trustedOrigin, "exchange_failed");
  }

  const {
    data: { user: supabaseUser },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !supabaseUser || !supabaseUser.email) {
    return redirectToError(trustedOrigin, "identity_missing");
  }

  const metadata = supabaseUser.user_metadata ?? {};
  const rawName =
    typeof metadata.full_name === "string"
      ? metadata.full_name
      : typeof metadata.name === "string"
        ? metadata.name
        : null;
  const rawAvatar =
    typeof metadata.avatar_url === "string"
      ? metadata.avatar_url
      : typeof metadata.picture === "string"
        ? metadata.picture
        : null;

  try {
    await syncSupabaseIdentity(
      {
        authUserId: supabaseUser.id,
        email: supabaseUser.email,
        name: rawName,
        avatarUrl: rawAvatar,
      },
      getDatabaseForWorkspace("cloud")
    );
  } catch (error) {
    if (error instanceof AppError && error.statusCode === 409) {
      return redirectToError(trustedOrigin, "identity_conflict");
    }
    return redirectToError(trustedOrigin, "sync_failed");
  }

  const response = NextResponse.redirect(`${trustedOrigin}${safeNext}`);
  setWorkspacePreferenceCookie(response, "cloud", trustedOrigin);
  return response;
}
