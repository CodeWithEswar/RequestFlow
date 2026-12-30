# RequestFlow Database Architecture

## Overview

RequestFlow uses **Prisma ORM 6** (`6.19.3`) with a local **SQLite** database (`DATABASE_URL="file:./requestflow.db"`, resolving to `prisma/requestflow.db` relative to `prisma/schema.prisma`).

### Why SQLite + Prisma 6?

- **Zero external infrastructure:** Recruiters and developers can clone, install, migrate, and seed locally with no external database server.
- **Real relational semantics:** Enforces foreign keys, unique constraints, composite indexes, and atomic transactions.
- **Type-safe data access:** Prisma generates TypeScript client types matching the schema and committed migration history.
- **Consistent setup:** Prisma 6 preserves conventional schema-based SQLite configuration without requiring an extra config file.

All database access is isolated on the server inside `src/server/database/`, `src/server/repositories/`, and `src/server/mappers/` (all guarded by `import "server-only"`). Client components never import Prisma runtime modules and consume serialized JSON DTO types from `src/types/`.

### Dual Database Providers (Phase 15-R2)

- **Cloud Workspace (`getCloudPrisma()`)**: `src/server/database/cloud-prisma.ts` using **`src/generated/prisma-cloud`** (`prisma/cloud/schema.prisma`, **Supabase PostgreSQL**, `CLOUD_DATABASE_URL` / `CLOUD_DIRECT_URL`). Lazy-initialized — never connects during Local-only operations and never falls back to SQLite.
- **Local Workspace (`getLocalPrisma()`)**: `src/server/database/local-prisma.ts` using **`src/generated/prisma-local`** (`prisma/local/schema.prisma`, **SQLite**, `LOCAL_DATABASE_URL`, default `prisma/requestflow-demo.db`).
- **RLS Hardening**: Run `prisma/cloud/supabase-rls.sql` in Supabase SQL Editor after deploying Cloud migrations to enable RLS with zero permissive policies and revoke `anon`/`authenticated` Data API access.
- **Live Diagnostics**: `src/server/database/diagnostics.ts` & protected `GET /api/system/status` run real `SELECT 1`, table checks, and Supabase Auth health probes without exposing credentials or hostnames.
- Selected strictly via `getDatabaseForWorkspace(workspace)` (`src/server/database/database-resolver.ts`) — zero runtime mutation of `process.env.DATABASE_URL` and zero cross-database queries. See [docs/workspaces.md](workspaces.md).

## Entity Relationship Diagram

```mermaid
erDiagram
  User ||--o{ Request : "creates (createdBy)"
  User ||--o{ WorkflowEvent : "performs (actorId)"
  User ||--o{ DemoSession : "owns (userId)"
  Request ||--o{ WorkflowEvent : "records (requestId)"

  User {
    string id PK "cuid()"
    string authUserId UK "nullable, Supabase auth UID"
    string name
    string email UK "unique"
    string avatarUrl "nullable"
    UserRole role "Creator | Reviewer"
    AuthSource authSource "supabase | demo"
    datetime createdAt "default now()"
    datetime updatedAt "auto-updated"
  }

  DemoSession {
    string id PK "cuid()"
    string tokenHash UK "SHA-256 hash of opaque cookie"
    string userId FK "-> User.id (onDelete Cascade)"
    datetime expiresAt
    datetime createdAt "default now()"
  }

  Request {
    string id PK "cuid()"
    string title "max 120 via Zod"
    string description "max 2000 via Zod"
    RequestStatus status "default Draft"
    string createdBy FK "-> User.id (onDelete Restrict)"
    datetime createdAt "default now()"
    datetime updatedAt "auto-updated"
  }

  WorkflowEvent {
    string id PK "cuid()"
    string requestId FK "-> Request.id (onDelete Restrict)"
    string actorId FK "-> User.id (onDelete Restrict)"
    RequestStatus fromStatus "nullable (initial creation)"
    RequestStatus toStatus
    datetime occurredAt "default now()"
  }
```

## Enums

Enum members intentionally match the TypeScript constants in `src/constants/roles.ts` and `src/constants/request-status.ts` verbatim so no value translation is needed across layers.

- **`UserRole`**: `Creator`, `Reviewer`
- **`AuthSource`**: `supabase`, `demo`
- **`RequestStatus`**: `Draft`, `Submitted`, `Approved`, `Rejected`, `Cancelled`

> **SQLite note:** SQLite does not have native `ENUM` column types. Prisma maps schema enums to `TEXT` columns and validates values at the Prisma Client / TypeScript layer. Incoming payloads must still be validated at runtime with Zod before reaching Prisma.

## Models

### `User`

Stores application users, their authentication provenance, and their server-controlled role.

| Field | Type | Constraints / Defaults | Purpose |
| --- | --- | --- | --- |
| `id` | `String` | `@id`, `@default(cuid())` | Unique URL-safe primary key |
| `authUserId` | `String?` | `@unique`, nullable | Verified Supabase Auth user ID (null for local demo users) |
| `name` | `String` | Required | User display name |
| `email` | `String` | `@unique` | Unique account identifier |
| `avatarUrl` | `String?` | Nullable | Optional profile avatar URL (e.g. Google avatar) |
| `role` | `UserRole` | Required | Authorization role (`Creator` or `Reviewer`) |
| `authSource` | `AuthSource` | `@default(supabase)` | Identity provider provenance (`supabase` or `demo`) |
| `createdAt` | `DateTime` | `@default(now())` | Record creation timestamp (UTC) |
| `updatedAt` | `DateTime` | `@updatedAt` | Automatically updated on modification |

### `DemoSession`

Stores hashed opaque sessions for isolated Local Workspace demonstration mode (`prisma/requestflow-demo.db`). Raw session tokens are never stored in SQLite.

| Field | Type | Constraints / Defaults | Purpose |
| --- | --- | --- | --- |
| `id` | `String` | `@id`, `@default(cuid())` | Unique session record ID |
| `tokenHash` | `String` | `@unique` | SHA-256 hash of the `rf_demo_session` cookie token |
| `userId` | `String` | FK → `User.id` (`onDelete: Cascade`) | Linked demo user identity |
| `expiresAt` | `DateTime` | Required | Session expiration timestamp (UTC) |
| `createdAt` | `DateTime` | `@default(now())` | Session creation timestamp (UTC) |

### `Request`

Stores core approval requests, ownership, and current workflow status.

| Field | Type | Constraints / Defaults | Purpose |
| --- | --- | --- | --- |
| `id` | `String` | `@id`, `@default(cuid())` | Unique URL-safe primary key |
| `title` | `String` | Required (`1..120` chars via Zod) | Short descriptive request title |
| `description` | `String` | Required (`1..2000` chars via Zod) | Detailed request justification |
| `status` | `RequestStatus` | `@default(Draft)` | Current workflow state |
| `createdBy` | `String` | Foreign key → `User.id` | Request owner / creator |
| `createdAt` | `DateTime` | `@default(now())` | Record creation timestamp (UTC) |
| `updatedAt` | `DateTime` | `@updatedAt` | Automatically updated on modification |

### `WorkflowEvent` (Optional Audit History)

Records chronological status transitions for each request and backs the existing `WorkflowTimeline` component.

| Field | Type | Constraints / Defaults | Purpose |
| --- | --- | --- | --- |
| `id` | `String` | `@id`, `@default(cuid())` | Unique event primary key |
| `requestId` | `String` | Foreign key → `Request.id` | Associated request |
| `actorId` | `String` | Foreign key → `User.id` | User who performed the transition |
| `fromStatus` | `RequestStatus?` | Nullable | Previous status (`null` on initial creation) |
| `toStatus` | `RequestStatus` | Required | Resulting status after the action |
| `occurredAt` | `DateTime` | `@default(now())` | Event timestamp (UTC) |

## Relationship Cardinality & Referential Integrity

- `User` **1 : N** `Request` (`createdBy → User.id`) — `onDelete: Restrict`, `onUpdate: Cascade`
- `User` **1 : N** `WorkflowEvent` (`actorId → User.id`) — `onDelete: Restrict`, `onUpdate: Cascade`
- `Request` **1 : N** `WorkflowEvent` (`requestId → Request.id`) — `onDelete: Restrict`, `onUpdate: Cascade`

`Restrict` prevents deleting users who own requests or deleting requests/users referenced by historical workflow events. Requests should be transitioned to `Cancelled` rather than hard-deleted.

## Indexing Strategy

SQLite does **not** automatically index foreign-key columns, so indexes are chosen explicitly around expected query patterns:

| Model | Index | Query Pattern |
| --- | --- | --- |
| `User` | `email` (`@unique`) | Email lookup and uniqueness enforcement |
| `Request` | `(createdBy, createdAt DESC)` | Creator workspace: user's requests newest-first |
| `Request` | `(status, createdAt DESC)` | Reviewer workspace: status filtering (e.g. `Submitted`) newest-first |
| `Request` | `(createdAt DESC)` | Global request listing / dashboard newest-first |
| `WorkflowEvent` | `(requestId, occurredAt ASC)` | Request detail activity history (matches `WorkflowTimeline`) |
| `WorkflowEvent` | `(actorId, occurredAt DESC)` | Actor activity lookup and FK index on `actorId` |

## Repository Layer (`src/server/repositories/`)

Repositories handle strictly data access (no authentication, no authorization, no workflow transition validation, no HTTP response formatting):

- **`user.repository.ts`**: `findUserById`, `findUserByEmail` (normalizes trim/lowercase), `findUsersByRole`.
- **`request.repository.ts`**: `createRequest` (always `Draft`), `findRequestById`, `findRequestByIdWithHistory`, `findRequestsByCreator`, `findRequestsByStatus`, `listRequests`, `countRequests`, `getRequestStatusSummary`, `conditionalUpdateRequestStatus`.
- **`workflow-event.repository.ts`**: `appendWorkflowEvent`, `findWorkflowEventsByRequestId`, `countWorkflowEventsByRequestId`.
- **`request-persistence.ts`**: atomic transaction primitives `createRequestWithInitialEvent` and `transitionRequestStatusWithEvent`.

All repository functions accept an optional `client: DbClient = prisma` (`PrismaClient | Prisma.TransactionClient`) so operations compose cleanly inside transactions.

### Domain Mappers (`src/server/mappers/`)

- **`user.mapper.ts`**: `toDomainUser`, `toSerializedUser`
- **`request.mapper.ts`**: `toDomainRequest`, `toSerializedRequest`
- **`workflow-event.mapper.ts`**: `toDomainWorkflowEvent`, `toSerializedWorkflowEvent`

Mappers explicitly select safe fields and convert `Date` instances to ISO 8601 strings before leaving the server boundary.

## Transactions & Concurrency Handling

1. **Atomic request creation (`createRequestWithInitialEvent`)**: Creates the `Request` (`Draft`) and its initial `WorkflowEvent` (`fromStatus: null`, `toStatus: Draft`) inside a single `prisma.$transaction`. If event creation fails, the request creation rolls back.
2. **Optimistic status transition (`transitionRequestStatusWithEvent`)**:
   - Executes `updateMany({ where: { id, status: expectedStatus }, data: { status: newStatus } })` inside a transaction.
   - If `count === 0`, distinguishes `{ status: "not_found" }` from `{ status: "conflict", currentStatus }`.
   - If `count === 1`, fetches the updated request and appends the `WorkflowEvent` in the same transaction. If event insertion fails, the status update rolls back.
   - Under concurrent competing updates, only one update matches `expectedStatus`; the other returns `{ status: "conflict" }` with no duplicate event.
   - **Important boundary:** This is a persistence primitive only. Role authorization (Phase 05) and centralized transition validation (Phase 06) must run before calling it.
3. **Database error translation (`src/server/database/database-error.ts`)**: Maps `P2002` (unique), `P2003` (FK), `P2025` (not found), `P2034`/`P1008` (write conflict/timeout), and init/panic errors to structured `AppError` instances without leaking raw Prisma errors or SQL. Unexpected errors are rethrown unchanged.

## Database Commands

| Command | Purpose |
| --- | --- |
| `npm run db:generate` | Generates Prisma Client from `prisma/schema.prisma` |
| `npm run db:validate` | Validates `prisma/schema.prisma` |
| `npm run db:format` | Formats `prisma/schema.prisma` |
| `npm run db:migrate` | Creates and applies development migrations (`prisma migrate dev`) |
| `npm run db:deploy` | Applies committed migrations non-destructively (`prisma migrate deploy`) |
| `npm run db:seed` | Runs the idempotent TypeScript seed (`tsx prisma/seed.ts`) |
| `npm run db:setup` | Non-destructive fresh-clone setup (`generate && migrate deploy && seed`) |
| `npm run db:studio` | Opens Prisma Studio to visually inspect models and relationships |
| `npm run db:reset` | **Destructive** reset of the database and migration replay (do not run without explicit permission) |

## Setup, Migrations, Seeding & Prisma Studio

### Fresh clone setup

```bash
cp .env.example .env
npm install
npm run db:setup
```

### Seed data (`prisma/seed.ts`)

Uses stable IDs and transaction-scoped idempotent checks (never overwrites edited demo rows or deletes non-seed records):

- **Users (2):** `Demo Creator` (`creator@example.com`, `Creator`), `Demo Reviewer` (`reviewer@example.com`, `Reviewer`).
- **Requests (5):** one for each status (`Draft`, `Submitted`, `Approved`, `Rejected`, `Cancelled`).
- **WorkflowEvents (12):** internally consistent transition history matching actors and timestamps.

### Visual inspection

```bash
npm run db:studio
```

## Automated Testing

Integration tests use **Vitest** (`vitest@3`) with an isolated temporary SQLite file created per test case in `os.tmpdir()` (`tests/helpers/test-db.ts`), applying the committed migration history via `prisma migrate deploy` and cleaning up all SQLite artifacts afterwards. Never runs against `prisma/requestflow.db`.

```bash
npm test
npm run test:watch
```

`vitest.config.ts` aliases `server-only` to a test-only empty stub (`tests/mocks/server-only.ts`) without weakening Next.js production boundaries.

## Known Limitations & Boundaries

- **SQLite write concurrency:** SQLite allows a single writer at a time. Short interactive transactions and optimistic `updateMany` guards handle single-node assessment traffic reliably, but high-concurrency multi-instance deployments require PostgreSQL.
- **No native SQLite enums / varchar bounds:** Runtime validation via Zod (`REQUEST_LIMITS`, `createRequestSchema`) and Prisma Client typing remain essential.
- **Storage durability:** SQLite requires a persistent writable filesystem and is not durable on ephemeral serverless runtimes. See [deployment.md](deployment.md).
- **Terminal cancellation policy:** `Rejected` is treated as a terminal state; `Cancel` is permitted from `Draft` and `Submitted` only. See [workflow-engine.md](workflow-engine.md).
- **Audit history optionality:** `WorkflowEvent` is an optional enhancement beyond the core assessment entities.
