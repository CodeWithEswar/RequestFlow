# RequestFlow Analytics Formulas & API Contract

## Analytics Formulas (`src/features/dashboard/utils/analytics-calculations.ts`)

All formulas are pure, deterministic, and unit-tested (`tests/unit/dashboard/analytics-calculations.test.ts`):

| Metric | Formula | Edge Cases |
| --- | --- | --- |
| **Approval rate** | `approved / (approved + rejected) * 100` (1 decimal) | Returns `null` when denominator is `0`. Excludes `Cancelled`, `Draft`, and `Submitted`. |
| **Rejection rate** | `rejected / (approved + rejected) * 100` (1 decimal) | Returns `null` when denominator is `0`. Excludes `Cancelled`. |
| **Average decision time** | Mean of `decidedAt - submittedAt` (ms) across valid `Approved`/`Rejected` requests | Skips missing, unparseable, or negative durations; returns `null` when sample count is `0`. |
| **Pending request age** | `max(0, now - submittedAt)` (ms) for `Submitted` requests | Uses latest `Submitted` `WorkflowEvent.occurredAt` (marks `created_fallback` if missing). |
| **Period comparison** | `delta = current - previous`; `percentChange = (delta / previous) * 100` | Returns `percentChange: null` when `previous` is `null` or `0` (never `Infinity`). |
| **Activity series** | Grouped by actual `WorkflowEvent.occurredAt` (day / week / month UTC buckets) | Never infers historical submissions or decisions from current `Request.status`. |

## API Endpoint: `GET /api/dashboard/analytics`

- **Auth:** Required (`401` if unauthenticated). Strictly scoped to verified `WorkspaceContext`.
- **Cache-Control:** `no-store, private`.
- **Query parameters** (`dashboardAnalyticsQuerySchema`):
  - `range`: `"7d" | "30d" | "90d" | "all"` (default `"30d"`)
  - `from` / `to`: Optional paired `YYYY-MM-DD` custom range (`from <= to`, max 366 days)
- **Database efficiency:**
  - `buildRequestVisibilityWhere(user)` is applied **before** every aggregation.
  - Uses concurrent `Promise.all` Prisma `groupBy` and bounded `select` projections (never fetches `Request.description`).
  - Separates Reviewer `myDecisions` (`actorId === user.id`) from global visible `outcomes`.

### Response Shape (`DashboardAnalyticsResponse`)
- `scope`: `{ role, workspace }`
- `dateRange`: `{ key, label, start, end, previousStart, previousEnd, bucketInterval }`
- `currentTotals`: `{ total, byStatus }`
- `statusDistribution`: `{ total, items: [{ status, count, percentage }] }`
- `activitySeries`: `[{ date, label, created, submitted, approved, rejected, cancelled }]`
- `outcomes`: `{ approved, rejected, cancelled, decidedTotal, approvalRate, rejectionRate }`
- `myDecisions?`: `{ approved, rejected, total }` *(Reviewer only)*
- `processing`: `{ averageDecisionTimeMs, decisionSampleCount, pendingCount, oldestPendingAgeMs, oldestPendingRequestId, oldestPendingTitle }`
- `comparisons`: `{ created, submitted, decided } | null`
- `recentRequests`: up to 5 latest authorized requests (no descriptions)
- `pendingQueue`: up to 5 oldest `Submitted` requests *(Reviewer only)*
- `dataAvailability`: `{ hasAnyRequests, hasPeriodEvents, hasDecisionDurations, hasComparisons }`
- `generatedAt`: ISO timestamp
