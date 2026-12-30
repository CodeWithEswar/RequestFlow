"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { CACHE_POLICIES } from "@/config/cache.config";
import { setSessionTransition } from "@/features/auth/session-transition";
import type { AuthenticatedUser } from "@/server/auth/auth.types";
import type { ApiResponse } from "@/types/api";

export const AUTH_QUERY_KEY = ["auth", "current-user"] as const;
const AUTH_SYNC_CHANNEL = "requestflow-auth-sync";
const AUTH_SYNC_STORAGE_KEY = "requestflow-auth-event";

function broadcastAuthChange(type: "signed-in" | "signed-out") {
  const event = { type, at: Date.now() };
  try {
    // Storage events reach other tabs only. The initiating tab already navigates.
    window.localStorage.setItem(AUTH_SYNC_STORAGE_KEY, JSON.stringify(event));
  } catch {
    // Storage can be disabled in private browsing.
    try {
      const channel = new BroadcastChannel(AUTH_SYNC_CHANNEL);
      channel.postMessage(event);
      channel.close();
    } catch {
      // Tab synchronization is optional when both browser APIs are unavailable.
    }
  }
}

export function useAuthTabSync() {
  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    const handleEvent = (type?: string) => {
      if (type === "signed-out") {
        setSessionTransition("signing-out");
        void queryClient.cancelQueries();
        queryClient.clear();
        window.location.replace("/workspace");
      } else if (type === "signed-in") {
        void queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEY });
        router.refresh();
      }
    };

    let channel: BroadcastChannel | undefined;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(AUTH_SYNC_CHANNEL);
      channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
        handleEvent(event.data?.type);
      };
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key !== AUTH_SYNC_STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue) as { type?: string };
        handleEvent(parsed.type);
      } catch {
        // Ignore malformed payloads.
      }
    };

    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      channel?.close();
    };
  }, [queryClient, router]);
}

export function useCurrentUser(options?: { enabled?: boolean }) {
  return useQuery<AuthenticatedUser | null>({
    queryKey: AUTH_QUERY_KEY,
    enabled: options?.enabled ?? true,
    staleTime: CACHE_POLICIES.profile.staleTime,
    gcTime: CACHE_POLICIES.profile.gcTime,
    retry: false,
    queryFn: async () => {
      const response = await fetch("/api/auth/me", {
        method: "GET",
        cache: "no-store",
      });

      if (response.status === 401) {
        return null;
      }

      const payload = (await response.json()) as ApiResponse<AuthenticatedUser>;
      if (!response.ok || !payload.success) {
        throw new Error(
          !payload.success
            ? payload.error.message
            : "Unable to verify your session."
        );
      }

      return payload.data;
    },
  });
}

export function useGoogleSignIn() {
  const lockRef = useRef(false);

  return useMutation<void, Error, { nextPath?: string } | undefined>({
    retry: false,
    mutationFn: async (input) => {
      if (lockRef.current) {
        return;
      }
      lockRef.current = true;

      try {
        const supabase = getSupabaseBrowserClient();
        const callbackUrl = new URL("/auth/callback", window.location.origin);
        if (input?.nextPath && input.nextPath.startsWith("/")) {
          callbackUrl.searchParams.set("next", input.nextPath);
        }

        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: callbackUrl.toString(),
          },
        });

        if (error) {
          throw new Error("Unable to start Google sign-in. Please try again.");
        }
      } catch {
        lockRef.current = false;
        throw new Error("Unable to start Google sign-in. Please try again.");
      }
    },
    onError: (error) => {
      toast.error("Sign-in failed", {
        description: error.message,
      });
    },
  });
}

export function useDemoSignIn() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const lockRef = useRef(false);

  return useMutation<AuthenticatedUser, Error, "creator" | "reviewer">({
    retry: false,
    mutationFn: async (account) => {
      if (lockRef.current) {
        throw new Error("Sign-in already in progress.");
      }
      lockRef.current = true;

      try {
        const response = await fetch("/api/auth/demo", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ account }),
        });

        const payload = (await response.json()) as ApiResponse<AuthenticatedUser>;
        if (!response.ok || !payload.success) {
          throw new Error(
            !payload.success
              ? payload.error.message
              : "Unable to sign in with the demonstration account."
          );
        }

        return payload.data;
      } finally {
        lockRef.current = false;
      }
    },
    onSuccess: (user) => {
      queryClient.clear();
      queryClient.setQueryData(AUTH_QUERY_KEY, user);
      broadcastAuthChange("signed-in");
      toast.success(`Signed in as ${user.name}`, {
        description: "Local demonstration session active.",
      });
      router.replace("/dashboard");
      router.refresh();
    },
    onError: (error) => {
      if (error.message !== "Sign-in already in progress.") {
        toast.error("Unable to sign in", {
          description: error.message,
        });
      }
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const lockRef = useRef(false);

  return useMutation<{ redirectTo?: string }, Error, void>({
    retry: false,
    mutationFn: async () => {
      if (lockRef.current) {
        return {};
      }
      lockRef.current = true;
      setSessionTransition("signing-out");

      try {
        await queryClient.cancelQueries();
        const response = await fetch("/api/auth/logout", {
          method: "POST",
        });

        if (!response.ok) {
          throw new Error("Unable to sign out right now. Please try again.");
        }
        const payload = (await response.json()) as ApiResponse<{
          signedOut: boolean;
          redirectTo?: string;
        }>;
        return payload.success ? payload.data : {};
      } catch (error) {
        lockRef.current = false;
        setSessionTransition(null);
        throw error;
      }
    },
    onSuccess: (data) => {
      queryClient.clear();
      broadcastAuthChange("signed-out");
      // Keep the blocking overlay mounted during a full hard navigation so no
      // stale protected UI remains interactive or flashes after session clearing.
      window.location.replace(data.redirectTo || "/workspace");
    },
    onError: (error) => {
      setSessionTransition(null);
      toast.error("Sign-out failed", {
        description: error.message,
      });
    },
  });
}
