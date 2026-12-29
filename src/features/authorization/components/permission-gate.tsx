"use client";

import type { ReactNode } from "react";
import type { Permission } from "@/constants/permissions";
import { useCan } from "@/features/authorization/hooks/use-permissions";

interface PermissionGateProps {
  permission: Permission;
  children: ReactNode;
  fallback?: ReactNode;
  loadingFallback?: ReactNode;
}

/**
 * Presentation-only component that hides controls the current role lacks
 * permission to use. Never flashes privileged UI while auth is resolving.
 */
export function PermissionGate({
  permission,
  children,
  fallback = null,
  loadingFallback = null,
}: PermissionGateProps) {
  const { allowed, isLoading } = useCan(permission);

  if (isLoading) {
    return <>{loadingFallback}</>;
  }

  if (!allowed) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
