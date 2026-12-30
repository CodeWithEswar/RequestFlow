# RequestFlow Dashboard Architecture

## Overview

Phase 09 replaces the placeholder dashboard with a role-aware, database-driven SaaS dashboard backed by real Prisma/SQLite aggregations, interactive Recharts visualizations, a deterministic action center, and live workflow activity.

## Component Structure (`src/features/dashboard/components/`)

- `dashboard-view.tsx` — Client orchestrator managing URL `?range=` filter persistence (`7d`, `30d`, `90d`, `all`), `useDashboardSummary()`, `useDashboardAnalytics({ range })`, `useDashboardActivity(6)`, manual refresh, and graceful partial failures.
- `dashboard-header.tsx` — Personalized time-aware greeting (hydration-safe), role/workspace badge, and role-appropriate primary CTA (`CreateRequestDialog` wired to `useCreateRequest()` for Creators; `Open review queue` link for Reviewers).
- `dashboard-toolbar.tsx` — Segmented date range selector synced to `?range=` and compact refresh control showing background refresh status and last update time.
- `creator-dashboard.tsx` / `reviewer-dashboard.tsx` — Role-specific compositions sharing all modular cards, charts, and lists.
- `dashboard-stat-card.tsx` / `dashboard-stat-grid.tsx` — Reusable KPI cards with custom `<AppIcon>` icons, tabular numerals, optional safe previous-period comparison, and link navigation.
- `request-activity-chart.tsx` — Recharts `AreaChart` built strictly from `WorkflowEvent.occurredAt` timestamps with toggleable series (`Created`, `Submitted`, `Approved`, `Rejected`, `Cancelled`), reduced-motion awareness, and screen-reader summary.
- `request-distribution-chart.tsx` — Recharts `PieChart` donut displaying current status of requests created in the selected range with center total, interactive legend toggling, semantic colors, and click-to-filter links.
- `workflow-performance.tsx` — Approval rate, rejection rate, average decision time, oldest pending age, decision split bar (excluding cancellations), and Reviewer personal decisions vs. global visible totals.
- `workflow-overview.tsx` — Branching state machine visualization matching the Phase 06 transition registry (`Draft → Submitted → Approved | Rejected`, plus `Cancelled` note). Never exposes private draft counts to Reviewers.
- `dashboard-action-center.tsx` — Deterministic, permission-aware next-step recommendations derived from real workspace state.
- `recent-requests.tsx` — Creator's latest updated requests or Reviewer's oldest-first pending review queue (with Creator name and authoritative submission timestamp).
- `recent-activity.tsx` — Chronological authorized `WorkflowEvent` feed with custom lifecycle icons, relative times, and accessible absolute timestamp titles.
- `dashboard-skeleton.tsx` / `dashboard-empty-state.tsx` — Dimension-matched loading skeleton and SVG-illustrated empty states.

## Date Semantics

- **Primary KPI cards:** Always show **current authorized totals** across the user's visible scope.
- **Analytics charts & performance rates:** Scoped to the selected `?range=` (`7d`, `30d`, `90d`, `all`) using inclusive start and exclusive end UTC boundaries.
- **Pending review queue:** Always shows the **current** oldest submitted requests awaiting review, independent of analytics date range.
- **Recent activity:** Latest authorized workflow events across all time.

## Resilience & Workspace Isolation

- **Partial failure handling:** If `/api/dashboard/analytics` fails, summary KPI cards and Recent Activity remain usable with a section-specific retry card.
- **Workspace switching:** Query keys include `["workspace", workspace, "user", userId, "dashboard", ...]`, and `placeholderData` is returned **only** when workspace and user match, preventing stale cross-workspace flashes.
- **Cache invalidation:** `useCreateRequest` and workflow mutation hooks invalidate `dashboardQueryKeys.scope(workspace, userId)`, refreshing summary, analytics, and activity together automatically.
