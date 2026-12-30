# RequestFlow Authentication Architecture

## Overview

RequestFlow uses a **hybrid authentication architecture** with two mutually exclusive, server-controlled modes:

1. **`AUTH_MODE=supabase`** — Real user authentication via **Supabase Auth + Google OAuth (PKCE)**.
2. **`AUTH_MODE=demo`** — Isolated local evaluation mode using seeded demo accounts (`Demo Creator`, `Demo Reviewer`) and opaque server-side sessions in a separate SQLite database (`prisma/requestflow-demo.db`).

In **both** modes, **Prisma + SQLite** remains the authoritative store for application users, roles, requests, and workflow events.

## Unified Authentication Boundary

All server code resolves the active user through `src/server/auth/current-user.ts`:

- `getCurrentUser(): Promise<AuthenticatedUser | null>`
- `requireUser(): Promise<AuthenticatedUser>` (throws `401 UNAUTHORIZED`)
- `signOutCurrentUser(): Promise<void>`

Sanitized contract (`src/server/auth/auth.types.ts`):

```ts
type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  role: "Creator" | "Reviewer";
  authSource: "supabase" | "demo";
};
```

No Supabase access tokens, refresh tokens, or raw session objects are ever exposed to client components.

## Next.js 16 SSR & Proxy Session Management

- **Browser client** (`src/lib/supabase/client.ts`): Module-scoped singleton `createBrowserClient` using only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (fallback: `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
- **Server client** (`src/lib/supabase/server.ts`): Request-scoped `createSupabaseServerClient()` backed by `await cookies()` from `next/headers`.
- **Proxy** (`src/proxy.ts`, Next.js 16 replacement for `middleware.ts`):
  - In `supabase` mode: calls `updateSupabaseSession()` (`supabase.auth.getClaims()`) to refresh SSR session cookies and redirect unauthenticated `/dashboard` visits to `/login`.
  - In `demo` mode: never initializes Supabase; redirects `/dashboard` without `rf_demo_session` cookie to `/login` as a fast hint.
  - Static assets and `/api/health` are excluded from the matcher.
- **Cache Components (`cacheComponents: true`)**: Every Server Component reading `cookies()` sits behind a `<Suspense>` boundary, and both `(protected)/layout.tsx` and `(protected)/dashboard/page.tsx` independently call `getCurrentUser()`.

## Prisma Identity Synchronization (`src/server/auth/identity-sync.service.ts`)

When `GET /auth/callback` verifies a Google identity via `exchangeCodeForSession` + `getUser`:

1. Looks up `User` by external `authUserId` (never by email alone).
2. If found (and `authSource === "supabase"`): updates safe presentation fields (`name`, sanitized `https:` `avatarUrl`, non-conflicting `email`), preserving local `id` and authoritative `role`.
3. If not found: rejects email collisions with `409 CONFLICT` (never auto-links existing local or demo accounts), otherwise creates a new `User` with `role: Creator` and `authSource: supabase`.
4. Handles concurrent first-time callbacks hitting `P2002` cleanly by re-reading by `authUserId`.
5. Never trusts role claims from Google metadata or editable Supabase `user_metadata`.

## Server-Controlled Role Provisioning

- New Google users receive **`Creator`** by default.
- **`Reviewer`** access is assigned exclusively via the local administrative CLI (`scripts/assign-role.ts`):

```bash
npm run auth:assign-role -- --email user@example.com --role Reviewer
# or
npm run auth:assign-role -- --auth-user-id <supabase-user-id> --role Reviewer
```

The CLI refuses to modify non-Supabase (`demo`) users, and no public API endpoint accepts role changes.

## Authentication API Inventory

| Endpoint | Method | Purpose | Cache Policy |
| --- | --- | --- | --- |
| `/auth/callback` | `GET` | Supabase PKCE OAuth callback & identity sync | Redirect |
| `/api/auth/me` | `GET` | Returns sanitized `AuthenticatedUser` or `401` | `no-store, private` |
| `/api/auth/logout` | `POST` | Origin-validated sign-out (Supabase `scope: "local"` or demo session delete) | `no-store, private` |
| `/api/auth/demo` | `POST` | Origin-validated local demo sign-in (`{ account: "creator" \| "reviewer" }`) | `no-store, private` |

`GET /api/auth/logout` returns `405 Method Not Allowed`.

### Logout Scope

- **Demo mode:** Deletes the server-side `DemoSession` row and clears `rf_demo_session`, immediately invalidating that session.
- **Supabase mode:** Calls `supabase.auth.signOut({ scope: "local" })`, clearing the current session cookies. Note that already-issued JWT access tokens remain valid until their configured short expiry.

## Protected & Public Routes

- **Public:** `/login`, `/auth/callback`, `/auth-error`, `/api/health`, `/playground` (dev only — `404` in production).
- **Root (`/`):** Server-side redirect to `/dashboard` if authenticated, otherwise `/login`.
- **Protected:** `/dashboard` (guarded by `proxy.ts`, `(protected)/layout.tsx`, and revalidated inside `(protected)/dashboard/page.tsx`).

## Client Integration (`src/features/auth/hooks/use-auth.ts`)

Uses TanStack Query with `AUTH_QUERY_KEY = ["auth", "current-user"]`, `retry: false` on auth mutations, `queryClient.clear()` on logout/account switch, and cross-tab synchronization via `BroadcastChannel` + `storage` events.

## Role-Based Access Control

Authorization (role permissions, Creator ownership, Reviewer visibility, and server guards) is documented in [docs/authorization.md](authorization.md). Both Supabase and local demo sessions use the exact same authorization policies.

## Dual Workspace Revision (Phase 05-R1)

RequestFlow supports concurrent, request-scoped **Cloud Workspace** (`/login/cloud`, Supabase PostgreSQL via `getCloudPrisma()`) and **Local Workspace** (`/login/local`, SQLite via `getLocalPrisma()`) selection at `/workspace`. See [docs/workspaces.md](workspaces.md).
