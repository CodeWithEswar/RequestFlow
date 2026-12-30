# RequestFlow Navigation & Route Map

## Centralized Navigation Registry

Defined in `src/config/navigation.config.ts` and shared by the desktop sidebar, mobile drawer, breadcrumbs, and command search.

Every navigation item and quick action references existing `PERMISSIONS` (`src/constants/permissions.ts`) and `USER_ROLES` (`src/constants/roles.ts`). Missing or unknown roles return an empty list (deny-by-default).

### Creator Navigation

| Item | Route | Permission | Count Source (`useDashboardSummary`) |
| --- | --- | --- | --- |
| Overview | `/dashboard` | `dashboard:view` | — |
| My requests | `/requests` | `request:read:own` | `total` |
| Drafts | `/requests?status=Draft` | `request:read:own` | `byStatus.Draft` |
| Submitted | `/requests?status=Submitted` | `request:read:own` | `byStatus.Submitted` |
| Activity | `/activity` | `workflow:history:read` | — |
| Settings | `/settings` | — | — |

### Reviewer Navigation

| Item | Route | Permission | Count Source (`useDashboardSummary`) |
| --- | --- | --- | --- |
| Overview | `/dashboard` | `dashboard:view` | — |
| Review queue | `/review` | `request:read:reviewable` | `pendingReview` |
| Approved | `/review?status=Approved` | `request:read:reviewable` | `byStatus.Approved` |
| Rejected | `/review?status=Rejected` | `request:read:reviewable` | `byStatus.Rejected` |
| Activity | `/activity` | `workflow:history:read` | — |
| Settings | `/settings` | — | — |

> **Security invariant:** Hidden navigation links are presentation-only UX. Every protected route and API independently enforces server-side authentication, workspace isolation, RBAC permissions, and resource ownership.

## Protected Route Map (`src/app/(protected)/`)

| Route | Allowed Roles | Unauthorized Behavior | Notes |
| --- | --- | --- | --- |
| `/dashboard` | Creator, Reviewer | Redirect to `/workspace` | Workspace overview & quick navigation |
| `/requests` | Creator | `<AccessDenied />` | Status tabs + authorized counts foundation |
| `/requests/new` | Creator | `<AccessDenied />` | Creation route foundation |
| `/requests/[id]` | Authorized viewer | `notFound()` (hides existence) | Verified via `requireRequestAccess()` |
| `/review` | Reviewer | `<AccessDenied />` | Status tabs + authorized counts foundation |
| `/review/[id]` | Reviewer (visible only) | `<AccessDenied />` / `notFound()` | Verified via `requireRequestAccess()` |
| `/activity` | Creator, Reviewer | Redirect to `/workspace` | Up to 20 latest authorized workflow events |
| `/settings` | Creator, Reviewer | Redirect to `/workspace` | Appearance selector & workspace/account info |

## Public & Auth Routes (Outside Shell)

| Route | Purpose |
| --- | --- |
| `/` | Redirects to `/dashboard` (authenticated) or `/workspace` |
| `/workspace` | Cloud vs. Local workspace selector |
| `/login` | Compatibility redirect to active login route |
| `/login/cloud` | Supabase Google OAuth sign-in |
| `/login/local` | Local demonstration account sign-in |
| `/auth/callback` | PKCE OAuth callback bound to Cloud Workspace |
| `/auth-error` | Authentication error guidance |
| `/playground` | Development-only design system preview (`404` in production) |

## Active Route & Breadcrumb Resolution

- `isNavItemActive()` accurately distinguishes `/requests` from `/requests?status=Draft` and keeps parent collections highlighted on `/requests/[id]` and `/review/[id]`.
- `resolveBreadcrumbs()` builds trails strictly from `ROUTE_METADATA` so raw dynamic database IDs never appear in breadcrumbs.
- Filtered collection routes append human-readable status labels (e.g. `Overview / My requests / Drafts`).
