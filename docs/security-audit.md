# RequestFlow Security Audit (Phase 13)

## 8-Layer Defense-in-Depth Architecture
1. Client UI & validated input (UX only — never authoritative).
2. API boundary (`parseJsonBody` 64 KB limit, `application/json` check, strict Zod schemas, CSRF origin check).
3. Authentication (Supabase Google PKCE via `getUser()`, or SHA-256 hashed opaque `rf_demo_session` token).
4. Workspace isolation (request-scoped `resolveWorkspaceContext()` binding `cloud ↔ cloudPrisma` and `local ↔ localPrisma`).
5. Authorization (centralized `PERMISSIONS`, `canReadRequest`, `buildRequestVisibilityWhere`).
6. Workflow engine (centralized transition registry validated server-side).
7. Transaction boundary (atomic `updateMany` conditional update + `WorkflowEvent` append).
8. Persistence & headers (Prisma constraints, SQLite indexes, `Cache-Control: no-store, private`, security headers in `next.config.ts`).

## Findings & Status

| Severity | Finding | Resolution |
| --- | --- | --- |
| Medium | `next.config.ts` had no explicit HTTP security headers and exposed `X-Powered-By` | Added `poweredByHeader: false`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `X-DNS-Prefetch-Control: off`, and non-breaking `Content-Security-Policy` (`frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'`) |
| Low | No automated GitHub Actions CI workflow | Added [.github/workflows/ci.yml](../.github/workflows/ci.yml) (`permissions: contents: read`, `npm ci`, zero secret dependency) |
| Informational | `npm audit` reports **7** vulnerabilities (1 moderate, 4 high, 2 critical) | All **7** are inside CLI/test tooling (`prisma@6`, `@prisma/config`, `deepmerge-ts`, `effect`, `vitest@3`, `@vitest/mocker`, `tinypool`). `npm audit --omit=dev` surfaces **4** high advisories solely via `@prisma/client`'s `prisma` CLI peer dependency (not imported in request-handling or browser bundles). Avoided `npm audit fix --force` to prevent breaking major upgrades. |
| Informational | Secret & tracked-file scan | **0** tracked `.env`/`.db` files; **0** hardcoded secrets or service-role keys found via `git grep`. |

## SQLite & Rate-Limiting Limitations
- In-process rate limiting is intentionally omitted rather than giving a false multi-instance guarantee; CSRF origin checks, `HttpOnly` cookies, and strict payload size limits (`64 KB`) protect mutation endpoints.
- Local demo mode fails closed on hosted platforms (`VERCEL`, `RAILWAY_ENVIRONMENT`, `RENDER`, `FLY_APP_NAME`, `NETLIFY`, `AWS_LAMBDA_FUNCTION_NAME`) and non-loopback `APP_ORIGIN`.
- SQLite requires a persistent writable filesystem; ephemeral serverless runtimes are not durable hosts for SQLite without moving to a managed relational database.
