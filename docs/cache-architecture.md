# RequestFlow Cache & Instant Navigation Architecture (Phase 15-R4)

## Root Causes Identified

1. **Duplicate server auth/DB lookups per navigation:** Both `ProtectedLayout` (`ShellGate`) and each nested page Server Component called `resolveWorkspaceContext()` independently — triggering `supabase.auth.getUser()` + `user.findUnique()` **twice** on every navigation.
2. **Flat global cache duration & missing `gcTime` tuning:** `AppProvider` used a single `30s` `staleTime` with default `5m` `gcTime`, no `refetchOnReconnect`, and no per-resource freshness policies.
3. **Cold `/api/auth/me` waterfall:** Protected client hooks waited for `useCurrentUser()` to resolve before firing domain queries, even though `ProtectedLayout` had already verified the user on the server.
4. **No data prefetching on navigation intent:** Hovering or focusing sidebar links did not warm TanStack Query caches.
5. **Missing scoped `placeholderData` on paginated lists/queues:** Filter/page changes cleared rows instead of keeping previous results visible during background fetches.

## 5-Layer Architecture

| Layer | Implementation |
| --- | --- |
| **L1 — Navigation cache** | Next.js `Link prefetch={true}` + persistent `ProtectedLayout` / `AppShell` |
| **L2 — Client memory cache** | Stable browser singleton `getQueryClient()` (`src/lib/query/query-client.ts`), scoped `AUTH_QUERY_KEY` seeded from server-verified `AppShell` |
| **L3 — Revalidation engine** | Resource-specific `CACHE_POLICIES` (`src/config/cache.config.ts`), hover/focus `prefetchNavTargetData()` (`src/lib/query/query-prefetch.ts`), scoped `placeholderData`, targeted invalidation |
| **L4 — Server request optimization** | Per-request React `cache()` memoization inside `resolveWorkspaceContext()` (`src/server/workspace/workspace-context.ts`) — zero cross-user caching |
| **L5 — Database optimization** | Composite SQLite & PostgreSQL indexes, minimal `select` projections (including `avatarUrl`), `Cache-Control: no-store, private` on all personalized APIs |

## Cache Freshness Policies (`src/config/cache.config.ts`)

| Resource | `staleTime` | `gcTime` |
| --- | --- | --- |
| Dashboard summary / analytics / activity | `30s` | `15m` |
| Request listings | `60s` | `20m` |
| Request details | `30s` | `20m` |
| Review queue | `15s` | `15m` |
| Workflow history | `60s` | `30m` |
| Decision history | `60s` | `30m` |
| Search results | `30s` | `5m` |
| User profile (`AUTH_QUERY_KEY`) | `5m` | `30m` |
| Creator profile dialog | `60s` | `15m` |
| Static configuration | `30m` | `60m` |
| Action eligibility | `0s` | `5m` |

> **Security invariant:** Client caching improves UX only. Authentication, workspace isolation, RBAC, ownership, and workflow transitions are **always** validated by the backend. Switching identity or workspace immediately cancels in-flight queries and clears previous cached data (`AppShell` + `useLogout` + `useAuthTabSync`).

## Prefetching & Data-Saver Safety

- `SidebarNavigation` triggers `prefetchNavTargetData()` on `onMouseEnter` and `onFocus` using the **exact same query keys and `staleTime`** as destination pages.
- `shouldAllowPrefetch()` skips speculative prefetches when `navigator.connection.saveData` is enabled or `effectiveType` is `2g`/`slow-2g`.
- Personalized API responses continue returning `Cache-Control: no-store, private` (no shared HTTP caches).

## Retry & Mutation Strategy

- `shouldRetryQuery`: Never retries `4xx` errors (`400`, `401`, `403`, `404`, `409`); retries transient `5xx`/network read errors at most once.
- Workflow mutations: `retry: false`, zero optimistic approval/rejection, targeted prefix invalidation (`detail`, `lists`, `dashboard.scope`, `review.scope`), and `409` conflict auto-refresh.
