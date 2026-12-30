# RequestFlow Creator Workspace

## Overview

Phase 10 implements the complete end-to-end **Creator Workspace** across `/requests`, `/requests/new`, and `/requests/[id]`, fully connected to Prisma/SQLite, dual-workspace isolation, centralized RBAC, the Phase 06 workflow engine, REST APIs, TanStack Query, and the Phase 09 dashboard.

## Creator Lifecycle

```mermaid
flowchart LR
  D["Draft (editable)"] -->|"Submit"| S["Submitted (awaiting review)"]
  S -->|"Reviewer: Approve"| A["Approved (terminal)"]
  S -->|"Reviewer: Reject"| R["Rejected (terminal)"]
  D -->|"Cancel"| C["Cancelled (terminal)"]
  S -->|"Cancel"| C
```

- Every new request always starts in `Draft` status with server-assigned `id`, `createdBy`, `status`, and initial `WorkflowEvent`.
- **Draft editing (optional enhancement):** Creators may edit `title` and `description` **only** on their own `Draft` requests via `PATCH /api/requests/[id]`. Ordinary draft edits do **not** fabricate status-transition workflow events.
- **Cancellation policy:** Creators may cancel their own `Draft` or `Submitted` requests. `Approved`, `Rejected`, and already `Cancelled` requests cannot be cancelled (`409 CONFLICT`). Cancellation is a workflow transition preserving audit history — never permanent deletion.

## Key Routes

| Route | Purpose | Access |
| --- | --- | --- |
| `/requests` | Primary **My requests** workspace (summary KPIs, status tabs, search/sort/page-size toolbar, Table/Grid toggle, server-side pagination, creation/edit drawers) | Creator (`<AccessDenied />` for Reviewers) |
| `/requests/new` | Dedicated draft creation page sharing `CreateRequestForm` | Creator (`<AccessDenied />` for Reviewers) |
| `/requests/[id]` | Request details (copyable ID, status badge, Edit/Submit/Cancel actions from server `eligibleActions`, plain-text description, metadata, `WorkflowStepper`, `WorkflowTimeline`) | Authorized viewer (`404` when hidden/missing) |

## Concurrency & Security Guarantees

- **Atomic draft update:** `conditionalUpdateDraftRequest()` executes `updateMany({ where: { id, createdBy: ownerId, status: "Draft" } })` so a stale edit cannot overwrite a concurrent submission or cancellation (`409 CONFLICT`).
- **Strict payload validation:** `createRequestSchema` and `updateRequestSchema` reject unknown fields (`status`, `createdBy`, `role`, etc.) and enforce `REQUEST_LIMITS` (`120` title / `2000` description).
- **Client-side duplicate protection:** Forms use a ref-based submission lock and drawers/dialogs disable dismissal while mutations are pending (server-side checks remain authoritative; client locks do not provide distributed idempotency across network retries).
- **Unsaved changes guard:** Closing `CreateRequestDrawer` or `EditRequestDrawer` while dirty prompts for confirmation before discarding entered values.
- **Cache synchronization:** `useCreateRequest`, `useUpdateDraftRequest`, `useSubmitRequest`, and `useCancelRequest` invalidate request lists, request details, and `dashboardQueryKeys.scope(workspace, userId)` so dashboard stats, sidebar counts, and activity stay consistent.
- **SQLite search note:** Search matches title and description via Prisma `contains` (ASCII case-insensitive on SQLite).

## UI Components (`src/features/requests/components/`)

- `creator-workspace.tsx` — URL-synchronized (`?status=`, `?search=`, `?sortBy=`, `?sortOrder=`, `?page=`, `?pageSize=`) Creator orchestrator.
- `request-status-tabs.tsx` — Status filter tabs reusing `useDashboardSummary()` counts.
- `request-toolbar.tsx` — Debounced search, allowlisted sorting, page size (`10 | 20 | 50`), Table/Grid toggle persisted in `localStorage` (`requestflow-requests-view`), refresh.
- `request-table.tsx` & `request-grid.tsx` — Semantic table (scoped horizontal scroll) and responsive card grid sharing the exact same query data (zero duplicate API calls on view switch).
- `create-request-drawer.tsx` & `edit-request-drawer.tsx` — Responsive right-side `Sheet` drawers reusing `CreateRequestForm` with unsaved-changes warnings.
- `request-details-view.tsx` — Two-column details view with copy-ID button, plain-text description rendering, metadata, `WorkflowStepper`, and `WorkflowTimeline`.
- `request-empty-state.tsx` & `request-list-skeleton.tsx` — Context-specific empty states and layout-matched loading skeletons.
