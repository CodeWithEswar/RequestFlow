/**
 * Centralized static SVG asset registry under `public/assets/`.
 * Use inline `<BrandMark />` and `<AppIcon />` when theme-aware `currentColor`
 * styling is required; use these paths for illustrations, patterns, and
 * standalone brand downloads.
 */
export const BRAND_ASSETS = {
  logoMark: "/assets/brand/logo-mark.svg",
  logoMarkLight: "/assets/brand/logo-mark-light.svg",
  logoMarkDark: "/assets/brand/logo-mark-dark.svg",
  logoOutline: "/assets/brand/logo-outline.svg",
  wordmarkLight: "/assets/brand/wordmark-light.svg",
  wordmarkDark: "/assets/brand/wordmark-dark.svg",
  favicon: "/favicon.svg",
} as const;

export const ILLUSTRATION_ASSETS = {
  authentication: "/assets/illustrations/authentication.svg",
  cloudWorkspace: "/assets/illustrations/cloud-workspace.svg",
  localWorkspace: "/assets/illustrations/local-workspace.svg",
  emptyRequests: "/assets/illustrations/empty-requests.svg",
  emptyReview: "/assets/illustrations/empty-review.svg",
  emptyActivity: "/assets/illustrations/empty-activity.svg",
  workflowCompleted: "/assets/illustrations/workflow-completed.svg",
  accessDenied: "/assets/illustrations/access-denied.svg",
  connectionError: "/assets/illustrations/connection-error.svg",
  notFound: "/assets/illustrations/not-found.svg",
} as const;

export const PATTERN_ASSETS = {
  workflowGrid: "/assets/patterns/workflow-grid.svg",
  connectionPattern: "/assets/patterns/connection-pattern.svg",
} as const;

export type BrandAssetKey = keyof typeof BRAND_ASSETS;
export type IllustrationAssetKey = keyof typeof ILLUSTRATION_ASSETS;
export type PatternAssetKey = keyof typeof PATTERN_ASSETS;
