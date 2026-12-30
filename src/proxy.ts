import { NextResponse, type NextRequest } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/session";

const WORKSPACE_COOKIE_NAME = "rf_workspace";
const DEMO_COOKIE_NAME = "rf_demo_session";
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/requests",
  "/review",
  "/activity",
  "/profile",
  "/settings",
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function hasSupabaseCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-"));
}

/**
 * Dual-workspace Next.js 16 proxy boundary.
 * - Never initializes Supabase when the active workspace is purely Local.
 * - Refreshes Supabase SSR cookies for Cloud Workspace sessions & OAuth routes.
 * - Never imports Prisma; authoritative session & DB verification always runs
 *   inside Server Components, Layouts, and Route Handlers.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const preferred = request.cookies.get(WORKSPACE_COOKIE_NAME)?.value;
  const hasDemo = Boolean(request.cookies.get(DEMO_COOKIE_NAME)?.value);
  const hasSb = hasSupabaseCookie(request);

  const cloudEnabled =
    process.env.ENABLE_CLOUD_WORKSPACE !== "false" &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()) &&
    Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
    );

  // Explicit Local workspace never touches Supabase
  if (preferred === "local") {
    if (isProtectedPath(pathname) && !hasDemo) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login/local";
      loginUrl.search = "";
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // Cloud workspace or Supabase session/OAuth route
  if (
    cloudEnabled &&
    (preferred === "cloud" ||
      pathname === "/auth/callback" ||
      pathname === "/login/cloud" ||
      hasSb)
  ) {
    return updateSupabaseSession(request);
  }

  // No workspace cookie and no Supabase cookie
  if (isProtectedPath(pathname) && !hasDemo) {
    const workspaceUrl = request.nextUrl.clone();
    workspaceUrl.pathname = "/workspace";
    workspaceUrl.search = "";
    return NextResponse.redirect(workspaceUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/health|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
