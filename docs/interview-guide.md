# RequestFlow Technical Interview Guide

A grounded interview guide tied directly to the actual files in this repository. Use it to understand and explain every design decision clearly — do not misrepresent AI-assisted development, and be candid about scope and limitations.

## Project Introductions

### 30-Second Introduction
> RequestFlow is a full-stack request management app built with Next.js 16, TypeScript, Zod, Prisma 6, and SQLite. Creators draft, edit, submit, and cancel requests; Reviewers approve or reject submitted requests. Every permission, ownership check, and status transition is enforced on the server through a centralized workflow state machine and atomic database transactions. It also includes an isolated Local demo mode so evaluators can test both roles with zero external credentials.

### 60-Second Introduction
> RequestFlow solves the problem of ad-hoc, error-prone approval workflows by giving Creators and Reviewers a structured lifecycle (`Draft → Submitted → Approved | Rejected`, plus cancellation of `Draft` or `Submitted`).
>
> I structured the backend around strict layers: thin Next.js Route Handlers validate CSRF origin, payload size, and strict Zod schemas; a workspace resolver binds each session to either Cloud SQLite (with Supabase Google OAuth) or an isolated Local demo SQLite database; a centralized RBAC module checks role permissions and ownership; and a single `TRANSITION_REGISTRY` drives both UI action eligibility and server-side atomic conditional updates (`updateMany` inside `prisma.$transaction`) that record a `WorkflowEvent` audit trail.
>
> The frontend pairs a monochrome Zinc design system, TanStack Query, Recharts analytics, and `Ctrl/Cmd+K` search with a 23-file automated test suite covering unit logic and isolated SQLite integration tests.

### 3-Minute Technical Walkthrough
1. **Problem & Domain (30s):** Two roles (`Creator`, `Reviewer`), five statuses (`Draft`, `Submitted`, `Approved`, `Rejected`, `Cancelled`), zero hard deletes, and a documented assumption treating `Rejected` as terminal.
2. **Backend Defense-in-Depth (60s):** Walk through `src/app/api/requests/[id]/approve/route.ts` → `resolveApiContext` → `requireRequestAccess` → `executeTransition` → `prisma.$transaction` conditional `updateMany` + `WorkflowEvent`.
3. **Dual Workspace Isolation (45s):** Explain `cloudPrisma` (`prisma/requestflow.db`) vs `localPrisma` (`prisma/requestflow-demo.db`), SHA-256 hashed `DemoSession` tokens, and fail-closed hosted-platform detection.
4. **Testing & Tradeoffs (45s):** 9 unit + 14 isolated SQLite integration test files, 58 live HTTP/API audit checks, zero-N+1 SQLite index plans, and honest limits (SQLite single-writer constraint, live Google OAuth requiring credentials).

### 5-Minute Product Demo Flow
Follow [demo-script.md](demo-script.md): `/workspace` → Creator `/dashboard` → Create/Edit/Submit in `/requests` → Reviewer `/review` & Review Studio → `/review/history` → `Ctrl+K`, Dark mode, and mobile view.

## Technical Q&A (Grounded in Actual Code)

1. **What problem does RequestFlow solve?**
   It replaces informal approval tracking with a controlled, auditable Creator–Reviewer lifecycle where invalid transitions, unauthorized role actions, and conflicting concurrent decisions are rejected by the server (`src/server/workflow/`).

2. **Why did you choose Next.js App Router?**
   It unifies React Server Components, client UI, and REST Route Handlers in one typed repository with zero extra backend deployment complexity (`src/app/`). Trade-off: Next.js 16 `cacheComponents` requires `<Suspense>` around server cookie reads.

3. **Why TypeScript?**
   Shared contracts (`src/types/`, `src/constants/`) keep Prisma models, Zod schemas, API responses, and React components synchronized with `tsc --noEmit` catching mismatches early.

4. **Why Zod?**
   TypeScript types vanish at runtime. Strict Zod schemas (`src/schemas/request.schema.ts`, `src/schemas/request-query.schema.ts`) validate untrusted JSON, trim whitespace, cap lengths (`120`/`2000`), and reject unknown fields like `status` or `role` (`.strict()`).

5. **Why Prisma?**
   Prisma 6 (`prisma/schema.prisma`) gives type-safe queries, committed migrations (`prisma/migrations/`), explicit FK actions (`onDelete: Restrict`), and clean `$transaction` semantics.

6. **Why SQLite?**
   Zero external infrastructure lets evaluators run `npm run demo:setup && npm run demo:dev` in under two minutes while exercising real foreign keys, composite indexes, and atomic transactions. Trade-off: single-writer file DB — unsuitable for ephemeral serverless filesystems or multi-instance horizontal scaling.

7. **Why Supabase Google Authentication?**
   It delegates Google OAuth PKCE, token signing, and session refresh to a managed auth provider (`src/server/auth/`). Crucially, RequestFlow still syncs verified users into its own SQLite DB (`cloudPrisma`) and never trusts client-supplied roles.

8. **Why support Local demonstration mode?**
   So hiring evaluators can test both roles immediately with no Google Cloud project, Supabase account, or API keys. It stays fail-closed on hosted platforms and non-loopback `APP_ORIGIN` (`src/config/auth.config.ts`).

9. **How does the workflow engine work?**
   `TRANSITION_REGISTRY` (`src/server/workflow/transition-registry.ts`) is the single source of truth mapping each action (`submit`, `approve`, `reject`, `cancel`) to `allowedFrom`, `targetStatus`, `requiredPermission`, and `requiresOwnership`. Both UI eligibility (`action-eligibility.ts`) and server mutations (`workflow-engine.ts`) read this exact table.

10. **How is RBAC implemented?**
    Centralized permission constants (`src/constants/permissions.ts`) and guards (`src/server/authorization/guards.ts`) verify permissions on every route handler and server page. UI button hiding is purely UX.

11. **How do you enforce ownership?**
    `requiresOwnership: true` on `submit` and `cancel` checks `request.createdBy === user.id`. Query-level filtering (`src/server/authorization/request-visibility.ts`) scopes database reads so unauthorized rows are never fetched.

12. **How do you prevent invalid transitions?**
    `validateTransition` rejects disallowed `(status, action)` pairs, and the database update enforces `where: { id, status: expectedStatus }`. Both single invalid actions and stale state transitions return `409 INVALID_TRANSITION`.

13. **How do you prevent concurrent conflicting decisions?**
    Two Reviewers calling Approve and Reject simultaneously both execute conditional `updateMany` inside `prisma.$transaction`. SQLite serializes writes, so strictly one sees `count === 1` and writes the `WorkflowEvent`; the second sees `count === 0` and receives `409`. Verified in `tests/integration/workflow/workflow-lifecycle.test.ts` and live HTTP audit (`[200, 409]`).

14. **Why are database transactions required?**
    Without `$transaction`, updating `Request.status` could succeed while inserting `WorkflowEvent` fails, leaving inconsistent history. Transactions make both writes atomic — if event creation fails, the status update rolls back completely.

15. **How do you maintain workflow history?**
    Every creation writes `fromStatus: null, toStatus: Draft`, and every valid transition writes `(fromStatus, toStatus, actorId, occurredAt)` inside the same transaction (`src/server/repositories/workflow-event.repository.ts`).

16. **How do you prevent IDOR (Insecure Direct Object Reference)?**
    Private drafts return `404` (not `403`) to Reviewers and non-owners (`src/server/authorization/guards.ts`), preventing attackers from enumerating private request IDs.

17. **How do you isolate Cloud and Local workspaces?**
    `cloudPrisma` (`prisma/requestflow.db`) and `localPrisma` (`prisma/requestflow-demo.db`) are separate Prisma Client instances selected per request by `resolveWorkspaceContext()` (`src/server/workspace/workspace-context.ts`). Zero runtime mutation of `DATABASE_URL` and zero cross-database joins.

18. **How do you handle cache invalidation?**
    TanStack Query keys are scoped by workspace/user/role/filters. Mutations invalidate affected request detail, list, review queue, dashboard summary, activity, and analytics caches. API responses carry `Cache-Control: no-store, private`.

19. **How do you prevent duplicate mutations?**
    Client side: submit/action buttons disable while `isPending` and confirm inside dialogs. Server side: conditional `updateMany` returns `409` for repeated transitions, preventing duplicate `WorkflowEvent` entries.

20. **How do you handle authentication failures?**
    Missing/expired sessions return `401`; cross-origin CSRF attempts return `403`; OAuth errors redirect to `/auth-error` with safe relative-path validation (`validateSafeRedirectPath`). Demo logout deletes the hashed `DemoSession` row immediately.

21. **How do you test the application?**
    9 unit test files (pure logic, full `5×4` matrix, open-redirect guards, analytics math) + 14 integration test files running real Prisma migrations against isolated temporary SQLite databases (`tests/helpers/test-db.ts`) + live production HTTP audit.

22. **What are the current limitations?**
    No standalone assessment PDF in repo (`Rejected` treated as terminal); SQLite single-writer/persistent-disk constraint; live Google OAuth requires external credentials; Docker not installed locally; no distributed rate limiting; `npm audit` flags 7 advisories in CLI/test packages.

23. **How would you scale RequestFlow?**
    Migrate Prisma datasource from SQLite to managed PostgreSQL (preserving repositories/transactions), add distributed rate limiting (e.g. Redis/edge gateway), add structured observability/OpenTelemetry, and replace single-file backups with managed PITR.

24. **What would you improve with more development time?**
    Verify live Google OAuth end-to-end, add Playwright E2E regression tests in CI (including `axe-core` assertions), support optional partial `PATCH` for drafts if UX benefits, add request comments/rejection reason notes (only if required), and upgrade Prisma/Vitest when ready to resolve CLI audit advisories.

## Key Files for a Live Coding Walkthrough

| File | What to Explain |
| --- | --- |
| `src/server/workflow/transition-registry.ts` | Single source of truth for allowed transitions and permissions |
| `src/server/workflow/transition-validator.ts` | Pure transition validation helpers |
| `src/server/workflow/workflow-engine.ts` | Atomic conditional update + history insertion |
| `src/server/services/request.service.ts` | Orchestrates RBAC, ownership, and workflow engine |
| `src/server/authorization/guards.ts` | Server-side `401`/`403`/`404` enforcement (IDOR protection) |
| `src/server/workspace/workspace-context.ts` | Binds verified session to `cloudPrisma` or `localPrisma` |
| `prisma/schema.prisma` | Models (`User`, `DemoSession`, `Request`, `WorkflowEvent`) & indexes |
| `src/server/repositories/request.repository.ts` | Scoped queries, pagination, and conditional draft update |
| `src/schemas/request.schema.ts` | Strict Zod validation (`120`/`2000`, `.strict()`) |
| `src/app/api/requests/route.ts` | Thin REST handler pattern (`GET` list, `POST` create) |
| `src/features/dashboard/hooks/use-dashboard.ts` | Scoped TanStack Query caching |
| `tests/integration/workflow/workflow-lifecycle.test.ts` | Real SQLite lifecycle, rollback, concurrency, and isolation tests |
