<p align="center">
  <img src="docs/assets/requestflow-banner.svg" alt="RequestFlow — Create. Review. Resolve." width="100%" />
</p>

<h1 align="center">RequestFlow</h1>

<p align="center">
  A secure, role-based request management platform with controlled workflow transitions,<br />
  dual-workspace isolation, and traceable audit history.
</p>

<p align="center">
  <a href="#quick-start">Quick Start</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#how-it-works">How It Works</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#cloud-workspace-setup">Cloud Setup</a> ·
  <a href="#key-scripts">Scripts</a> ·
  <a href="#documentation">Docs</a>
</p>

<p align="center">
  <strong>Next.js 16</strong> ·
  <strong>TypeScript</strong> ·
  <strong>Tailwind CSS v4</strong> ·
  <strong>Prisma 6</strong> ·
  <strong>PostgreSQL &amp; SQLite</strong> ·
  <strong>Supabase Auth</strong> ·
  <strong>TanStack Query</strong> ·
  <strong>Vitest</strong>
</p>

---

## Why RequestFlow?

RequestFlow solves a common approval-workflow problem: keeping **who can act**, **when a request can change state**, and **what actually happened** strictly enforced on the server — never just by hiding UI buttons.

| Capability | What it gives you |
| --- | --- |
| **Controlled workflow** | One centralized state machine (`TRANSITION_REGISTRY`) with atomic `$transaction` updates that block invalid transitions and race conditions (`409`). |
| **Server-enforced RBAC** | Separate `Creator` and `Reviewer` capabilities with owner-scoped access (`404` for private drafts, `403` for unauthorized actions). |
| **Dual isolated workspaces** | Choose **Cloud Workspace** (Google OAuth via Supabase Auth + **PostgreSQL**) or **Local Workspace** (zero-config **SQLite** demo mode). Zero data crossover. |
| **Traceable audit trail** | Every creation, submission, approval, rejection, and cancellation records an immutable `WorkflowEvent` with actor and timestamp. |
| **Responsive, fast UI** | Cache-first navigation (TanStack Query), role-aware Recharts analytics, `Ctrl/Cmd+K` command search, 3D gradient default avatars, Light/Dark/System themes, and mobile-first layouts. |
| **Tested &amp; CI-ready** | 25 Vitest test files (unit + isolated SQLite integration), Zod validation, security headers, live system diagnostics, and GitHub Actions CI. |

---

<a id="quick-start"></a>

## Quick Start (Local Demo — Zero Credentials Needed)

Run both **Creator** and **Reviewer** workspaces locally in under two minutes without Supabase or Google keys:

```bash
git clone https://github.com/CodeWithEswar/RequestFlow.git
cd RequestFlow
npm ci
npm run demo:setup
npm run demo:dev
```

Open **[http://localhost:3000](http://localhost:3000)**, select **Local Workspace**, and sign in with either demo account:

| Role | Email | What you can do |
| --- | --- | --- |
| **Demo Creator** | `creator@example.com` | Create drafts, edit drafts, submit for review, cancel eligible requests, and track activity |
| **Demo Reviewer** | `reviewer@example.com` | Open the review queue, approve or reject submitted requests, inspect Creator profiles, and audit decision history |

To test the **production build** locally in demo mode:

```bash
npm run build
npm run demo:start
```

> Guided walkthroughs: **[Evaluator Guide (5–10 min)](docs/evaluator-guide.md)** · **[Demo Script (3–5 min)](docs/demo-script.md)**

---

## Demo Video
[requestflow-workflow.webm](https://github.com/user-attachments/assets/1bec1b9c-3aec-4fc8-9e8b-a84144c6aa03)


<a id="screenshots"></a>

## Screenshots

> Screenshots automatically match your GitHub **Light** or **Dark** theme.

### Hero Overview

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/assets/landing/creator-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="public/assets/landing/creator-light.webp" />
    <img src="public/assets/landing/creator-light.webp" alt="RequestFlow Creator Overview Dashboard" width="100%" />
  </picture>
</p>

### Desktop Workspace Views

<table>
  <tr>
    <th width="50%">Reviewer Dashboard</th>
    <th width="50%">Creator — My Requests</th>
  </tr>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="public/assets/landing/reviewer-dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="public/assets/landing/reviewer-light.webp" />
        <img src="public/assets/landing/reviewer-light.webp" alt="Reviewer Dashboard Overview" width="100%" />
      </picture>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="public/assets/landing/requests-dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="public/assets/landing/requests-light.webp" />
        <img src="public/assets/landing/requests-light.webp" alt="Creator My Requests Table" width="100%" />
      </picture>
    </td>
  </tr>
  <tr>
    <th width="50%">Review Center</th>
    <th width="50%">Request Details &amp; Progress</th>
  </tr>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="public/assets/landing/review-dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="public/assets/landing/review-light.webp" />
        <img src="public/assets/landing/review-light.webp" alt="Reviewer Center Queue" width="100%" />
      </picture>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="public/assets/landing/details-dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="public/assets/landing/details-light.webp" />
        <img src="public/assets/landing/details-light.webp" alt="Request Details and Workflow Progress" width="100%" />
      </picture>
    </td>
  </tr>
  <tr>
    <th width="50%">Activity Timeline</th>
    <th width="50%">Command Search (<code>Ctrl/Cmd + K</code>)</th>
  </tr>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="public/assets/landing/history-dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="public/assets/landing/history-light.webp" />
        <img src="public/assets/landing/history-light.webp" alt="Activity Timeline" width="100%" />
      </picture>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="public/assets/landing/search-dark.webp" />
        <source media="(prefers-color-scheme: light)" srcset="public/assets/landing/search-light.webp" />
        <img src="public/assets/landing/search-light.webp" alt="Global Command Search" width="100%" />
      </picture>
    </td>
  </tr>
</table>

### Mobile Experience

<table>
  <tr>
    <th width="33%">Overview</th>
    <th width="33%">Review Center</th>
    <th width="33%">Request Details</th>
  </tr>
  <tr>
    <td width="33%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="public/assets/landing/creator-dark-mobile.webp" />
        <source media="(prefers-color-scheme: light)" srcset="public/assets/landing/creator-light-mobile.webp" />
        <img src="public/assets/landing/creator-light-mobile.webp" alt="Mobile Overview" width="100%" />
      </picture>
    </td>
    <td width="33%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="public/assets/landing/review-dark-mobile.webp" />
        <source media="(prefers-color-scheme: light)" srcset="public/assets/landing/review-light-mobile.webp" />
        <img src="public/assets/landing/review-light-mobile.webp" alt="Mobile Review Center" width="100%" />
      </picture>
    </td>
    <td width="33%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="public/assets/landing/details-dark-mobile.webp" />
        <source media="(prefers-color-scheme: light)" srcset="public/assets/landing/details-light-mobile.webp" />
        <img src="public/assets/landing/details-light-mobile.webp" alt="Mobile Request Details" width="100%" />
      </picture>
    </td>
  </tr>
</table>

---

<a id="how-it-works"></a>

## How It Works

Every request moves through a predictable lifecycle validated on the server:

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

| Stage | Who can act | Result |
| --- | --- | --- |
| **1. Draft** | Creator (owner) | Edit title/description, submit for review, or cancel. Private drafts are hidden from Reviewers (`404`). |
| **2. Submitted** | Reviewer / Creator (owner) | Reviewer can **Approve** or **Reject**. Creator can still **Cancel** before a decision is made. |
| **3. Resolved** | Read-only | `Approved`, `Rejected`, and `Cancelled` are terminal states. Full history stays visible in the Activity timeline. |

> **Policy note:** `Rejected` is treated as terminal — `Cancel` is allowed from `Draft` and `Submitted` only. See [Assessment Compliance](docs/assessment-compliance.md).

---

<a id="architecture"></a>

## Architecture

RequestFlow separates UI, API validation, authorization, workflow rules, and database persistence into clear layers:

```mermaid
flowchart LR
  UI["Next.js App Router UI<br/>(TanStack Query + shadcn/ui)"] --> API["REST Route Handlers<br/>(Origin Check + Zod + 64 KB Cap)"]
  API --> Auth["Auth &amp; Workspace Resolver<br/>(Cloud / Local Isolation)"]
  Auth --> RBAC["Centralized RBAC<br/>&amp; Ownership Policies"]
  RBAC --> Engine["Workflow State Machine<br/>(Atomic $transaction)"]
  Engine --> CloudDB[("Cloud PostgreSQL<br/>(Supabase)")]
  Engine --> LocalDB[("Local Demo SQLite<br/>requestflow-demo.db")]
```

| Workspace | Authentication | Database &amp; Client | Internet required? |
| --- | --- | --- | --- |
| **Cloud Workspace** | Supabase Google OAuth (PKCE) | **Supabase PostgreSQL** (`src/generated/prisma-cloud`) with RLS hardening | Yes |
| **Local Workspace** | Seeded demo accounts (SHA-256 hashed sessions) | **Isolated SQLite** (`prisma/requestflow-demo.db`, `src/generated/prisma-local`) | No (after `npm ci`) |

> Cloud Workspace never silently falls back to SQLite if `CLOUD_DATABASE_URL` is missing or unreachable. You can check live connectivity anytime under **Settings → System status** (`GET /api/system/status`).

---

<a id="cloud-workspace-setup"></a>

## Cloud Workspace Setup (Optional)

Skip this section if you only want to run the local demo. To enable **Cloud Workspace** with real Google sign-in and Supabase PostgreSQL:

1. Follow **[docs/supabase-setup.md](docs/supabase-setup.md)** to configure Google OAuth in Supabase.
2. Copy `.env.example` to `.env.local` and fill in your Supabase URL, publishable key, and PostgreSQL connection strings.
3. Run:

```bash
npm run db:generate
npm run db:cloud:deploy
npm run dev
```

<details>
<summary><strong>Environment variables reference</strong></summary>

| Variable | Purpose |
| --- | --- |
| `CLOUD_DATABASE_URL` | Supabase PostgreSQL pooled/runtime URL (required for Cloud Workspace) |
| `CLOUD_DIRECT_URL` | Supabase PostgreSQL direct URL for Prisma Cloud migrations |
| `LOCAL_DATABASE_URL` | Isolated Local Workspace SQLite path (`file:../requestflow-demo.db`) |
| `DATABASE_URL` | Legacy alias for local SQLite tooling (`file:./requestflow-demo.db`) |
| `ENABLE_CLOUD_WORKSPACE` | Server toggle for Cloud Workspace (`true` / `false`) |
| `ENABLE_LOCAL_WORKSPACE` | Server toggle for Local Workspace (auto-disabled on hosted/non-loopback) |
| `APP_ORIGIN` | Trusted application origin for CSRF and OAuth callbacks |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (required for Cloud Workspace) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable or legacy anon key (never use `service_role`) |

</details>

> **Security note:** New Google users default to `Creator`. Promote a verified Cloud user to `Reviewer` on the server with:
> ```bash
> npm run auth:assign-role -- --email user@example.com --role Reviewer
> ```

---

<a id="key-scripts"></a>

## Key Scripts

| Command | Purpose |
| --- | --- |
| `npm run demo:setup` | Generate Prisma clients, deploy Local SQLite migrations, and seed `prisma/requestflow-demo.db` |
| `npm run demo:dev` | Start local demo dev server on `http://127.0.0.1:3000` |
| `npm run demo:start` | Start local demo production server on `http://127.0.0.1:3000` |
| `npm run verify` | Full quality gate (`db:validate`, `lint`, `typecheck`, `test`, `build`) |
| `npm run test` | Run all Vitest unit and isolated SQLite integration tests |
| `npm run test:unit` | Run unit tests only |
| `npm run test:integration` | Run isolated temp-SQLite integration tests only |

<details>
<summary><strong>Database &amp; role management scripts</strong></summary>

| Command | Purpose |
| --- | --- |
| `npm run db:generate` | Generate default, Cloud PostgreSQL, and Local SQLite Prisma clients |
| `npm run db:cloud:validate` | Validate `prisma/cloud/schema.prisma` (PostgreSQL) |
| `npm run db:cloud:deploy` | Apply committed PostgreSQL migrations to Supabase |
| `npm run db:cloud:check` | Run live `SELECT 1` &amp; schema table check against Cloud PostgreSQL |
| `npm run db:local:validate` | Validate `prisma/local/schema.prisma` (SQLite) |
| `npm run db:local:deploy` | Apply committed SQLite migrations to Local DB |
| `npm run db:studio` | Open Prisma Studio |
| `npm run auth:assign-role -- --email <email> --role <Creator\|Reviewer>` | Assign a role to a verified Supabase-linked Cloud user |

</details>

In development mode, the design system showcase is available at `/playground` (returns `404` in production builds).

---

<a id="documentation"></a>

## Documentation

Browse the complete index at **[docs/README.md](docs/README.md)**:

- **Evaluation:** [Evaluator Guide](docs/evaluator-guide.md) · [Demo Script](docs/demo-script.md) · [Assessment Compliance](docs/assessment-compliance.md) · [Interview Guide](docs/interview-guide.md) · [Changelog](CHANGELOG.md)
- **Architecture:** [System Architecture](docs/architecture.md) · [Database &amp; ER Diagram](docs/database.md) · [Workflow Engine](docs/workflow-engine.md) · [Dual Workspaces](docs/workspaces.md) · [Caching Architecture](docs/cache-architecture.md) · [Authentication](docs/authentication.md) · [Authorization (RBAC)](docs/authorization.md)
- **API &amp; Testing:** [REST API Reference](docs/api.md) · [OpenAPI](docs/openapi.yaml) · [Postman Collection](docs/requestflow.postman_collection.json) · [API Testing](docs/api-testing.md) · [Testing Strategy](docs/testing.md)
- **Operations &amp; Security:** [Deployment Guide](docs/deployment.md) · [Supabase Setup](docs/supabase-setup.md) · [Security Audit](docs/security-audit.md) · [Performance](docs/performance.md) · [Concurrency](docs/concurrency.md)
- **Design &amp; UX:** [Design System](docs/design-system.md) · [Brand Guidelines](docs/brand-guidelines.md) · [Icon System](docs/icon-system.md) · [Accessibility](docs/accessibility.md)

---

## Known Limitations

- **SQLite hosting:** SQLite requires a persistent writable filesystem and is **not** durable on ephemeral serverless runtimes. Use a persistent VPS/container volume or PostgreSQL for multi-instance hosting (see [docs/deployment.md](docs/deployment.md)).
- **Live Google OAuth:** Requires your own Google Cloud OAuth credentials configured inside Supabase.
- **Docker:** Optional `Dockerfile`, `.dockerignore`, and `compose.yaml` are included, though container build/run has not been executed locally (Docker is not installed on the development machine).
- **Dependency audit:** `npm audit` reports 7 advisories strictly inside CLI/test tooling (`prisma@6` CLI config deps and `vitest@3`). `npm audit --omit=dev` reports 4 of those (high) solely via `@prisma/client`'s `prisma` CLI peer dependency (`deepmerge-ts`, `effect`); none execute in Next.js request-handling or browser bundles.
- **License:** No `LICENSE` file is currently committed. Choose a license explicitly before redistributing.

---

<p align="center">
  Built by <strong>CodeWithEswar</strong> · <a href="https://github.com/CodeWithEswar/RequestFlow">github.com/CodeWithEswar/RequestFlow</a>
</p>
