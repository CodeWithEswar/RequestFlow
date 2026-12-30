"use client";

import { useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  getNavigationForRole,
  getQuickActionsForRole,
  isNavItemActive,
  resolveBreadcrumbs,
  type NavigationItem,
} from "@/config/navigation.config";
import type { UserRole } from "@/constants/roles";

export function useNavigation(role: UserRole | null | undefined) {
  const pathname = usePathname() || "/dashboard";
  const searchParams = useSearchParams();
  const statusParam = searchParams.get("status");

  const groups = useMemo(() => getNavigationForRole(role), [role]);
  const quickActions = useMemo(() => getQuickActionsForRole(role), [role]);
  const breadcrumbs = useMemo(
    () => resolveBreadcrumbs(pathname, statusParam),
    [pathname, statusParam]
  );

  const isActive = useMemo(
    () => (item: Pick<NavigationItem, "href" | "exact">) =>
      isNavItemActive(item, pathname, statusParam),
    [pathname, statusParam]
  );

  return {
    pathname,
    statusParam,
    groups,
    quickActions,
    breadcrumbs,
    isActive,
  };
}
