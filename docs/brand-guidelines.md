# RequestFlow Brand Guidelines

## Logo Concept

The **RequestFlow** mark is a split-stroke R. A diagonal channel separates
the lower stroke from the curved upper stroke. The solid shapes keep the
letter readable at favicon size. Use the light mark on dark surfaces and
the zinc mark on light surfaces.

Tagline: **Create. Review. Resolve.**

## Asset Inventory (`public/assets/brand/` & icons)

| Asset | Purpose |
| --- | --- |
| `logo-mark.svg` | Primary monochrome Zinc badge mark (`#18181b` / `#fafafa`) |
| `logo-mark-light.svg` | Explicit light-surface mark |
| `logo-mark-dark.svg` | Explicit dark-surface mark (`#fafafa` / `#18181b`) |
| `logo-outline.svg` | Transparent outline mark inheriting `currentColor` |
| `wordmark-light.svg` | Standalone mark + wordmark for light surfaces |
| `wordmark-dark.svg` | Standalone mark + wordmark for dark surfaces |
| `public/favicon.svg` | Adaptive SVG favicon (`prefers-color-scheme`) |
| `src/app/icon.svg` | Next.js App Router SVG application icon |
| `src/app/favicon.ico` | Browser fallback at 16, 32, 48 and 64 pixels |
| `src/app/apple-icon.png` | 180-pixel home screen icon |

## Color Tokens

### Brand Palette (Monochrome Zinc)
- Zinc 950: `#09090b`
- Zinc 900: `#18181b`
- Zinc 500: `#71717a`
- Zinc 50: `#fafafa`

### Restrained Semantic Workflow Colors
- Submitted: `#3b82f6` (`--status-submitted` / `--status-submitted-bg`)
- Approved: `#16a34a` (`--status-approved` / `--status-approved-bg`)
- Rejected: `#dc2626` (`--status-rejected` / `--status-rejected-bg`)
- Neutral (Draft / Cancelled): `#71717a` (`--status-draft` / `--status-cancelled`)

## Typography

- Primary UI & wordmark: **Geist Sans** (`--font-geist-sans`)
- Identifiers & counts: **Geist Mono** (`--font-geist-mono`)

## Sizing & Minimum Clear Space

- Minimum favicon size: `16 × 16px`
- Collapsed sidebar mark: `30 × 30px`
- Header / lockup mark: `30–36px`
- Authentication / standalone hero mark: `40–48px`
- Keep generous outer padding and avoid gradients, drop-shadows, or busy backgrounds directly behind the mark.

## Reusable Components (`src/components/brand/`)

- `BrandMark` — Vector mark with `variant` (`default | light | dark | outline`), `size`, `decorative`, and `title`.
- `BrandWordmark` — Geist Sans `RequestFlow` title with optional `showTagline` or custom `subtitle`.
- `BrandLockup` — Horizontal `BrandMark` + `BrandWordmark` composition.
- `BrandLogo` — Ergonomic wrapper switching cleanly between mark-only and lockup.
- `BrandLoadingIndicator` — Reduced-motion-safe loading mark used in [PageLoading](../src/components/brand/page-loading.tsx).

## Illustrations & Background Patterns

Registered in [src/lib/assets.ts](../src/lib/assets.ts):
- **Illustrations (`public/assets/illustrations/`):** `authentication.svg`, `cloud-workspace.svg`, `local-workspace.svg`, `empty-requests.svg`, `empty-review.svg`, `empty-activity.svg`, `workflow-completed.svg`, `access-denied.svg`, `connection-error.svg`, `not-found.svg`.
- **Patterns (`public/assets/patterns/`):** `workflow-grid.svg`, `connection-pattern.svg`.

All SVG assets are self-contained (valid `viewBox`, zero scripts, zero base64 rasters, zero external resource URLs), validated automatically by `tests/unit/brand/assets.test.ts`.
