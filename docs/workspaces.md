# RequestFlow Dual Workspace Architecture

## Overview

RequestFlow supports two concurrent, strictly isolated workspaces powered by the **same shared application engine** (RBAC, repositories, mappers, validation, and design system):

| Feature | Cloud Workspace | Local Workspace |
| --- | --- | --- |
| Authentication | Supabase Google OAuth (PKCE) | Seeded local demo accounts |
| Database | `prisma/requestflow.db` (`cloudPrisma`) | `prisma/requestflow-demo.db` (`localPrisma`) |
| Role assignment | Default `Creator`, admin CLI for `Reviewer` | Fixed `Demo Creator` / `Demo Reviewer` |
| Data sharing | None | None |
| Public hosting | Supported | Disabled (fail-closed) |

> **Important distinction:** Supabase Auth handles identity verification only. Cloud Workspace data is stored on the application server's SQLite database (`requestflow.db`) — not automatically synced to Supabase PostgreSQL or browser offline storage.

## Request-Scoped Context (No Global Mutable State)

- Never mutates `process.env.DATABASE_URL` or stores an active workspace in a module global.
- Preference cookie `rf_workspace` (`"cloud" | "local"`, `HttpOnly`, `SameSite=Lax`) is treated strictly as an untrusted UI preference — it never grants authentication or permissions.
- `resolveWorkspaceContext()` (`src/server/workspace/workspace-context.ts`) binds each session strictly to its matching auth source and Prisma client:
  - `"cloud"` → verified Supabase session + `cloudPrisma`
  - `"local"` → verified `rf_demo_session` hash + `localPrisma`
- Different browser sessions can use Cloud and Local concurrently against separate SQLite databases.

## Routes

- `/workspace` — First-visit selection screen displaying Cloud and Local availability.
- `/login/cloud` — Google OAuth sign-in only (no demo controls).
- `/login/local` — Demo Creator & Reviewer sign-in only (no Google controls).
- `/login` — Compatibility redirect to `/dashboard` (if authenticated), preferred login page, or `/workspace`.
- `/auth/callback` — Always binds OAuth callback to Cloud Workspace (`cloudPrisma`).
- `/dashboard` — Workspace-aware protected dashboard inside the authenticated `AppShell`, with `WorkspaceSwitcher` integrated into the desktop sidebar (expanded and collapsed) and mobile drawer footer.
- `/requests`, `/requests/new`, `/requests/[id]` — Creator workspace route foundations protected by `src/proxy.ts`, `ProtectedLayout`, and server-side RBAC/ownership checks.
- `/review`, `/review/[id]` — Reviewer workspace route foundations protected by `src/proxy.ts`, `ProtectedLayout`, and server-side RBAC/visibility checks.
- `/activity`, `/settings` — Shared workspace views scoped strictly to the active workspace context.

## APIs

- `GET /api/workspace` — Server availability & current preference (`no-store, private`).
- `POST /api/workspace` — Origin-checked, availability-validated preference selection.
- `POST /api/workspace/switch` — Origin-checked session sign-out, preference update, and target login redirect (frontend cancels in-flight queries and clears TanStack Query cache).

## Environment Configuration

```env
ENABLE_CLOUD_WORKSPACE=true
ENABLE_LOCAL_WORKSPACE=true
CLOUD_DATABASE_URL="file:./requestflow.db"
LOCAL_DATABASE_URL="file:./requestflow-demo.db"
APP_ORIGIN=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

In hosted environments (`VERCEL`, `RAILWAY_ENVIRONMENT`, `RENDER`, `FLY_APP_NAME`, `NETLIFY`, `AWS_LAMBDA_FUNCTION_NAME`) or non-loopback `APP_ORIGIN`, Local Workspace automatically disables itself.

## Initializing Both Databases

```bash
# Cloud application DB (requestflow.db)
npm run db:setup

# Isolated Local demo DB (requestflow-demo.db)
npm run demo:setup
```

## Shared Workflow Engine (Phase 06)

Both workspaces execute the exact same state machine, RBAC policies, transactions, and history engine by passing a verified `WorkspaceContext` (`user`, `db`) into `src/server/services/request.service.ts`. See [docs/workflow-engine.md](workflow-engine.md).
