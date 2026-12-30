# RequestFlow Application Shell

## Overview

Phase 08 introduces the authenticated SaaS application shell for RequestFlow. It wraps all protected workspace routes under `src/app/(protected)/layout.tsx` while keeping public routes (`/workspace`, `/login`, `/login/cloud`, `/login/local`, `/auth-error`) and the development-only `/playground` outside the shell.

## Architecture & Layout Dimensions

Centralized in `src/config/design.config.ts` and `src/components/shell/`:

| Surface | Specification |
| --- | --- |
| Desktop sidebar (expanded) | `256px` full-height column (`hidden lg:flex`) |
| Desktop sidebar (collapsed) | `72px` with right-side tooltips |
| Top header | `64px` sticky (`shrink-0 h-16`) |
| Main content scroller | Independent vertical scrolling (`flex-1 min-h-0 overflow-y-auto [scrollbar-gutter:stable]`) |
| Mobile navigation | Accessible left-side `Sheet` drawer (`< lg`), never inherits desktop collapsed state |
| Search shortcut | `Ctrl/Cmd + K` global command search dialog |
| Themes | Light, Dark, and System via `next-themes` (`--sidebar*` Zinc monochrome tokens) |

## Component Inventory (`src/components/shell/`)

- `app-shell.tsx` — Root viewport layout (`h-dvh overflow-hidden flex`), mounts `useAuthTabSync()`, `useSidebar()`, `useNavigation()`, `useDashboardSummary()`, `MobileNavigation`, and a single `CommandSearch` instance.
- `app-sidebar.tsx` — Collapsible desktop sidebar transitioning width smoothly (`200ms`, disabled under `prefers-reduced-motion`).
- `sidebar-header.tsx` — Original `<BrandMark />` (collapsed) and `<BrandLockup />` (expanded) linking to `/dashboard`.
- `sidebar-navigation.tsx` — Grouped role-aware navigation with custom domain `<AppIcon />` icons (Hugeicons for generic Settings), active indicator (`aria-current="page"`), tooltips when collapsed, and live authorized counts from `useDashboardSummary()` (omitted while loading to prevent flashing `0`).
- `sidebar-footer.tsx` — Integrates `WorkspaceSwitcher` and `ProfileMenu` across expanded, collapsed, and mobile layouts.
- `app-header.tsx` — Mobile menu trigger (`lg:hidden`), desktop sidebar toggle (`hidden lg:inline-flex`), dynamic `AppBreadcrumbs`, command search trigger (`Ctrl K`), and `ThemeSwitcher`.
- `app-breadcrumbs.tsx` — Semantic `<nav aria-label="Breadcrumb">` trail driven by centralized route metadata (`aria-current="page"` on final item, safe truncation, intermediate crumbs collapsed on narrow mobile screens).
- `mobile-navigation.tsx` — Accessible `Sheet` drawer closing automatically on navigation and Escape, restoring focus.
- `profile-menu.tsx` — Avatar (`lh3.googleusercontent.com` via `next/image` with initials fallback), role badge, workspace/demo badge, Settings link, Appearance submenu, Change workspace link, and Sign out (`useLogout()`).
- `command-search.tsx` — Accessible `Dialog` combobox with `ArrowUp`/`ArrowDown`/`Enter`/`Escape`, debounced (`250ms`) authorized `/api/requests` search with `AbortController` cancellation, role-aware destinations, quick actions, and theme/workspace preferences.
- `shell-skeleton.tsx` — Dimension-matched loading fallback for `ProtectedLayout`'s `<Suspense>` boundary.

## Workspace & Security Integration

- `ProtectedLayout` (`src/app/(protected)/layout.tsx`) resolves `resolveWorkspaceContext()` server-side inside `<Suspense fallback={<ShellSkeleton />}>`, redirecting unauthenticated visitors to `/workspace`.
- Only sanitized user fields (`id`, `name`, `email`, `avatarUrl`, `role`, `authSource`, `workspace`) are passed to the client shell.
- `WorkspaceSwitcher` reuses the existing Phase 05-R1 mutation flow (`useSwitchWorkspace()`) with `header`, `sidebar`, and `collapsed` variants so workspace switching is never duplicated.
- `src/hooks/use-sidebar.ts` persists desktop collapse preference safely in `localStorage` (`requestflow-sidebar-collapsed`) using `useSyncExternalStore` to guarantee zero hydration mismatch.
- `src/proxy.ts` protects `/dashboard`, `/requests`, `/review`, `/activity`, and `/settings`.

## Accessibility & Scroll Behavior

- Skip link (`#main-content`) targets the scrollable `<main>` landmark (`tabIndex={-1}`).
- Theme-consistent thin scrollbars in `src/app/globals.css`, plus `scrollbar-gutter: stable` on `<main>` to minimize horizontal layout shift when dialogs, sheets, or menus open.
- Motion and pulse animations respect `prefers-reduced-motion` (`motion-reduce:transition-none`, `motion-reduce:animate-none`).
- All Base UI triggers use the `render` prop, and all `DropdownMenuLabel` nodes are wrapped inside `<DropdownMenuGroup>`.

## Scope Note

Phase 08 delivers the application shell, navigation, command search, and protected route foundations. Full dashboard analytics, Creator request management UI, and Reviewer queue/decision UI are delivered in subsequent phases.
