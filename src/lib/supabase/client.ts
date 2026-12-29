"use client";

import { createBrowserClient } from "@supabase/ssr";
import { resolvePublicSupabaseConfig } from "@/config/auth.public";

let browserClient: ReturnType<typeof createBrowserClient> | undefined;

export function getSupabaseBrowserClient() {
  if (!browserClient) {
    const { url, publishableKey } = resolvePublicSupabaseConfig();
    browserClient = createBrowserClient(url, publishableKey);
  }
  return browserClient;
}
