"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  ComputerIcon,
  Logout01Icon,
  Moon02Icon,
  Settings01Icon,
  Sun03Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { AppIcon } from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { RoleBadge } from "@/components/shared/role-badge";
import { useLogout } from "@/features/auth/hooks/use-auth";
import { getInitials, isAllowedAvatarUrl } from "@/lib/avatar";
import { cn } from "@/lib/utils";
import type { AuthenticatedUser } from "@/server/auth/auth.types";
import type { WorkspaceType } from "@/types/workspace";

interface ProfileMenuProps {
  user: AuthenticatedUser;
  workspace: WorkspaceType;
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function ProfileMenu({
  user,
  workspace,
  collapsed = false,
  onNavigate,
}: ProfileMenuProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const logout = useLogout();

  const isCloud = workspace === "cloud";
  const customWorkspaceIcon = isCloud ? "cloudWorkspace" : "localWorkspace";
  const avatarUrl = isAllowedAvatarUrl(user.avatarUrl) ? user.avatarUrl : null;

  const avatar = avatarUrl ? (
    <Image
      src={avatarUrl}
      alt={`${user.name} avatar`}
      width={32}
      height={32}
      className="size-8 shrink-0 rounded-full border object-cover"
    />
  ) : (
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-full border bg-muted text-xs font-semibold text-foreground"
    >
      {getInitials(user.name)}
    </span>
  );

  const triggerButton = (
    <DropdownMenuTrigger
      className={cn(
        "flex w-full items-center rounded-xl transition-colors duration-150 outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring motion-reduce:transition-none",
        collapsed
          ? "justify-center p-1.5"
          : "justify-between gap-2.5 px-2 py-2 text-left"
      )}
      aria-label={`Account menu for ${user.name}`}
    >
      <span className="flex min-w-0 items-center gap-2.5">
        {avatar}
        {!collapsed && (
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-sidebar-foreground">
              {user.name}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {user.role}
              {!isCloud ? " · Demo" : ""}
            </span>
          </span>
        )}
      </span>
      {!collapsed && (
        <HugeiconsIcon
          icon={ArrowDown01Icon}
          size={14}
          className="shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      )}
    </DropdownMenuTrigger>
  );

  return (
    <DropdownMenu>
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger render={triggerButton} />
          <TooltipContent side="right" sideOffset={8}>
            {user.name} ({user.role})
          </TooltipContent>
        </Tooltip>
      ) : (
        triggerButton
      )}

      <DropdownMenuContent
        side={collapsed ? "right" : "top"}
        align={collapsed ? "end" : "start"}
        sideOffset={8}
        className="w-64"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="space-y-2 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {user.name}
              </p>
              <p className="truncate text-xs font-normal text-muted-foreground">
                {user.email}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <RoleBadge role={user.role} />
              <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                <AppIcon
                  name={customWorkspaceIcon}
                  size={12}
                />
                {isCloud ? "Cloud" : "Local demo"}
              </span>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem
            onClick={() => {
              onNavigate?.();
              router.push("/settings");
            }}
          >
            <HugeiconsIcon icon={Settings01Icon} size={16} aria-hidden="true" />
            <span>Settings</span>
          </DropdownMenuItem>

          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <HugeiconsIcon
                icon={Sun03Icon}
                size={16}
                className="dark:hidden"
                aria-hidden="true"
              />
              <HugeiconsIcon
                icon={Moon02Icon}
                size={16}
                className="hidden dark:block"
                aria-hidden="true"
              />
              <span>Appearance</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem onClick={() => setTheme("light")}>
                <HugeiconsIcon icon={Sun03Icon} size={15} aria-hidden="true" />
                <span>Light</span>
                {theme === "light" && (
                  <HugeiconsIcon
                    icon={Tick02Icon}
                    size={14}
                    className="ml-auto"
                    aria-hidden="true"
                  />
                )}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("dark")}>
                <HugeiconsIcon icon={Moon02Icon} size={15} aria-hidden="true" />
                <span>Dark</span>
                {theme === "dark" && (
                  <HugeiconsIcon
                    icon={Tick02Icon}
                    size={14}
                    className="ml-auto"
                    aria-hidden="true"
                  />
                )}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("system")}>
                <HugeiconsIcon
                  icon={ComputerIcon}
                  size={15}
                  aria-hidden="true"
                />
                <span>System</span>
                {theme === "system" && (
                  <HugeiconsIcon
                    icon={Tick02Icon}
                    size={14}
                    className="ml-auto"
                    aria-hidden="true"
                  />
                )}
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>

          <DropdownMenuItem
            onClick={() => {
              onNavigate?.();
              router.push("/workspace");
            }}
          >
            <AppIcon name="workspaceSwitch" size={16} />
            <span>Change workspace</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem
            variant="destructive"
            disabled={logout.isPending}
            onClick={() => {
              onNavigate?.();
              logout.mutate();
            }}
          >
            <HugeiconsIcon icon={Logout01Icon} size={16} aria-hidden="true" />
            <span>{logout.isPending ? "Signing out..." : "Sign out"}</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
