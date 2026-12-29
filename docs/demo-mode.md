# Local Demonstration Mode Guide

Local demonstration mode allows recruiters and reviewers to evaluate RequestFlow **without** a Supabase project, Google account, or internet connection after `npm install`.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Generate Prisma Client, apply migrations, and seed isolated demo DB
npm run demo:setup

# 3. Start local demo server (bound to 127.0.0.1:3000)
npm run demo:dev
```

To run a **production build** locally in demo mode:

```bash
npm run build
npm run demo:start
```

Open [http://localhost:3000](http://localhost:3000). You will be redirected to `/login` showing only the two seeded local demonstration accounts:

- **Creator** — `Demo Creator` (`creator@example.com`)
- **Reviewer** — `Demo Reviewer` (`reviewer@example.com`)

## How `scripts/run-demo.mjs` Works

Cross-platform Node launcher that sets:

- `AUTH_MODE=demo`
- `ENABLE_LOCAL_DEMO_AUTH=true`
- `APP_ORIGIN=http://localhost:3000`
- `DATABASE_URL=file:./requestflow-demo.db`

And binds Next.js explicitly to the loopback interface (`-H 127.0.0.1 -p 3000`).

## Data & Session Isolation

- **Separate SQLite database:** Demo mode writes exclusively to `prisma/requestflow-demo.db` using the exact same Prisma schema and committed migrations. Real user data in `prisma/requestflow.db` is never touched.
- **Opaque server-side sessions:**
  - `POST /api/auth/demo` accepts strictly `{ "account": "creator" | "reviewer" }`.
  - Generates 32 random bytes (`base64url`), stores only its SHA-256 hash (`tokenHash`) in `DemoSession`, and sets an `HttpOnly`, `SameSite=Lax`, `Path=/` cookie named `rf_demo_session` (8-hour expiry).
  - Raw tokens are never persisted or returned in JSON response bodies.
  - Signing out deletes the `DemoSession` row and clears the cookie.

## Fail-Closed Production Safety

`getAuthConfig()` rejects `AUTH_MODE=demo` whenever **any** of the following holds:

- `ENABLE_LOCAL_DEMO_AUTH !== "true"`
- `APP_ORIGIN` is not a loopback hostname (`localhost`, `127.0.0.1`, `::1`)
- Running on a hosted platform (`VERCEL`, `RAILWAY_ENVIRONMENT`, `RENDER`, `FLY_APP_NAME`, `NETLIFY`, `AWS_LAMBDA_FUNCTION_NAME`)
- **AUTH_MODE=supabase** (demo endpoints return `403 FORBIDDEN`)

> **Phase 05-R1 update:** Local demonstration is also selectable concurrently alongside Cloud Workspace via `/workspace` → `/login/local` when running on a non-hosted loopback server. See [docs/workspaces.md](workspaces.md).
