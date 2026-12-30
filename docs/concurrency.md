# RequestFlow Concurrency & Transaction Integrity

## Atomic Conditional Updates

Every state transition (`submit`, `approve`, `reject`, `cancel`) and draft edit executes an atomic SQLite conditional update scoped to the expected state inside a transaction:

- **Status transitions (`executeTransition`):** `updateMany({ where: { id, status: expectedStatus } })` paired with `workflowEvent.create(...)` in the same Prisma transaction. If `count === 0`, throws `409 CONFLICT` with zero event inserted. If event creation fails, the transaction rolls back the status change completely.
- **Draft editing (`conditionalUpdateDraftRequest`):** `updateMany({ where: { id, createdBy: ownerId, status: "Draft" } })`. A stale draft edit cannot overwrite a concurrent submission or cancellation (`409 CONFLICT`).

## Tested Race Conditions
- Duplicate submit / approve / reject / cancel → exactly **1** winner, **1** `WorkflowEvent`, loser gets `409 CONFLICT`.
- Concurrent `Approve` vs `Reject` across two Reviewers → exactly **1** winner.
- Concurrent `Draft edit` vs `Submit` → submission never overwritten by stale edit.
- Cross-workspace identical request IDs → completely isolated separate SQLite databases.

## Idempotency Note
Client-side ref submission locks prevent accidental double-clicks. Distributed idempotency keys across network retries are intentionally out of scope for this SQLite assessment and documented transparently rather than overstated.
