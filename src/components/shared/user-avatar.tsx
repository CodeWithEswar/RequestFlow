"use client";

import Image from "next/image";
import {
  getAvatarGradientStyle,
  getInitials,
  isAllowedAvatarUrl,
} from "@/lib/avatar";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_MAP = {
  xs: { px: 18, cls: "size-[18px] text-[9px]" },
  sm: { px: 20, cls: "size-5 text-[10px]" },
  md: { px: 24, cls: "size-6 text-[10px]" },
  lg: { px: 32, cls: "size-8 text-xs" },
  xl: { px: 80, cls: "size-16 text-xl sm:size-20 sm:text-2xl" },
} as const;

export function UserAvatar({
  name,
  avatarUrl,
  size = "sm",
  className,
}: UserAvatarProps) {
  const safeUrl = isAllowedAvatarUrl(avatarUrl) ? avatarUrl : null;
  const spec = SIZE_MAP[size];

  if (safeUrl) {
    return (
      <Image
        src={safeUrl}
        alt=""
        width={spec.px}
        height={spec.px}
        className={cn(
          spec.cls,
          "shrink-0 rounded-full border bg-muted object-cover",
          className
        )}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={getAvatarGradientStyle(name)}
      className={cn(
        spec.cls,
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold leading-none tracking-tight text-white ring-1 ring-inset ring-white/20 [text-shadow:0_1px_1px_rgba(0,0,0,0.35)]",
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}
