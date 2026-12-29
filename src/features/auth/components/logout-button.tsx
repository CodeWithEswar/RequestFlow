"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Logout01Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { useAuthTabSync, useLogout } from "@/features/auth/hooks/use-auth";

export function LogoutButton() {
  useAuthTabSync();
  const logout = useLogout();

  return (
    <Button
      type="button"
      variant="outline"
      className="min-h-11 gap-2 sm:min-h-9"
      disabled={logout.isPending}
      aria-busy={logout.isPending}
      onClick={() => logout.mutate()}
    >
      <HugeiconsIcon icon={Logout01Icon} size={16} aria-hidden="true" />
      {logout.isPending ? "Signing out..." : "Sign out"}
    </Button>
  );
}
