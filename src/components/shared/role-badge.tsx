import { AppIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { USER_ROLES, type UserRole } from "@/constants/roles";

interface RoleBadgeProps {
  role: UserRole;
}

export function RoleBadge({ role }: RoleBadgeProps) {
  const isReviewer = role === USER_ROLES.REVIEWER;

  return (
    <Badge
      variant={isReviewer ? "default" : "secondary"}
      className="gap-1.5 px-2.5 py-1 text-xs font-medium"
    >
      <AppIcon
        name={isReviewer ? "reviewer" : "creator"}
        size={14}
        strokeWidth={1.75}
      />
      {role}
    </Badge>
  );
}
