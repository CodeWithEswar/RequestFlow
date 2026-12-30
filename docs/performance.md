# RequestFlow Performance Report (Phase 13)

## Actual SQLite `EXPLAIN QUERY PLAN` Measurements

Measured on an isolated copy of `prisma/requestflow-demo.db` using Prisma Client:

| Query Pattern | Query Plan | Measured Time |
| --- | --- | --- |
| Creator requests (`createdBy = ? ORDER BY createdAt DESC`) | `SEARCH Request USING INDEX Request_createdBy_createdAt_idx (createdBy=?)` | `9.19ms` *(cold connection)* |
| Review queue (`status = 'Submitted' ORDER BY createdAt DESC`) | `SEARCH Request USING INDEX Request_status_createdAt_idx (status=?)` | `0.46ms` |
| Workflow history (`requestId = ? ORDER BY occurredAt ASC`) | `SEARCH WorkflowEvent USING INDEX WorkflowEvent_requestId_occurredAt_idx (requestId=?)` | `0.52ms` |
| Reviewer decisions (`actorId = ? ORDER BY occurredAt DESC`) | `SEARCH WorkflowEvent USING INDEX WorkflowEvent_actorId_occurredAt_idx (actorId=?)` | `0.33ms` |

Every core query hits its composite index with zero full-table scans.

## Frontend & Query Architecture Decisions
- **Server-side pagination & filtering:** Avoids fetching entire tables into browser memory.
- **Minimal projections:** Analytics and queue queries exclude `Request.description` where unused (zero N+1 calls).
- **Scoped TanStack Query cache:** Query keys include `["workspace", workspace, "user", userId, ...]`; `AbortSignal` cancels obsolete searches during rapid typing or filter switches.
- **No blind polling:** Updates happen via mutation invalidation, window-focus refetch, and manual refresh.
- **Reduced motion:** Recharts animations, drawer transitions, and skeletons honor `prefers-reduced-motion`.
- **Single mounted overlays:** One `CommandSearch` and one `MobileNavigation` instance per authenticated shell.

> **Note:** Micro-measurements above are local laboratory readings on seeded SQLite data, not production field Core Web Vitals.
