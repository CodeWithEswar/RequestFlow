# RequestFlow Technical Interview Guide

Concise answers to common architecture and engineering questions, grounded directly in this repository.

## Why did you centralize the workflow state machine?
Instead of scattering `if (status === "Submitted")` checks across UI buttons and API routes, every valid transition lives in `src/server/workflow/transition-registry.ts`. Both the action-eligibility API (for UI controls) and the mutation executor (for server enforcement) read the same registry, tested across all 20 cells of the `5×4` matrix in `tests/unit/security/security-guards.test.ts`.

## How do you prevent race conditions when two Reviewers act at once?
Inside `prisma.$transaction`, the engine executes a conditional `updateMany({ where: { id, status: expectedStatus }, data: { status: targetStatus } })`. SQLite serializes writes, so only the first request matches `count === 1` and inserts the single `WorkflowEvent`. The second gets `count === 0`, checks the current status, and returns `409 INVALID_TRANSITION` with zero duplicate history rows.

## Why is RBAC enforced server-side instead of just hiding buttons?
UI visibility is purely UX. Every protected route handler calls `resolveWorkspaceContext()` to verify identity and workspace isolation, then checks centralized `PERMISSIONS` and resource ownership (`buildRequestVisibilityWhere`, `canReadRequest`). Private drafts return `404` (not `403`) to prevent IDOR enumeration.

## How do Cloud and Local workspaces stay isolated?
`cloudPrisma` (`prisma/requestflow.db`) and `localPrisma` (`prisma/requestflow-demo.db`) are separate Prisma Client instances selected per request by `resolveWorkspaceContext()`. Local demo mode uses SHA-256 hashed tokens in `DemoSession` and fails closed on hosted platforms (`VERCEL`, `RAILWAY_ENVIRONMENT`, `RENDER`, `FLY_APP_NAME`, `NETLIFY`, `AWS_LAMBDA_FUNCTION_NAME`) and non-loopback `APP_ORIGIN`.

## Why Prisma 6 + SQLite instead of PostgreSQL?
Zero external infrastructure lets evaluators run the full app in under two minutes via `npm run demo:setup && npm run demo:dev`, while still exercising real relational foreign keys, composite indexes, and atomic transactions. For multi-instance horizontal scaling or ephemeral serverless hosting, migrating the Prisma datasource to PostgreSQL is the recommended path.

## What was tricky about Next.js 16 + Base UI + Tailwind v4?
- Next.js 16 uses `src/proxy.ts` (replacing middleware) and `cacheComponents: true`, which requires `<Suspense>` around server reads of `cookies()`/`searchParams` and forbids `export const runtime = "nodejs"` on route handlers.
- Base UI (`shadcn` `base-maia`) uses the `render` prop instead of `asChild` and requires wrapping `DropdownMenuLabel` inside `DropdownMenuGroup`.
- Mobile horizontal overflow required both `overflow-x-clip` boundaries and swapping the desktop table for stacked cards on small viewports.

## How did you verify performance?
All four core SQLite queries were inspected via `EXPLAIN QUERY PLAN` against an isolated copy of the demo DB and hit composite indexes (`Request_createdBy_createdAt_idx`, `Request_status_createdAt_idx`, `WorkflowEvent_requestId_occurredAt_idx`, `WorkflowEvent_actorId_occurredAt_idx`) with zero full-table scans.
