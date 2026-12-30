# RequestFlow Security Notes

## Authentication & Identity Controls

- **Mutually exclusive server-controlled modes:** `AUTH_MODE` is strictly `"supabase"` or `"demo"` and cannot be overridden by query parameters, headers, or request bodies.
- **Verified server identity:** Supabase server checks call `getClaims()` in `src/proxy.ts` and `getUser()` in `src/server/auth/current-user.ts` — never `getSession()` alone.
- **No auto-linking by email:** Real Google OAuth identities link strictly via `authUserId`. Existing local or demo accounts sharing an email return `409 CONFLICT`.
- **No role escalation:** Google profile claims and editable Supabase `user_metadata` are never read for roles. New users receive `Creator`; `Reviewer` requires the server-side CLI (`npm run auth:assign-role`).
- **Sanitized profile fields:** Display names are trimmed/bounded (max 100 chars). Avatar URLs must use `https:`; `<Image>` renders only `lh3.googleusercontent.com` with an initials fallback otherwise.
- **No token leakage:** Neither Supabase access/refresh tokens nor raw demo session tokens are persisted in SQLite, logged, or returned in API JSON payloads.

## Cookies & CSRF Protection

- **Demo cookie (`rf_demo_session`):** `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` on HTTPS origins, 8-hour TTL, hashed with SHA-256 before database storage.
- **Supabase cookies:** Managed by `@supabase/ssr` with cookie refresh preserved in `src/proxy.ts` (note: `@supabase/ssr` browser/server cookies follow Supabase's supported format so the browser client can initiate PKCE OAuth flows; never duplicate tokens into custom storage).
- **Origin validation (`validateRequestOrigin`):** State-changing auth endpoints (`POST /api/auth/logout`, `POST /api/auth/demo`) validate `Origin` against the configured trusted `APP_ORIGIN` (never trusting arbitrary `X-Forwarded-Host`). When `Origin` is absent, only `Sec-Fetch-Site: same-origin` is accepted.
- **Logout method:** `POST` only (`GET /api/auth/logout` returns `405`).
- **Open redirect protection (`validateSafeRedirectPath`):** Callback and login `next` targets allow only single-slash relative paths starting with `/` (rejecting `https://...`, `//...`, `/\...`, and CR/LF).

## Caching & Privacy

- All auth API responses set `Cache-Control: no-store, private`.
- Protected pages revalidate `getCurrentUser()` inside both `(protected)/layout.tsx` and the page component itself.
- Client logout and account switching call `queryClient.clear()` and broadcast cross-tab sync events to prevent cached data leakage across accounts.

## Authorization & IDOR Protection (Phase 05)

- **Centralized RBAC (`src/constants/permissions.ts`, `src/lib/permissions.ts`):** Deny-by-default permission checks for `Creator` and `Reviewer`; unknown roles/permissions return `false`.
- **Ownership & visibility at the DB layer:** Creator queries filter strictly by local Prisma `user.id`. Reviewer queries hide `Draft`, `Cancelled`-from-`Draft`, and ambiguous `Cancelled` requests lacking `WorkflowEvent` proof of submission.
- **Resource enumeration defense:** Inaccessible individual requests return `404 NOT_FOUND` (indistinguishable from nonexistent IDs). Operation-level role denials return `403 FORBIDDEN`; unauthenticated requests return `401 UNAUTHORIZED`.
- **Presentation vs. enforcement:** Client hooks (`usePermissions`, `useCan`, `PermissionGate`) never act as security boundaries. Every server guard re-validates against the database.

## Dual Workspace Isolation (Phase 05-R1)

- **Session-to-workspace binding:** `rf_workspace` is an untrusted preference cookie. A Cloud Supabase session only satisfies `"cloud"` (`cloudPrisma`), and a Local `rf_demo_session` only satisfies `"local"` (`localPrisma`).
- **Safe workspace switching:** `POST /api/workspace/switch` validates origin and target availability, signs out the current session, clears cookies, and updates `rf_workspace`; the client cancels in-flight queries and clears the TanStack Query cache.
- **No public Local impersonation:** Local Workspace automatically disables itself on hosted deployments or non-loopback `APP_ORIGIN`. See [docs/workspaces.md](workspaces.md).

## REST API Security Controls (Phase 07)

- **Body & media-type enforcement:** JSON mutation routes require `Content-Type: application/json`, enforce a `64 KB` body size limit, reject malformed JSON, and use `.strict()` Zod schemas (`parseEmptyMutationBody` rejects unexpected properties on workflow transitions).
- **CSRF defense:** All state-changing `/api/requests/*`, `/api/workspace*`, and `/api/auth/*` endpoints validate `Origin` against trusted `APP_ORIGIN` (allowing loopback equivalents only in non-hosted local mode).
- **Safe route IDs:** `[id]` params are validated against `/^[A-Za-z0-9_-]{1,128}$/` before reaching Prisma.
- **No-store responses:** All authenticated API endpoints set `Cache-Control: no-store, private`.
- **Rate limiting note:** No distributed rate limiter (Redis) is used in this single-node assessment architecture; hosted deployments should add edge/platform rate limiting.

## SQLite & Deployment Limitations

- SQLite uses a local file database and single-writer locking; it requires persistent disk storage and is **not** suitable for ephemeral serverless deployments (e.g., standard Vercel serverless functions).
- Local demo mode is strictly forbidden in hosted production deployments and binds to loopback `127.0.0.1` only.
- Google OAuth requires external Supabase & Google Cloud configuration (see [supabase-setup.md](supabase-setup.md)).
- Full RBAC permission matrices, ownership policies, and the centralized workflow transition engine are scheduled for Phases 05 and 06.
