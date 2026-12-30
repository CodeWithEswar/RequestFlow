# RequestFlow UI/UX Audit (Phase 12)

## Audit Findings & Resolutions

| Severity | Finding | Resolution |
| --- | --- | --- |
| Visual inconsistency | `WorkflowStepper` used hardcoded `border-emerald-600 bg-emerald-600 text-white` (only non-semantic color class remaining across `src/`) | Replaced with `--status-approved` / `--status-approved-bg` semantic CSS tokens for Light & Dark theme parity |
| Usability / Feedback | `ThemeSwitcher` dropdown did not indicate the currently selected theme | Added hydration-safe `Tick02Icon` indicator inside `<DropdownMenuGroup>` with `DropdownMenuLabel` |
| Brand consistency | `/auth-error` lacked `BrandLockup` header, custom illustration, and workspace fallback link | Added `BrandLockup` header, `connection-error.svg` illustration, and `/workspace` recovery link |
| Visual consistency | `/activity` event rows lacked custom lifecycle `<AppIcon>` containers present in `RecentActivity` and `WorkflowTimeline` | Added matching `32×32` `<AppIcon>` status containers and wrapped route in `<Suspense>` |
| Functional UX | `/settings` only offered Theme selection without surfacing existing persisted layout preferences | Added `PreferencesPanel` wired to existing `useSidebar()` (Expanded/Collapsed) and `useRequestsViewMode()` (Table/Grid for Creators); zero unimplemented toggles |
| Command Search | Reviewers had no quick action to jump directly to Decision History | Added `View decision history` quick action (`/review/history`) to `navigation.config.ts` |
| Mobile responsiveness *(fixed Phase 10/11)* | Wide desktop `<table>` allowed horizontal wheel scroll on narrow `390px` viewports | Desktop semantic table (`hidden md:block`) paired with mobile stacked rows (`md:hidden`) and `overflow-x-clip` shell boundary; verified pinned `<h1>` at `x=64` |

## Remaining Dev-Only Notes
- Next.js 16 `next dev` renders a floating `N` badge in the bottom-left corner that overlaps the `ProfileMenu` avatar circle in development mode only (absent in production builds).
- `next build` logs `HANGING_PROMISE_REJECTION` static-probe notices for dynamic `cookies()` API routes (all run strictly as `ƒ Dynamic` at runtime).
- Live Google OAuth UI verification awaits Google Cloud OAuth credentials ([supabase-setup.md](supabase-setup.md)).
