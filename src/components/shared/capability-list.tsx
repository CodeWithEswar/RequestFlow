import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import {
  PERMISSION_DISPLAY,
  PERMISSIONS,
  type Permission,
} from "@/constants/permissions";
import type { UserRole } from "@/constants/roles";
import { getRolePermissions } from "@/lib/permissions";

interface CapabilityListProps {
  role: UserRole;
  exclude?: readonly Permission[];
}

export function CapabilityList({
  role,
  exclude = [PERMISSIONS.DASHBOARD_VIEW],
}: CapabilityListProps) {
  const permissions = getRolePermissions(role).filter(
    (permission) => !exclude.includes(permission)
  );

  return (
    <ul
      aria-label={`${role} capabilities`}
      className="grid gap-3 sm:grid-cols-2"
    >
      {permissions.map((permission) => {
        const display = PERMISSION_DISPLAY[permission];
        return (
          <li
            key={permission}
            className="flex min-w-0 items-start gap-3 rounded-xl border bg-background p-4"
          >
            <HugeiconsIcon
              icon={CheckmarkCircle02Icon}
              size={18}
              className="mt-0.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-medium">{display.title}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {display.description}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
