import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getWorkspaceConfig } from "@/config/workspace.config";

/**
 * Request-scoped Supabase server client for explicit URL & publishable key.
 * Always create a new instance per request so cookies are never shared across users.
 */
export async function createSupabaseServerClientForConfig(
  supabaseUrl: string,
  supabasePublishableKey: string
) {
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component; cookie refreshes happen in proxy.ts.
        }
      },
    },
  });
}

export async function createSupabaseServerClient() {
  const config = getWorkspaceConfig();
  if (
    !config.availability.cloud.enabled ||
    !config.supabaseUrl ||
    !config.supabasePublishableKey
  ) {
    throw new Error("Cloud Workspace Supabase configuration is unavailable.");
  }

  return createSupabaseServerClientForConfig(
    config.supabaseUrl,
    config.supabasePublishableKey
  );
}
