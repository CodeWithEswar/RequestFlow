# Changelog

All notable changes to **RequestFlow** are summarized in this file.

> **Note:** `v1.0.0` is a proposed release summary documenting repository readiness after Phase 14. No Git tag or GitHub release has been created automatically.

## [1.0.0] — Proposed Release (2026-12-30)

### Highlights
- **Design System & Brand Identity (Phases 02, 08-R1, 12):** Monochrome Zinc theme with light/dark/system modes, Geist Sans/Mono typography, shadcn/ui (`base-maia`), Hugeicons, 41 original editable SVG brand/icon/illustration assets, and accessible responsive layouts.
- **Database & Persistence (Phase 03):** Prisma 6 + SQLite schema (`User`, `DemoSession`, `Request`, `WorkflowEvent`), committed migrations, idempotent seed script, composite indexes, repositories, domain mappers, and atomic transaction primitives.
- **Dual-Workspace Authentication & RBAC (Phases 04, 05, 05-R1):** Supabase Google OAuth PKCE (`cloudPrisma`) + isolated loopback-only local demonstration mode (`localPrisma` with SHA-256 hashed `DemoSession`), fail-closed hosted-platform detection, centralized `PERMISSIONS` matrix, and IDOR-safe ownership policies.
- **Centralized Workflow Engine (Phase 06):** Immutable `TRANSITION_REGISTRY` (`Draft → Submitted → Approved | Rejected`, `Cancel` from `Draft`/`Submitted`), optimistic locking, atomic `WorkflowEvent` recording, and action-eligibility engine.
- **REST APIs & Application Shell (Phases 07, 08):** Typed REST endpoints with strict Zod validation, 64 KB body limit, CSRF origin checks, `Cache-Control: no-store, private`, TanStack Query client, collapsible sidebar (`256px`/`72px`), mobile drawer, and `Ctrl/Cmd+K` command search.
- **Functional Workspaces & Analytics (Phases 09–11):** Event-driven Recharts dashboards, Creator `/requests` workspace with create/edit drawers and URL-synced filters, Reviewer `/review` queue, Review Studio, and `/review/history` decision audit.
- **Hardening, Testing & CI (Phase 13):** Security headers in `next.config.ts` (`poweredByHeader: false`, CSP, `X-Frame-Options: DENY`, etc.), 23 Vitest test files / 123 tests (unit + isolated SQLite integration), `npm run verify` gate, and secret-free GitHub Actions CI.
- **Documentation & Repository Engineering (Phase 14):** Original SVG README banner, curated screenshots, updated ER diagram, architecture Mermaid diagrams, evaluator guide, demo script, assessment compliance matrix, interview guide, deployment guide, and optional Docker configuration.
