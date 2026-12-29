import {
  ALL_PERMISSIONS,
  ROLE_PERMISSIONS,
  type Permission,
} from "@/constants/permissions";
import type { UserRole } from "@/constants/roles";

const KNOWN_PERMISSION_SET = new Set<string>(ALL_PERMISSIONS);

function isKnownRole(role: unknown): role is UserRole {
  return (
    typeof role === "string" &&
    Object.prototype.hasOwnProperty.call(ROLE_PERMISSIONS, role)
  );
}

function isKnownPermission(permission: unknown): permission is Permission {
  return typeof permission === "string" && KNOWN_PERMISSION_SET.has(permission);
}

/**
 * Pure role-to-permission lookup. Returns an empty array for unknown roles
 * (deny by default).
 */
export function getRolePermissions(role: unknown): readonly Permission[] {
  if (!isKnownRole(role)) {
    return [];
  }
  return ROLE_PERMISSIONS[role];
}

export function hasPermission(role: unknown, permission: unknown): boolean {
  if (!isKnownRole(role) || !isKnownPermission(permission)) {
    return false;
  }
  const rolePermissions: readonly Permission[] = ROLE_PERMISSIONS[role];
  return rolePermissions.includes(permission);
}

export function hasAllPermissions(
  role: unknown,
  permissions: readonly Permission[]
): boolean {
  if (!isKnownRole(role)) {
    return false;
  }
  return permissions.every((permission) => hasPermission(role, permission));
}

export function hasAnyPermission(
  role: unknown,
  permissions: readonly Permission[]
): boolean {
  if (!isKnownRole(role)) {
    return false;
  }
  return permissions.some((permission) => hasPermission(role, permission));
}
