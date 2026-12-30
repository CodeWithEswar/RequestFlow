# Assessment Compliance & Scope Matrix

This document honestly distinguishes implemented mandatory requirements, optional engineering enhancements, and explicit assumptions.

> **Note:** No standalone assessment specification document was present in the repository root. Requirements below reflect the standard RequestFlow hiring-assessment scope established across Phases 01–14.

## Core Functional Requirements

| Requirement | Status | Implementation Evidence |
| --- | --- | --- |
| Request creation (`Draft`) | Implemented | `POST /api/requests`, `CreateRequestDrawer`, Zod `createRequestSchema` |
| Edit own draft | Implemented | `PATCH /api/requests/[id]`, `EditRequestDrawer`, atomic `conditionalUpdateDraftRequest` |
| Submit request (`Draft → Submitted`) | Implemented | `POST /api/requests/[id]/submit`, Creator owner only |
| Approve request (`Submitted → Approved`) | Implemented | `POST /api/requests/[id]/approve`, Reviewer only |
| Reject request (`Submitted → Rejected`) | Implemented | `POST /api/requests/[id]/reject`, Reviewer only |
| Cancel request (`Draft` or `Submitted → Cancelled`) | Implemented | `POST /api/requests/[id]/cancel`, Creator owner only |
| Server-enforced transition validation | Implemented | `src/server/workflow/transition-registry.ts`, `workflow-engine.ts` |
| Role-based access control (`Creator`, `Reviewer`) | Implemented | `src/server/authorization/`, server-side guards on every route |
| Persistent relational database | Implemented | Prisma 6 + SQLite with committed migrations & idempotent seed |
| Frontend connected to backend APIs | Implemented | TanStack Query + typed `src/lib/api-client.ts` |
| Local runnable without external secrets | Implemented | `npm run demo:setup` + `npm run demo:dev` |
| Automated testing | Implemented | 23 Vitest files / 123 tests (unit + isolated temp SQLite integration) |

## Optional Enhancements Added

| Enhancement | Purpose |
| --- | --- |
| **Dual Workspaces (Cloud & Local)** | Supports real Supabase Google OAuth alongside an isolated, fail-closed local demo mode |
| **`WorkflowEvent` audit history** | Records actor, transition, and timestamp chronologically for every mutation |
| **Event-driven Dashboard Analytics** | Recharts activity, status distribution, turnaround, and decision metrics |
| **Review Studio & Decision History** | Dedicated queue with waiting duration, `Review next pending`, and `All/Mine` decision audit |
| **Original SVG Brand & Icon Library** | 41 editable monochrome Zinc SVGs under `public/assets/` + `docs/assets/requestflow-banner.svg` |
| **Global Command Search (`Ctrl/Cmd+K`)** | Fast keyboard navigation across routes and visible requests |
| **GitHub Actions CI** | Secret-free workflow running `db:generate`, `db:validate`, `lint`, `typecheck`, `test`, `build` |
| **Optional Docker files** | Multi-stage `Dockerfile`, `.dockerignore`, and `compose.yaml` (not locally built — Docker not installed) |

## Documented Design Assumptions & Limitations

1. **Terminal `Rejected` policy:** `Rejected` is treated as a terminal state; cancellation is permitted from `Draft` and `Submitted` only. Allowing `Rejected → Cancelled` would be a single-entry update in `TRANSITION_REGISTRY`.
2. **No hard deletion:** Requests cannot be permanently deleted; cancellation preserves historical integrity (`onDelete: Restrict`).
3. **Cloud storage nuance:** Cloud Workspace uses Supabase Auth for verified Google identity and stores application records in server-side SQLite (`prisma/requestflow.db`), **not** Supabase PostgreSQL or automatic browser-to-cloud sync.
4. **Live Google OAuth:** Code, PKCE callback, role provisioning script (`npm run auth:assign-role`), and setup guide are implemented; live end-to-end Google login requires configuring a Google Cloud OAuth client in Supabase.
5. **SQLite deployment constraint:** SQLite requires a persistent writable filesystem and is not durable on ephemeral serverless runtimes.
6. **Dependency audit:** `npm audit` reports 7 vulnerabilities inside CLI/test tooling (`prisma@6` CLI config deps and `vitest@3`). `npm audit --omit=dev` surfaces 4 high advisories solely via `@prisma/client`'s `prisma` CLI peer dependency (`deepmerge-ts`, `effect`), not used in Next.js request-handling or browser bundles.
7. **In-process rate limiting:** Intentionally omitted rather than offering a misleading single-process guarantee; mutation routes rely on CSRF origin validation, `HttpOnly` cookies, strict Zod schemas, and a 64 KB body limit.
8. **Repository license:** No `LICENSE` file is committed yet. Choose a license explicitly before publishing if you want to grant third-party reuse rights.
