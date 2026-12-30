# RequestFlow Documentation

Welcome to the RequestFlow technical documentation index. Every document below corresponds directly to the implemented repository.

## Quick Start & Evaluation

| Document | Purpose |
| --- | --- |
| [../README.md](../README.md) | Project overview, screenshots, Quick Start, and repository summary |
| [evaluator-guide.md](evaluator-guide.md) | 5–10 minute hands-on walkthrough covering both roles and edge cases |
| [demo-script.md](demo-script.md) | 3–5 minute timed product demonstration script |
| [assessment-compliance.md](assessment-compliance.md) | Mandatory vs optional scope matrix and traceability table |
| [final-audit.md](final-audit.md) | Phase 15 complete audit report, live timings, and internal scorecard |
| [release-readiness.md](release-readiness.md) | Final 14-point release readiness gate and submission checklist |
| [interview-guide.md](interview-guide.md) | 30s–5m intros, 24 grounded Q&As, and coding walkthrough map |
| [../CHANGELOG.md](../CHANGELOG.md) | Proposed `v1.0.0` release summary |

## Architecture & Engineering

| Document | Purpose |
| --- | --- |
| [architecture.md](architecture.md) | System architecture, request lifecycle, auth, workspace isolation, and Mermaid diagrams |
| [database.md](database.md) | Prisma 6 + SQLite schema, ER diagram, indexes, transactions, and seeding |
| [workflow-engine.md](workflow-engine.md) | Centralized finite state machine, transition matrix, and concurrency guarantees |
| [workspaces.md](workspaces.md) | Cloud & Local workspace isolation architecture |
| [authentication.md](authentication.md) | Supabase Google OAuth PKCE & SHA-256 demo session design |
| [authorization.md](authorization.md) | Centralized RBAC permission matrix and ownership visibility policies |

## API & Integration

| Document | Purpose |
| --- | --- |
| [api.md](api.md) | REST API endpoint inventory, query parameters, and status codes |
| [openapi.yaml](openapi.yaml) | OpenAPI specification |
| [api-testing.md](api-testing.md) | API testing guide and curl/verification examples |
| [requestflow.postman_collection.json](requestflow.postman_collection.json) | Importable Postman collection |

## Product & Design System

| Document | Purpose |
| --- | --- |
| [design-system.md](design-system.md) | Monochrome Zinc tokens, typography, and component architecture |
| [brand-guidelines.md](brand-guidelines.md) | Logo marks, wordmarks, and visual identity rules |
| [icon-system.md](icon-system.md) | Custom domain SVG icon library (`24×24` viewBox) |
| [application-shell.md](application-shell.md) | Collapsible sidebar, top bar, breadcrumbs, and `Ctrl/Cmd+K` command search |
| [navigation.md](navigation.md) | Role-based navigation registry and route map |
| [dashboard.md](dashboard.md) | Role-aware dashboard architecture |
| [analytics.md](analytics.md) | Event-driven analytics formulas and date-range contracts |
| [creator-workspace.md](creator-workspace.md) | Creator `/requests` workspace, drawers, and draft editing |
| [reviewer-workspace.md](reviewer-workspace.md) | Reviewer `/review` queue, Review Studio, and decision history |
| [accessibility.md](accessibility.md) | Keyboard navigation, focus management, ARIA, and responsive rules |
| [customer-experience.md](customer-experience.md) | End-to-end Creator & Reviewer journey review |
| [ui-ux-audit.md](ui-ux-audit.md) | Phase 12 UI/UX refinement audit |

## Security, Quality & Operations

| Document | Purpose |
| --- | --- |
| [security.md](security.md) | Security baseline and threat defenses |
| [security-audit.md](security-audit.md) | Phase 13 8-layer security audit and `npm audit` findings |
| [concurrency.md](concurrency.md) | Optimistic locking and race-condition handling |
| [performance.md](performance.md) | SQLite query plans, index verification, and caching strategy |
| [cache-architecture.md](cache-architecture.md) | Phase 15-R4 multi-layer caching, prefetching, and instant navigation |
| [testing.md](testing.md) | Unit, integration, and browser verification strategy |
| [demo-mode.md](demo-mode.md) | Local demonstration mode security guards and setup |
| [supabase-setup.md](supabase-setup.md) | Step-by-step Supabase + Google Cloud OAuth setup guide |
| [deployment.md](deployment.md) | Production deployment guide, Docker notes, and SQLite hosting constraints |
