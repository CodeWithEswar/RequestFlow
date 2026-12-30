<p align="center">
  <img src="docs/assets/requestflow-banner.svg" alt="RequestFlow — Create. Review. Resolve." width="100%" />
</p>

<h1 align="center">RequestFlow</h1>

<p align="center">
  A secure, role-based request management platform with controlled workflow transitions, dual-workspace isolation, and atomic audit history.
</p>

<p align="center">
  <strong>Next.js 16</strong> · <strong>TypeScript</strong> · <strong>Prisma 6</strong> · <strong>SQLite</strong> · <strong>Supabase Auth</strong> · <strong>Tailwind CSS v4</strong> · <strong>Vitest</strong>
</p>

---

## Overview

**RequestFlow** implements a structured Creator–Reviewer approval lifecycle where every security, authorization, and state-transition invariant is enforced on the server:

- **Controlled workflow engine** — Centralized finite state machine (`TRANSITION_REGISTRY`) with atomic conditional updates (`updateMany` inside `$transaction`) preventing invalid transitions and concurrent race conditions (`409`).
- **Server-enforced RBAC & ownership** — Distinct `Creator` and `Reviewer` capabilities with IDOR-safe scoping (`404` for private drafts).
- **Dual isolated workspaces** — Switch between **Cloud Workspace** (Supabase Google OAuth PKCE + **Supabase PostgreSQL** via `src/generated/prisma-cloud`) and **Local Workspace** (isolated loopback-only demo **SQLite** `prisma/requestflow-demo.db` via `src/generated/prisma-local` with SHA-256 hashed sessions).
- **Live system diagnostics** — Protected `GET /api/system/status` and **Settings → System status** execute real `SELECT 1`, table checks, and Supabase Auth health probes without exposing credentials or hostnames.
- **Traceable audit history** — Every creation and status transition atomically records a `WorkflowEvent` with actor, transition, and timestamp.
- **Role-aware analytics & polished UX** — Event-driven Recharts dashboards, `Ctrl/Cmd+K` command search, Light/Dark/System monochrome Zinc theme, 41 custom editable SVGs, and responsive mobile stacked cards.
- **Verified engineering quality** — 23 Vitest test files / 123 tests (unit + isolated temp SQLite integration), baseline security headers, and secret-free GitHub Actions CI.

## Quick Start (Local Demo — No External Accounts Required)

Evaluate both **Creator** and **Reviewer** workflows locally in under two minutes with zero Supabase or Google credentials:

```bash
git clone https://github.com/CodeWithEswar/RequestFlow.git
cd RequestFlow
npm ci
npm run demo:setup
npm run demo:dev
```

Open [http://localhost:3000](http://localhost:3000), choose **Local Workspace**, and sign in as:

- **Demo Creator** (`creator@example.com`) — create, edit drafts, submit, and cancel requests.
- **Demo Reviewer** (`reviewer@example.com`) — inspect the review queue, approve/reject submitted requests, and audit decision history.

To run the **production build** locally in demo mode:

```bash
npm run build
npm run demo:start
```

> Step-by-step walkthrough: [Evaluator Guide (5–10 min)](docs/evaluator-guide.md) · [Demo Script (3–5 min)](docs/demo-script.md)

## Product Screenshots

All screenshots below are captured directly from the local production build (`npm run demo:start`) using seeded demo data.

| Creator Dashboard (Light) | Reviewer Dashboard (Dark) |
| --- | --- |
| ![Creator Dashboard in Light mode](docs/assets/screenshots/creator-dashboard-light.png) | ![Reviewer Dashboard in Dark mode](docs/assets/screenshots/reviewer-dashboard-dark.png) |

| Creator Requests (`/requests`) | Reviewer Studio (`/review/[id]`) |
| --- | --- |
| ![Creator My Requests table](docs/assets/screenshots/creator-requests-light.png) | ![Reviewer Studio decision workspace](docs/assets/screenshots/review-studio-light.png) |

## Architecture & Workflow Lifecycle

```mermaid
flowchart LR
  UI["Next.js App Router UI<br/>(TanStack Query + shadcn/ui)"] --> API["REST Route Handlers<br/>(CSRF + Zod + 64 KB cap)"]
  API --> Auth["Auth & Workspace Resolver<br/>(Cloud / Local Isolation)"]
  Auth --> RBAC["Centralized RBAC<br/>& Ownership Policies"]
  RBAC --> Engine["Workflow State Machine<br/>(Atomic $transaction)"]
  Engine --> CloudDB[("Cloud PostgreSQL<br/>(Supabase)")]
  Engine --> LocalDB[("Local Demo SQLite<br/>requestflow-demo.db")]
```

```mermaid
stateDiagram-v2
  [*] --> Draft : Create (Creator)
  Draft --> Submitted : Submit (Creator, owner)
  Draft --> Cancelled : Cancel (Creator, owner)
  Submitted --> Approved : Approve (Reviewer)
  Submitted --> Rejected : Reject (Reviewer)
  Submitted --> Cancelled : Cancel (Creator, owner)
  Approved --> [*]
  Rejected --> [*]
  Cancelled --> [*]
```

> **Cancellation policy assumption:** `Rejected` is treated as terminal; `Cancel` is allowed from `Draft` and `Submitted` only. See [Assessment Compliance](docs/assessment-compliance.md).

## Cloud Workspace Setup (Supabase Google OAuth)

Local demo mode requires no external configuration. To enable **Cloud Workspace** with real Google sign-in, follow [docs/supabase-setup.md](docs/supabase-setup.md), copy `.env.example` to `.env.local`, and run:

```bash
npm run db:setup
npm run dev
```

| Variable | Purpose |
| --- | --- |
| `CLOUD_DATABASE_URL` | Supabase PostgreSQL pooled/runtime URL (required for Cloud Workspace) |
| `CLOUD_DIRECT_URL` | Supabase PostgreSQL direct URL for Prisma Cloud migrations |
| `LOCAL_DATABASE_URL` | Isolated Local Workspace SQLite path (`file:../requestflow-demo.db`) |
| `DATABASE_URL` | Legacy alias for local SQLite tooling (`file:./requestflow-demo.db`) |
| `ENABLE_CLOUD_WORKSPACE` | Server toggle for Cloud Workspace (`true`/`false`) |
| `ENABLE_LOCAL_WORKSPACE` | Server toggle for Local Workspace (auto-disabled on hosted/non-loopback) |
| `APP_ORIGIN` | Trusted application origin for CSRF and OAuth callbacks |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (required for Cloud Workspace) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable or legacy anon key (never use `service_role`) |

> **Dual-provider architecture:** Cloud Workspace uses **Supabase Auth + Supabase PostgreSQL** (`prisma/cloud/schema.prisma`, `src/generated/prisma-cloud`) with RLS hardening ([prisma/cloud/supabase-rls.sql](prisma/cloud/supabase-rls.sql)). Local Workspace runs on **isolated SQLite** (`prisma/local/schema.prisma`, `src/generated/prisma-local`) with zero external credentials required. Cloud never silently falls back to SQLite when `CLOUD_DATABASE_URL` is missing or unavailable.

## Key Scripts

| Command | Description |
| --- | --- |
| `npm run demo:setup` | Generate all Prisma clients, deploy Local SQLite migrations, and seed `prisma/requestflow-demo.db` |
| `npm run demo:dev` | Start local demo dev server on `http://127.0.0.1:3000` |
| `npm run demo:start` | Start local demo production server on `http://127.0.0.1:3000` |
| `npm run db:generate` | Generate default, Cloud PostgreSQL, and Local SQLite Prisma clients |
| `npm run db:cloud:validate` | Validate `prisma/cloud/schema.prisma` (PostgreSQL) |
| `npm run db:cloud:deploy` | Apply committed PostgreSQL migrations to Supabase |
| `npm run db:cloud:check` | Run live `SELECT 1` & schema table check against Cloud PostgreSQL |
| `npm run db:local:validate` | Validate `prisma/local/schema.prisma` (SQLite) |
| `npm run db:local:deploy` | Apply committed SQLite migrations to Local DB |
| `npm run db:studio` | Open Prisma Studio |
| `npm run auth:assign-role -- --email <email> --role <Creator\|Reviewer>` | Assign role to a verified Supabase-linked Cloud user |
| `npm run test` | Run all Vitest unit and isolated SQLite integration tests |
| `npm run test:unit` | Run unit tests only |
| `npm run test:integration` | Run isolated temp-SQLite integration tests only |
| `npm run verify` | Full quality gate (`db:validate`, `lint`, `typecheck`, `test`, `build`) |

In development mode, the design system showcase is available at `/playground` (returns `404` in production builds).

## Documentation

Browse the full documentation index at **[docs/README.md](docs/README.md)**:

- **Evaluation:** [Evaluator Guide](docs/evaluator-guide.md) · [Demo Script](docs/demo-script.md) · [Assessment Compliance](docs/assessment-compliance.md) · [Interview Guide](docs/interview-guide.md) · [Changelog](CHANGELOG.md)
- **Architecture:** [System Architecture](docs/architecture.md) · [Database & ER Diagram](docs/database.md) · [Workflow Engine](docs/workflow-engine.md) · [Dual Workspaces](docs/workspaces.md) · [Authentication](docs/authentication.md) · [Authorization (RBAC)](docs/authorization.md)
- **API & Testing:** [REST API Reference](docs/api.md) · [OpenAPI](docs/openapi.yaml) · [Postman Collection](docs/requestflow.postman_collection.json) · [API Testing](docs/api-testing.md) · [Testing Strategy](docs/testing.md)
- **Operations & Security:** [Deployment Guide](docs/deployment.md) · [Supabase Setup](docs/supabase-setup.md) · [Security Audit](docs/security-audit.md) · [Performance](docs/performance.md) · [Concurrency](docs/concurrency.md)
- **Design & UX:** [Design System](docs/design-system.md) · [Brand Guidelines](docs/brand-guidelines.md) · [Icon System](docs/icon-system.md) · [Accessibility](docs/accessibility.md)

## Known Limitations

- **SQLite hosting:** SQLite requires a persistent writable filesystem and is **not** durable on ephemeral serverless runtimes. Use a persistent VPS/container volume or migrate to PostgreSQL for multi-instance scaling (see [docs/deployment.md](docs/deployment.md)).
- **Live Google OAuth:** Implemented and ready for configuration, but end-to-end live Google consent requires your own Google Cloud OAuth credentials in Supabase.
- **Docker:** Optional `Dockerfile`, `.dockerignore`, and `compose.yaml` are provided, but Docker is not installed on the original development machine, so container build/run has not been executed locally.
- **Dependency audit:** `npm audit` reports 7 vulnerabilities strictly inside CLI/test tooling (`prisma@6` CLI config deps and `vitest@3`). `npm audit --omit=dev` reports 4 of those (high) solely via `@prisma/client`'s `prisma` CLI peer dependency (`deepmerge-ts`, `effect`); none execute in Next.js request-handling or browser bundles.
- **License:** No `LICENSE` file is currently committed. Choose a license explicitly before redistributing.

## Author

Built by **CodeWithEswar** — [github.com/CodeWithEswar/RequestFlow](https://github.com/CodeWithEswar/RequestFlow).
