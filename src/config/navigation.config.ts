import { PERMISSIONS, type Permission } from "@/constants/permissions";
import { USER_ROLES, type UserRole } from "@/constants/roles";
import { hasPermission } from "@/lib/permissions";
import type { DashboardSummary } from "@/server/services/dashboard.service";

export type NavIconKey =
  | "overview"
  | "requests"
  | "drafts"
  | "submitted"
  | "reviewQueue"
  | "approved"
  | "rejected"
  | "history"
  | "activity"
  | "profile"
  | "settings"
  | "create";

export type NavCountKey =
  | "creatorTotal"
  | "creatorDraft"
  | "creatorSubmitted"
  | "reviewerPending"
  | "reviewerApproved"
  | "reviewerRejected";

export interface NavigationItem {
  id: string;
  label: string;
  href: string;
  icon: NavIconKey;
  group: "workspace" | "account";
  /** Role restriction (deny-by-default if role is missing or unknown). */
  roles: readonly UserRole[];
  /** Centralized RBAC permission required for UI visibility. */
  requiredPermission?: Permission;
  /** Optional count mapped from `useDashboardSummary()`. */
  countKey?: NavCountKey;
  /** Match exact pathname (and query if present). */
  exact?: boolean;
}

export interface NavigationGroup {
  id: "workspace" | "account";
  label: string;
  items: NavigationItem[];
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface RouteMetadata {
  pattern: string;
  label: string;
  parent?: string;
}

export interface QuickActionItem {
  id: string;
  label: string;
  description: string;
  href: string;
  icon: NavIconKey;
  roles: readonly UserRole[];
  requiredPermission?: Permission;
}

const ALL_ROLES: readonly UserRole[] = [USER_ROLES.CREATOR, USER_ROLES.REVIEWER];

/**
 * Centralized role-based navigation registry.
 *
 * SECURITY: Navigation visibility is strictly presentation-level UX.
 * Every route and API independently enforces server-side authentication,
 * workspace isolation, RBAC permissions, and resource ownership.
 */
export const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  {
    id: "overview",
    label: "Overview",
    href: "/dashboard",
    icon: "overview",
    group: "workspace",
    roles: ALL_ROLES,
    requiredPermission: PERMISSIONS.DASHBOARD_VIEW,
    exact: true,
  },
  // Creator navigation
  {
    id: "my-requests",
    label: "My requests",
    href: "/requests",
    icon: "requests",
    group: "workspace",
    roles: [USER_ROLES.CREATOR],
    requiredPermission: PERMISSIONS.REQUEST_READ_OWN,
    countKey: "creatorTotal",
    exact: true,
  },
  {
    id: "drafts",
    label: "Drafts",
    href: "/requests?status=Draft",
    icon: "drafts",
    group: "workspace",
    roles: [USER_ROLES.CREATOR],
    requiredPermission: PERMISSIONS.REQUEST_READ_OWN,
    countKey: "creatorDraft",
  },
  {
    id: "submitted",
    label: "Submitted",
    href: "/requests?status=Submitted",
    icon: "submitted",
    group: "workspace",
    roles: [USER_ROLES.CREATOR],
    requiredPermission: PERMISSIONS.REQUEST_READ_OWN,
    countKey: "creatorSubmitted",
  },
  // Reviewer navigation
  {
    id: "review-queue",
    label: "Review queue",
    href: "/review",
    icon: "reviewQueue",
    group: "workspace",
    roles: [USER_ROLES.REVIEWER],
    requiredPermission: PERMISSIONS.REQUEST_READ_REVIEWABLE,
    countKey: "reviewerPending",
    exact: true,
  },
  {
    id: "approved",
    label: "Approved",
    href: "/review?status=Approved",
    icon: "approved",
    group: "workspace",
    roles: [USER_ROLES.REVIEWER],
    requiredPermission: PERMISSIONS.REQUEST_READ_REVIEWABLE,
    countKey: "reviewerApproved",
  },
  {
    id: "rejected",
    label: "Rejected",
    href: "/review?status=Rejected",
    icon: "rejected",
    group: "workspace",
    roles: [USER_ROLES.REVIEWER],
    requiredPermission: PERMISSIONS.REQUEST_READ_REVIEWABLE,
    countKey: "reviewerRejected",
  },
  {
    id: "decision-history",
    label: "Decision history",
    href: "/review/history",
    icon: "history",
    group: "workspace",
    roles: [USER_ROLES.REVIEWER],
    requiredPermission: PERMISSIONS.WORKFLOW_HISTORY_READ,
    exact: true,
  },
  // Shared workspace items
  {
    id: "activity",
    label: "Activity",
    href: "/activity",
    icon: "activity",
    group: "workspace",
    roles: ALL_ROLES,
    requiredPermission: PERMISSIONS.WORKFLOW_HISTORY_READ,
    exact: true,
  },
  // Account items
  {
    id: "profile",
    label: "Profile",
    href: "/profile",
    icon: "profile",
    group: "account",
    roles: ALL_ROLES,
    exact: true,
  },
  {
    id: "settings",
    label: "Settings",
    href: "/settings",
    icon: "settings",
    group: "account",
    roles: ALL_ROLES,
    exact: true,
  },
] as const;

export const QUICK_ACTIONS: readonly QuickActionItem[] = [
  {
    id: "new-request",
    label: "New request",
    description: "Create a new draft approval request",
    href: "/requests/new",
    icon: "create",
    roles: [USER_ROLES.CREATOR],
    requiredPermission: PERMISSIONS.REQUEST_CREATE,
  },
  {
    id: "open-review-queue",
    label: "Open review queue",
    description: "Review requests waiting for a decision",
    href: "/review",
    icon: "reviewQueue",
    roles: [USER_ROLES.REVIEWER],
    requiredPermission: PERMISSIONS.REQUEST_READ_REVIEWABLE,
  },
  {
    id: "open-decision-history",
    label: "View decision history",
    description: "Browse recorded approvals and rejections",
    href: "/review/history",
    icon: "history",
    roles: [USER_ROLES.REVIEWER],
    requiredPermission: PERMISSIONS.WORKFLOW_HISTORY_READ,
  },
  {
    id: "view-activity",
    label: "View activity",
    description: "Browse recent workflow events",
    href: "/activity",
    icon: "activity",
    roles: ALL_ROLES,
    requiredPermission: PERMISSIONS.WORKFLOW_HISTORY_READ,
  },
  {
    id: "open-settings",
    label: "Open settings",
    description: "Appearance and workspace preferences",
    href: "/settings",
    icon: "settings",
    roles: ALL_ROLES,
  },
] as const;

/**
 * Centralized breadcrumb metadata registry.
 * Avoids deriving user-facing labels directly from raw URL segments or IDs.
 */
export const ROUTE_METADATA: readonly RouteMetadata[] = [
  { pattern: "/dashboard", label: "Overview" },
  { pattern: "/requests", label: "My requests", parent: "/dashboard" },
  { pattern: "/requests/new", label: "New request", parent: "/requests" },
  { pattern: "/requests/[id]", label: "Request details", parent: "/requests" },
  { pattern: "/review", label: "Review queue", parent: "/dashboard" },
  { pattern: "/review/history", label: "Decision history", parent: "/review" },
  { pattern: "/review/[id]", label: "Review request", parent: "/review" },
  { pattern: "/activity", label: "Activity", parent: "/dashboard" },
  { pattern: "/profile", label: "Profile", parent: "/dashboard" },
  { pattern: "/settings", label: "Settings", parent: "/dashboard" },
] as const;

const GROUP_LABELS: Record<"workspace" | "account", string> = {
  workspace: "Workspace",
  account: "Account",
};

function isKnownRole(role: UserRole | null | undefined): role is UserRole {
  return role === USER_ROLES.CREATOR || role === USER_ROLES.REVIEWER;
}

/**
 * Returns grouped navigation items authorized for the given role.
 * Denies by default if the role is missing or unknown.
 */
export function getNavigationForRole(
  role: UserRole | null | undefined
): NavigationGroup[] {
  if (!isKnownRole(role)) return [];

  const allowed = NAVIGATION_ITEMS.filter((item) => {
    if (!item.roles.includes(role)) return false;
    if (item.requiredPermission && !hasPermission(role, item.requiredPermission)) {
      return false;
    }
    return true;
  });

  const groups: NavigationGroup[] = [];
  for (const groupId of ["workspace", "account"] as const) {
    const items = allowed.filter((item) => item.group === groupId);
    if (items.length > 0) {
      groups.push({
        id: groupId,
        label: GROUP_LABELS[groupId],
        items,
      });
    }
  }

  return groups;
}

export function getFlatNavigationForRole(
  role: UserRole | null | undefined
): NavigationItem[] {
  return getNavigationForRole(role).flatMap((group) => group.items);
}

export function getQuickActionsForRole(
  role: UserRole | null | undefined
): QuickActionItem[] {
  if (!isKnownRole(role)) return [];
  return QUICK_ACTIONS.filter((action) => {
    if (!action.roles.includes(role)) return false;
    if (
      action.requiredPermission &&
      !hasPermission(role, action.requiredPermission)
    ) {
      return false;
    }
    return true;
  });
}

/**
 * Splits a navigation href into pathname + optional status query filter.
 */
export function parseNavHref(href: string): {
  pathname: string;
  status: string | null;
} {
  const [pathnamePart, queryPart] = href.split("?");
  const params = new URLSearchParams(queryPart ?? "");
  return {
    pathname: pathnamePart || "/",
    status: params.get("status"),
  };
}

/**
 * Determines whether a navigation item is active for the current pathname and search params.
 * Properly distinguishes `/requests` from `/requests?status=Draft`, and `/requests/[id]`
 * highlights the parent `/requests` collection.
 */
export function isNavItemActive(
  item: Pick<NavigationItem, "href" | "exact">,
  pathname: string,
  statusParam: string | null
): boolean {
  const target = parseNavHref(item.href);

  // Query-filtered navigation item (e.g., Drafts / Submitted / Approved / Rejected)
  if (target.status) {
    return pathname === target.pathname && statusParam === target.status;
  }

  // Exact collection item: stay inactive when a specific status tab is active
  if (item.href === "/requests" || item.href === "/review") {
    if (pathname === target.pathname) {
      return !statusParam;
    }
    if (item.href === "/review" && pathname === "/review/history") {
      return false;
    }
    return pathname.startsWith(`${target.pathname}/`);
  }

  if (item.exact) {
    return pathname === target.pathname;
  }

  return (
    pathname === target.pathname || pathname.startsWith(`${target.pathname}/`)
  );
}

function matchRoutePattern(pattern: string, pathname: string): boolean {
  if (pattern === pathname) return true;
  const patternParts = pattern.split("/").filter(Boolean);
  const pathParts = pathname.split("/").filter(Boolean);
  if (patternParts.length !== pathParts.length) return false;

  return patternParts.every(
    (segment, index) =>
      segment === pathParts[index] ||
      (segment.startsWith("[") && segment.endsWith("]"))
  );
}

const STATUS_FILTER_LABELS: Readonly<Record<string, string>> = {
  Draft: "Drafts",
  Submitted: "Submitted",
  Approved: "Approved",
  Rejected: "Rejected",
  Cancelled: "Cancelled",
};

/**
 * Resolves breadcrumb items from centralized metadata.
 * Never outputs raw dynamic IDs or arbitrary URL segments.
 */
export function resolveBreadcrumbs(
  pathname: string,
  statusParam?: string | null
): BreadcrumbItem[] {
  const normalizedPath =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname || "/dashboard";

  const matched =
    ROUTE_METADATA.find((entry) => entry.pattern === normalizedPath) ??
    ROUTE_METADATA.find((entry) => matchRoutePattern(entry.pattern, normalizedPath));

  if (!matched) {
    return [{ label: "Overview", href: "/dashboard" }];
  }

  const trail: RouteMetadata[] = [];
  let current: RouteMetadata | undefined = matched;
  const visited = new Set<string>();

  while (current && !visited.has(current.pattern)) {
    visited.add(current.pattern);
    trail.unshift(current);
    current = current.parent
      ? ROUTE_METADATA.find((entry) => entry.pattern === current?.parent)
      : undefined;
  }

  const crumbs: BreadcrumbItem[] = trail.map((entry, index) => {
    const isLast = index === trail.length - 1;
    const isDynamic = entry.pattern.includes("[");
    return {
      label: entry.label,
      href: !isLast && !isDynamic ? entry.pattern : undefined,
    };
  });

  // Append human-readable status filter label on filtered collection routes.
  if (
    statusParam &&
    STATUS_FILTER_LABELS[statusParam] &&
    (matched.pattern === "/requests" || matched.pattern === "/review")
  ) {
    const last = crumbs[crumbs.length - 1];
    if (last) {
      last.href = matched.pattern;
    }
    crumbs.push({ label: STATUS_FILTER_LABELS[statusParam] });
  }

  return crumbs;
}

/**
 * Extracts an authorized count from the shared `DashboardSummary` cache.
 * Returns `undefined` when loading or unavailable so the UI never flashes `0`.
 */
export function getNavItemCount(
  countKey: NavCountKey | undefined,
  summary: DashboardSummary | undefined
): number | undefined {
  if (!countKey || !summary) return undefined;

  if (summary.role === "Creator") {
    switch (countKey) {
      case "creatorTotal":
        return summary.total;
      case "creatorDraft":
        return summary.byStatus.Draft;
      case "creatorSubmitted":
        return summary.byStatus.Submitted;
      default:
        return undefined;
    }
  }

  switch (countKey) {
    case "reviewerPending":
      return summary.pendingReview;
    case "reviewerApproved":
      return summary.byStatus.Approved;
    case "reviewerRejected":
      return summary.byStatus.Rejected;
    default:
      return undefined;
  }
}

/**
 * Returns the primary request detail path appropriate for the user's role.
 */
export function getRequestDetailHref(role: UserRole, requestId: string): string {
  const encoded = encodeURIComponent(requestId);
  return role === USER_ROLES.REVIEWER
    ? `/review/${encoded}`
    : `/requests/${encoded}`;
}
