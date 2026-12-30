# Assessment Compliance & Requirement Traceability Matrix

> **Verification Notice (15-A):** No standalone original assessment specification file (PDF/DOCX/TXT) exists inside the repository root or `docs/`. Requirements below are traced against the **17 mandatory assessment compliance criteria** provided in the Phase 15 audit prompt and previous phase history. **If the original external assessment rubric differs on cancellation of `Rejected` requests, confirm that wording before final submission.**

## Classification Legend
- **Mandatory** — Core hiring-assessment requirement
- **Optional** — Beyond-core engineering enhancement
- **Assumption** — Explicit policy decision due to missing standalone spec

## Mandatory Requirements Traceability Matrix (17/17 Traced)

| ID | Requirement | Type | Implementation File(s) | API Endpoint(s) | Screen(s) | Automated Test(s) | Live / Manual Verification | Status | Remaining Issue |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **REQ-01** | Creator and Reviewer roles (server-enforced) | Mandatory | `src/constants/roles.ts`, `prisma/schema.prisma`, `src/server/authorization/` | All protected `/api/**` | `/requests`, `/review`, `/dashboard` | `permissions.test.ts`, `authorization.test.ts` | Live HTTP audit (`403` cross-role checks) | **Passed** | None |
| **REQ-02** | Request creation (required title & description, default `Draft`) | Mandatory | `src/schemas/request.schema.ts`, `src/server/services/request.service.ts` | `POST /api/requests` | `/requests`, `/requests/new`, `CreateRequestDrawer` | `creator-lifecycle.test.ts`, `requests-api.test.ts` | Live HTTP audit (`201`, `Draft`, `Location`) | **Passed** | None |
| **REQ-03** | Request submission (authorized Creator, eligible `Draft`) | Mandatory | `src/server/workflow/transition-registry.ts`, `workflow-engine.ts` | `POST /api/requests/[id]/submit` | `/requests/[id]` | `workflow-lifecycle.test.ts`, `requests-api.test.ts` | Live HTTP audit (`200`, dup `409`) | **Passed** | None |
| **REQ-04** | Request approval (authorized Reviewer, `Submitted` only) | Mandatory | `src/server/workflow/transition-registry.ts`, `workflow-engine.ts` | `POST /api/requests/[id]/approve` | `/review/[id]` | `reviewer-workspace.test.ts`, `workflow-lifecycle.test.ts` | Live HTTP audit (`200`, dup `409`, race `[200,409]`) | **Passed** | None |
| **REQ-05** | Request rejection (authorized Reviewer, `Submitted` only) | Mandatory | `src/server/workflow/transition-registry.ts`, `workflow-engine.ts` | `POST /api/requests/[id]/reject` | `/review/[id]` | `reviewer-workspace.test.ts`, `workflow-lifecycle.test.ts` | Live HTTP audit (race `[200,409]`) | **Passed** | None |
| **REQ-06** | Request cancellation (Draft & Submitted; `Rejected` terminal assumption) | Mandatory / Assumption | `src/server/workflow/transition-registry.ts` | `POST /api/requests/[id]/cancel` | `/requests/[id]` | `workflow-lifecycle.test.ts`, `security-guards.test.ts` | Live HTTP audit (`Draft` `200`, `Submitted` `200`, `Approved` `409`, `Rejected` `409`) | **Passed (assumption documented)** | Confirm original rubric wording for `Rejected → Cancelled` |
| **REQ-07** | Invalid transition protection with clear errors | Mandatory | `src/server/workflow/transition-validator.ts`, `workflow-errors.ts` | `POST /api/requests/[id]/*` | Request Details / Review Studio | `security-guards.test.ts` (full `5×4` matrix), `workflow-lifecycle.test.ts` | Live HTTP audit (`409`) | **Passed** | None |
| **REQ-08** | Backend authorization (not just hidden buttons) | Mandatory | `src/server/authorization/guards.ts`, `request-visibility.ts` | All protected `/api/**` | All `(protected)` pages | `authorization.test.ts`, `requests-api.test.ts` | Live HTTP audit (`401`/`403`/`404`) | **Passed** | None |
| **REQ-09** | Request retrieval API (authorized scoping) | Mandatory | `src/app/api/requests/route.ts`, `[id]/route.ts`, `request.repository.ts` | `GET /api/requests`, `GET /api/requests/[id]` | `/requests`, `/requests/[id]` | `repositories.test.ts`, `authorization.test.ts`, `requests-api.test.ts` | Live HTTP audit (`200`, `404` private draft) | **Passed** | None |
| **REQ-10** | Payload validation with Zod | Mandatory | `src/schemas/request.schema.ts`, `request-query.schema.ts`, `src/server/api/validation.ts` | All mutation & query routes | Forms & drawers | `creator-lifecycle.test.ts`, `requests-api.test.ts` | Live HTTP audit (`400` empty/whitespace/oversized/mass-assign, `415` content-type) | **Passed** | None |
| **REQ-11** | Centralized workflow validation (single engine) | Mandatory | `src/server/workflow/transition-registry.ts`, `workflow-engine.ts` | All workflow mutation & `/actions` routes | Stepper / Studio / Details | `transition-machine.test.ts`, `security-guards.test.ts` | Live HTTP audit | **Passed** | None |
| **REQ-12** | Modular architecture (thin handlers, separated layers) | Mandatory | `src/app/api/`, `src/server/{api,auth,authorization,database,mappers,repositories,services,workflow,workspace}/` | All 19 API route files | All pages | Static boundary audit (`0` `any`, `0` Prisma in client) | Code inspection | **Passed** | Minor: dev-only `workflow-preview.tsx` imports pure validators |
| **REQ-13** | Appropriate HTTP status codes | Mandatory | `src/server/api/response.ts`, `src/server/errors/app-error.ts` | All 19 API route files | Error states | `requests-api.test.ts` | Live HTTP audit (`200, 201, 400, 401, 403, 404, 409, 415`) | **Passed** | None |
| **REQ-14** | Local execution without external infrastructure | Mandatory | `scripts/run-demo.mjs`, `prisma/seed.ts` | Local demo routes | `/workspace`, `/login/local` | Isolated SQLite test suite | Fresh-clone simulation + live `:3100` run | **Passed** | None |
| **REQ-15** | Next.js & TypeScript stack | Mandatory | `package.json`, `tsconfig.json`, `next.config.ts` | App Router handlers | App Router pages | `npm run typecheck`, `npm run build` | Build 33/33 routes | **Passed** | None |
| **REQ-16** | README instructions & documented assumptions | Mandatory | `README.md`, `docs/README.md`, `docs/evaluator-guide.md`, `docs/final-audit.md` | — | — | Markdown relative link check (35 files, 0 broken) | Verified fresh-clone steps | **Passed** | None |
| **REQ-17** | Public GitHub repository & meaningful commits | Mandatory | `origin`: `https://github.com/CodeWithEswar/RequestFlow.git` | — | — | Git history & secret scan (`0` tracked `.env`/`.db`) | Local commits ready; **push not yet run** | **Partially verified (local ready, push pending user action)** | Verify public visibility after user pushes `main` |

## Optional Product Enhancements Implemented

| Enhancement | Purpose |
| --- | --- |
| Dual Workspaces (`Cloud` & `Local`) | Supports Supabase Google OAuth alongside isolated loopback demo mode |
| `WorkflowEvent` audit trail | Atomic actor/status/timestamp history on every creation and transition |
| Event-driven Dashboard Analytics | Recharts activity, distribution, turnaround, and decision metrics |
| Review Studio & Decision History | Queue waiting times, `Review next pending`, `All / My decisions` audit |
| Original SVG Brand & Icon Library | 41 editable monochrome Zinc SVGs + README banner |
| Global Command Search (`Ctrl/Cmd+K`) | Keyboard navigation across routes and visible requests |
| GitHub Actions CI & Optional Docker | Secret-free CI workflow; optional `Dockerfile`/`compose.yaml` (Docker unverified locally) |

## Explicit Assumptions & Limitations

1. **No standalone original assessment file in repo** — `Rejected` is treated as terminal (`Cancel` allowed from `Draft` and `Submitted` only). Changing that policy is a single-entry update in `TRANSITION_REGISTRY`.
2. **Draft `PATCH` requires both `title` and `description`** (`updateRequestSchema = createRequestSchema`, `.strict()`).
3. **Cloud Workspace persistence (Phase 15-R2)** uses **Supabase Auth + Supabase PostgreSQL** (`prisma/cloud/schema.prisma`, `src/generated/prisma-cloud`), while Local Workspace uses **isolated SQLite** (`prisma/local/schema.prisma`, `src/generated/prisma-local`). Live PostgreSQL migrations and Google OAuth require your real `CLOUD_DATABASE_URL` / `CLOUD_DIRECT_URL` and Google Cloud OAuth credentials.
4. **Live Google OAuth** awaits Google Cloud OAuth credentials in Supabase.
5. **SQLite deployment constraint** requires a persistent writable filesystem (not ephemeral serverless functions).
6. **Dependency audit:** `npm audit` reports 7 advisories in CLI/test packages (`vitest@3`, `prisma@6`); `npm audit --omit=dev` surfaces 4 high via `@prisma/client`'s `prisma` CLI peer dependency (`deepmerge-ts`, `effect`).
7. **No `LICENSE` file** committed yet (left for explicit user choice).
