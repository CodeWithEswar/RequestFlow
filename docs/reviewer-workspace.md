# RequestFlow Reviewer Workspace

## Overview

Phase 11 completes the primary Creator–Reviewer lifecycle with a secure, database-backed **Reviewer Workspace** across `/review`, `/review/[id]` (Review Studio), and `/review/history` (Decision History).

## Creator–Reviewer Sequence

```mermaid
sequenceDiagram
  participant C as Creator
  participant API as REST API / Workflow Engine
  participant DB as Prisma + SQLite
  participant R as Reviewer

  C->>API: POST /api/requests (Draft)
  API->>DB: Atomic create + Draft event
  C->>API: POST /api/requests/[id]/submit
  API->>DB: Conditional Draft->Submitted + event
  R->>API: GET /api/review/queue?status=Submitted
  API-->>R: Authorized queue (private drafts excluded)
  R->>API: POST /api/requests/[id]/approve (or /reject)
  API->>DB: Atomic Submitted->Approved/Rejected + event
  Note over API,DB: Competing decision returns 409 CONFLICT
  C->>API: Refetch /api/requests/[id]
  API-->>C: Authoritative final status + history
```

## Key Routes

| Route | Purpose | Access |
| --- | --- | --- |
| `/review` | **Review center** (4 KPI cards separating global vs personal decisions, status tabs defaulting to `Pending review`, debounced search across title/ID/creator, allowlisted sort, desktop table + mobile stacked rows, server pagination) | Reviewer (`<AccessDenied />` for Creators) |
| `/review/[id]` | **Review Studio** (two-column layout, read-only description, Creator card, `WorkflowStepper`, `WorkflowTimeline`, authoritative `Approve`/`Reject` decision panel, conflict recovery, completion banner with **Review next pending**) | Reviewer (authorized visible scope; `404` when hidden) |
| `/review/history` | **Decision history** (`All decisions` / `My decisions`, outcome filters, search, turnaround duration, pagination) derived strictly from `WorkflowEvent` records | Reviewer (`<AccessDenied />` for Creators) |

## API Endpoints

- `GET /api/review/queue` — Reviewer-only enriched queue query (`status`, `search`, `sort`, `page`, `pageSize`) returning `creatorName`, authoritative `submittedAt`, `waitingMs`, `decidedAt`, `processingTimeMs`, and `nextPendingId`. Single bounded Prisma query (zero N+1).
- `GET /api/review/history` — Reviewer-only decision audit query (`scope: all|mine`, `decision: Approved|Rejected`, `search`, `page`, `pageSize`) with valid turnaround durations.
- Reuses existing `POST /api/requests/[id]/approve` and `POST /api/requests/[id]/reject` (CSRF-checked, atomic conditional transitions, `409 CONFLICT` on competing/stale decisions).

## Concurrency & Synchronization Notes

- **Optimistic UI avoided for terminal decisions:** Buttons stay disabled while pending and UI transitions only after server confirmation.
- **Cross-session sync:** TanStack Query invalidates `requestQueryKeys`, `dashboardQueryKeys`, and `reviewQueryKeys` within the acting browser immediately. Separate browser sessions (e.g., Creator checking a Reviewer's decision) reflect the authoritative state on window focus refetch, manual refresh, or navigation — no WebSocket/Realtime claim is made for SQLite.
- **Private drafts:** Excluded at the database query level via `buildRequestVisibilityWhere(user)`.
- **Decision policy:** `Approved`, `Rejected`, and `Cancelled` are terminal states; no bulk decisions, decision reversal, or permanent deletion exist.
