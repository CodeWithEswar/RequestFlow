import type { CSSProperties } from "react";

interface AvatarPalette {
  from: string;
  via: string;
  to: string;
  accent: string;
}

/**
 * Curated high-contrast multi-stop palettes for deterministic 3D-style
 * mixed-gradient fallback avatars. Every base gradient stays rich enough
 * for crisp white initials at 18px–80px sizes.
 */
const AVATAR_PALETTES: readonly AvatarPalette[] = [
  {
    from: "#4f46e5",
    via: "#7c3aed",
    to: "#0369a1",
    accent: "rgba(56, 189, 248, 0.72)",
  },
  {
    from: "#2563eb",
    via: "#4f46e5",
    to: "#a21caf",
    accent: "rgba(232, 121, 249, 0.65)",
  },
  {
    from: "#059669",
    via: "#0d9488",
    to: "#0e7490",
    accent: "rgba(52, 211, 153, 0.65)",
  },
  {
    from: "#be123c",
    via: "#ea580c",
    to: "#b45309",
    accent: "rgba(251, 191, 36, 0.62)",
  },
  {
    from: "#6d28d9",
    via: "#be185d",
    to: "#9f1239",
    accent: "rgba(244, 114, 182, 0.68)",
  },
  {
    from: "#0891b2",
    via: "#1d4ed8",
    to: "#5b21b6",
    accent: "rgba(103, 232, 249, 0.65)",
  },
  {
    from: "#b45309",
    via: "#be123c",
    to: "#6d28d9",
    accent: "rgba(251, 146, 60, 0.62)",
  },
  {
    from: "#334155",
    via: "#1d4ed8",
    to: "#0f766e",
    accent: "rgba(94, 234, 212, 0.58)",
  },
];

function hashName(name: string): number {
  const normalized = name.trim().toLowerCase() || "requestflow";
  let hash = 2166136261;
  for (let i = 0; i < normalized.length; i++) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Returns deterministic layered 3D sphere shading (specular highlight,
 * ambient rim shadow, mixed-hue bloom, and diagonal base gradient).
 */
export function getAvatarGradientStyle(name: string): CSSProperties {
  const hash = hashName(name);
  const palette = AVATAR_PALETTES[hash % AVATAR_PALETTES.length]!;
  const angle = 125 + (hash % 45);

  return {
    backgroundImage: [
      "radial-gradient(circle at 30% 22%, rgba(255, 255, 255, 0.58) 0%, rgba(255, 255, 255, 0.16) 24%, rgba(255, 255, 255, 0) 52%)",
      "radial-gradient(circle at 78% 82%, rgba(0, 0, 0, 0.28) 0%, rgba(0, 0, 0, 0) 56%)",
      `radial-gradient(circle at 82% 20%, ${palette.accent} 0%, transparent 56%)`,
      `linear-gradient(${angle}deg, ${palette.from} 0%, ${palette.via} 52%, ${palette.to} 100%)`,
    ].join(", "),
    boxShadow:
      "inset 0 1px 1.5px rgba(255, 255, 255, 0.45), inset 0 -2px 4px rgba(0, 0, 0, 0.28), 0 2px 5px -1px rgba(0, 0, 0, 0.25)",
  };
}

/**
 * Shared avatar display helpers for Google OAuth avatars and initials fallback.
 * Matches `images.remotePatterns` in `next.config.ts`.
 */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "RF";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function isAllowedAvatarUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "lh3.googleusercontent.com"
    );
  } catch {
    return false;
  }
}
