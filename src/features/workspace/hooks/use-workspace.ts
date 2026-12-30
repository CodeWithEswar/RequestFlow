"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { setSessionTransition } from "@/features/auth/session-transition";
import type { ApiResponse } from "@/types/api";
import type { WorkspaceType } from "@/types/workspace";

/**
 * Generates workspace- and user-scoped TanStack Query keys so cached data from
 * Cloud and Local workspaces (or different users) can never collide.
 */
export function createWorkspaceQueryKey(
  workspace: WorkspaceType,
  userId: string,
  ...parts: readonly unknown[]
) {
  return ["workspace", workspace, "user", userId, ...parts] as const;
}

export function useSelectWorkspace() {
  const router = useRouter();
  const lockRef = useRef(false);

  return useMutation<
    { workspace: WorkspaceType; redirectTo: string },
    Error,
    WorkspaceType
  >({
    retry: false,
    mutationFn: async (workspace) => {
      if (lockRef.current) {
        throw new Error("Workspace selection already in progress.");
      }
      lockRef.current = true;

      try {
        const response = await fetch("/api/workspace", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ workspace }),
        });

        const payload = (await response.json()) as ApiResponse<{
          workspace: WorkspaceType;
          redirectTo: string;
        }>;
        if (!response.ok || !payload.success) {
          throw new Error(
            !payload.success
              ? payload.error.message
              : "Unable to select workspace."
          );
        }
        return payload.data;
      } finally {
        lockRef.current = false;
      }
    },
    onSuccess: (data) => {
      router.push(data.redirectTo);
      router.refresh();
    },
    onError: (error) => {
      if (error.message !== "Workspace selection already in progress.") {
        toast.error("Workspace unavailable", { description: error.message });
      }
    },
  });
}

export function useSwitchWorkspace() {
  const queryClient = useQueryClient();
  const lockRef = useRef(false);

  return useMutation<
    { workspace: WorkspaceType; redirectTo: string },
    Error,
    WorkspaceType
  >({
    retry: false,
    mutationFn: async (workspace) => {
      if (lockRef.current) {
        throw new Error("Workspace switch already in progress.");
      }
      lockRef.current = true;
      setSessionTransition("switching-workspace");

      try {
        await queryClient.cancelQueries();

        const response = await fetch("/api/workspace/switch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ workspace }),
        });

        const payload = (await response.json()) as ApiResponse<{
          workspace: WorkspaceType;
          redirectTo: string;
        }>;
        if (!response.ok || !payload.success) {
          throw new Error(
            !payload.success
              ? payload.error.message
              : "Unable to switch workspace."
          );
        }
        return payload.data;
      } catch (error) {
        lockRef.current = false;
        setSessionTransition(null);
        throw error;
      }
    },
    onSuccess: (data) => {
      queryClient.clear();
      try {
        window.localStorage.setItem(
          "requestflow-auth-event",
          JSON.stringify({ type: "signed-out", at: Date.now() })
        );
      } catch {
        // Ignore private browsing storage restrictions
      }
      window.location.replace(data.redirectTo);
    },
    onError: (error) => {
      setSessionTransition(null);
      if (error.message !== "Workspace switch already in progress.") {
        toast.error("Switch failed", { description: error.message });
      }
    },
  });
}
