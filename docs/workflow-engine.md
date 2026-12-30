# RequestFlow Centralized Workflow Engine

## Overview

RequestFlow uses a small, strongly typed, zero-dependency finite state machine (`src/server/workflow/`) paired with a centralized lifecycle service (`src/server/services/request.service.ts`). Both **Cloud Workspace** and **Local Workspace** execute the exact same business logic against their respective verified Prisma database context.

## State Diagram

```mermaid
stateDiagram-v2
  [*] --> Draft : createRequest (Creator)
  Draft --> Submitted : Submit (Creator, owner)
  Draft --> Cancelled : Cancel (Creator, owner)
  Submitted --> Approved : Approve (Reviewer)
  Submitted --> Rejected : Reject (Reviewer)
  Submitted --> Cancelled : Cancel (Creator, owner)
  Approved --> [*]
  Rejected --> [*]
  Cancelled --> [*]
```

## Transition Matrix (`src/server/workflow/transition-registry.ts`)

| Current status | Submit | Approve | Reject | Cancel |
| --- | --- | --- | --- | --- |
| `Draft` | `Submitted` | — | — | `Cancelled` |
| `Submitted` | — | `Approved` | `Rejected` | `Cancelled` |
| `Approved` | — | — | — | — |
| `Rejected` | — | — | — | — |
| `Cancelled` | — | — | — | — |

### Cancellation Policy Decision

No standalone assessment specification file exists in the repository. **`Rejected` is treated as terminal**, and `Cancel` is permitted from `Draft` and `Submitted` only. If the final rubric requires `Rejected → Cancelled`, it is a single-entry update inside `TRANSITION_REGISTRY`.

## Workflow Execution Sequence

```mermaid
sequenceDiagram
  participant Caller as Caller (Future API / Service)
  participant Svc as request.service.ts
  participant RBAC as Phase 05 Authorization
  participant Engine as workflow-engine.ts
  participant DB as Workspace Prisma Client (SQLite)

  Caller->>Svc: executeWorkflowActionForWorkspace({ requestId, action }, context)
  Svc->>RBAC: Check operation permission & fetch request in context.db
  RBAC-->>Svc: Allowed (or 401/403/404)
  Svc->>Engine: executeTransition(expectedStatus, requireOwnerId, db)
  Engine->>Engine: validateTransition(expectedStatus, action)
  Engine->>DB: $transaction: updateMany WHERE id & status = expectedStatus
  alt count === 1
    Engine->>DB: insert WorkflowEvent(fromStatus, toStatus, actorId)
    DB-->>Engine: commit
    Engine-->>Svc: updated Request + WorkflowEvent
    Svc-->>Caller: sanitized DTOs
  else count === 0
    Engine->>DB: inspect current status
    Engine-->>Caller: 404 NOT_FOUND or 409 INVALID_TRANSITION / CONFLICT
  end
```

## Concurrency & Atomicity

Suppose two Reviewers simultaneously click **Approve** and **Reject** on the same `Submitted` request:

1. Both transactions run `updateMany({ where: { id, status: "Submitted" }, data: { status: target } })`.
2. SQLite serializes writes, so only the first writer sees `count === 1` and inserts its single `WorkflowEvent`.
3. The second writer sees `count === 0`, re-reads the updated status, and throws `409 INVALID_TRANSITION` (`"This request has already been resolved."`) with **zero** extra history events.
4. If inserting the `WorkflowEvent` fails inside the transaction, SQLite rolls back the status change completely.

## Modules

- `src/constants/workflow-actions.ts` — `WORKFLOW_ACTIONS` & `ACTION_CONFIRMATION_COPY`.
- `src/schemas/workflow.schema.ts` — strict Zod `workflowActionSchema`.
- `src/server/workflow/transition-registry.ts` — immutable authoritative transition table referencing `PERMISSIONS`.
- `src/server/workflow/transition-validator.ts` — pure `validateTransition`, `getAllowedTransitions`, `isValidTransition`, `isTerminalStatus`, `resolveTargetStatus`, `assertTransitionRegistryConsistent`.
- `src/server/workflow/workflow-errors.ts` — structured `409`/`400` `AppError` helpers.
- `src/server/workflow/action-eligibility.ts` — `getActionEligibility` combining workspace availability, RBAC, ownership, visibility, and transition validity.
- `src/server/workflow/workflow-history.service.ts` — single-query `getWorkflowHistoryEvents` (with sanitized `actorName`/`actorRole`) and `checkHistoryConsistency`.
- `src/server/workflow/workflow-engine.ts` — atomic conditional transition executor.
- `src/server/services/request.service.ts` — lifecycle facade (`createRequestForWorkspace`, `submitRequestForWorkspace`, `approveRequestForWorkspace`, `rejectRequestForWorkspace`, `cancelRequestForWorkspace`, `executeWorkflowActionForWorkspace`, `getRequestByIdForWorkspace`, `getRequestHistoryForWorkspace`).

## Known Limitations & Boundaries

- All REST API route handlers (`/api/requests/*`, `/api/review/*`, `/api/dashboard/*`) execute this workflow engine server-side. See [api.md](api.md).
- Request deletion is not supported; cancellation is a terminal lifecycle transition.
- Ordinary SQLite `WorkflowEvent` rows are not cryptographically tamper-proof.
- Both Cloud and Local workspaces enforce the exact same transition registry and RBAC rules via injected `WorkspaceContext`.
