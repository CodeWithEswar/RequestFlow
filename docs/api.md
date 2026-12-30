# RequestFlow REST API Reference

All protected API endpoints execute on the **Node.js runtime**, return `Cache-Control: no-store, private`, enforce verified authentication + workspace isolation + RBAC + centralized workflow validation, and share the standard `ApiResponse<T>` envelope:

```json
{ "success": true, "data": {} }
```

```json
{
  "success": false,
  "error": {
    "code": "INVALID_TRANSITION",
    "message": "This request cannot be approved in its current status.",
    "details": {}
  }
}
```

## Endpoints

### Request Management

| Method | Path | Auth & Role | Description |
| --- | --- | --- | --- |
| `POST` | `/api/requests` | Creator (CSRF checked) | Create a `Draft` request (`201`, `Location` header) |
| `GET` | `/api/requests` | Creator (own) / Reviewer (reviewable) | Paginated, searchable, filterable, sortable list |
| `GET` | `/api/requests/[id]` | Visible owner / Reviewer | Request detail with sanitized `creator` and `eligibleActions` (`404` if hidden/missing) |
| `PATCH` | `/api/requests/[id]` | Creator (owner, CSRF checked) | Atomically update `title` / `description` on owned `Draft` request (`409` if no longer `Draft`) |
| `POST` | `/api/requests/[id]/submit` | Creator (owner, CSRF checked) | Transition `Draft → Submitted` |
| `POST` | `/api/requests/[id]/approve` | Reviewer (visible, CSRF checked) | Transition `Submitted → Approved` |
| `POST` | `/api/requests/[id]/reject` | Reviewer (visible, CSRF checked) | Transition `Submitted → Rejected` |
| `POST` | `/api/requests/[id]/cancel` | Creator (owner, CSRF checked) | Transition `Draft/Submitted → Cancelled` |
| `GET` | `/api/requests/[id]/history` | Authorized parent reader | Chronological workflow event history with sanitized actors |
| `GET` | `/api/requests/[id]/actions` | Authorized parent reader | Currently eligible workflow actions |

### Dashboard & Application Services

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/review/queue` | Reviewer | Enriched authorized review queue (`status`, `search`, `sort`, `page`, `pageSize`) with creator name & waiting duration |
| `GET` | `/api/review/history` | Reviewer | Authorized decision event history (`scope: all\|mine`, `decision`, `search`, `page`, `pageSize`) |
| `GET` | `/api/dashboard/summary` | Authenticated | Role-aware counts (`Reviewer` separates global visible counts from `myDecisions`) |
| `GET` | `/api/dashboard/analytics` | Authenticated | Event-driven workflow analytics (`range`, optional `from`/`to`; see [docs/analytics.md](analytics.md)) |
| `GET` | `/api/dashboard/activity` | Authenticated | Recent authorized workflow events (`limit` 1..50, default 10) |
| `GET` | `/api/auth/me` | Authenticated | Sanitized `AuthenticatedUser` (`401` if unauthenticated) |
| `POST` | `/api/auth/logout` | CSRF checked | Ends current session (`GET` returns `405`) |
| `POST` | `/api/auth/demo` | Local Workspace only, CSRF checked | Local demo login (`{ "account": "creator" \| "reviewer" }`) |
| `GET` | `/api/workspace` | Public | Server workspace availability & current preference |
| `POST` | `/api/workspace` | CSRF checked | Validates & stores `rf_workspace` preference cookie |
| `POST` | `/api/workspace/switch` | CSRF checked | Ends current session, updates preference, returns login route |
| `GET` | `/auth/callback` | Cloud OAuth PKCE | Exchanges Supabase code, syncs user to `cloudPrisma` |
| `GET` | `/api/health` | Public | Health check |

## Query Parameters (`GET /api/requests`)

| Param | Allowed Values | Default |
| --- | --- | --- |
| `page` | integer `1..10000` | `1` |
| `pageSize` | integer `1..100` | `20` |
| `search` | string (max 100 chars, matches title/description) | — |
| `status` | `Draft \| Submitted \| Approved \| Rejected \| Cancelled` | — |
| `sortBy` | `createdAt \| updatedAt \| title` | `createdAt` |
| `sortOrder` | `asc \| desc` | `desc` |

> **SQLite search note:** Prisma's `contains` on SQLite uses SQLite `LIKE`, which is case-insensitive for ASCII characters only.

## HTTP Status Codes

- `200` OK / `201` Created
- `400` Validation error (malformed JSON, unknown fields, invalid query/route ID, oversized body > 64 KB)
- `401` Missing or invalid authentication
- `403` Forbidden role or invalid CSRF origin
- `404` Missing or inaccessible private resource (prevents IDOR enumeration)
- `409` Invalid workflow transition or concurrent state conflict
- `415` Unsupported `Content-Type` (expects `application/json`)
- `500` Unexpected server error / `503` Temporary database unavailability

See also: [openapi.yaml](openapi.yaml) and [api-testing.md](api-testing.md).
