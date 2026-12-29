"use client";

import type { Permission } from "@/constants/permissions";
import type { UserRole } from "@/constants/roles";
import {
  getRolePermissions,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
} from "@/lib/permissions";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";

/**
 * Presentation-only client permission hooks backed by the existing
 * TanStack Query `useCurrentUser` cache (no duplicate API calls).
 *
 * SECURITY: These hooks are strictly for UI visibility. Every protected
 * server operation must independently enforce server-side authorization.
 */
export function useRole(): {
  role: UserRole | null;
  isLoading: boolean;
  isAuthenticated: boolean;
} {
  const { data: user, isPending, isError } = useCurrentUser();
  const isAuthenticated = Boolean(user && !isError);

  return {
    role: isAuthenticated ? user!.role : null,
    isLoading: isPending,
    isAuthenticated,
  };
}

export function usePermissions() {
  const { role, isLoading, isAuthenticated } = useRole();
  const permissions: readonly Permission[] = role ? getRolePermissions(role) : [];

  return {
    role,
    permissions,
    isLoading,
    isAuthenticated,
    can: (permission: Permission) =>
      role ? hasPermission(role, permission) : false,
    canAll: (required: readonly Permission[]) =>
      role ? hasAllPermissions(role, required) : false,
    canAny: (required: readonly Permission[]) =>
      role ? hasAnyPermission(role, required) : false,
  };
}

export function useCan(permission: Permission): {
  allowed: boolean;
  isLoading: boolean;
} {
  const { role, isLoading } = useRole();
  return {
    allowed: role ? hasPermission(role, permission) : false,
    isLoading,
  };
}
