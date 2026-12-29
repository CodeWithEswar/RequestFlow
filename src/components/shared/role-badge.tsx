import { HugeiconsIcon } from "@hugeicons/react";
import { File01Icon, UserCheck01Icon } from "@hugeicons/core-free-icons";
import { Badge } from "@/components/ui/badge";
import { USER_ROLES, type UserRole } from "@/constants/roles";

interface RoleBadgeProps {
  role: UserRole;
}

export function RoleBadge({ role }: RoleBadgeProps) {
  const isReviewer = role === USER_ROLES.REVIEWER;
  const Icon = isReviewer ? UserCheck01Icon : File01Icon;

  return (
    <Badge
      variant={isReviewer ? "default" : "secondary"}
      className="gap-1.5 px-2.5 py-1 text-xs font-medium"
    >
      <HugeiconsIcon icon={Icon} size={13} aria-hidden="true" />
      {role}
    </Badge>
  );
}
