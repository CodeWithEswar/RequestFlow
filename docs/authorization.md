# RequestFlow Authorization (RBAC) Architecture

## Authentication vs. Authorization

- **Authentication (Phase 04)** verifies *who* the user is (Supabase Google OAuth or isolated local demo session).
- **Authorization (Phase 05)** determines *what* that authenticated user is allowed to access or perform, using the authoritative role stored in Prisma/SQLite.
- **Workflow Validation (Phase 06)** determines *whether* a requested status transition is valid for the request's current status.

Both Supabase-authenticated users and local demonstration users flow through the exact same authorization policies.

## Authorization Decision Flow

```mermaid
flowchart TD
  A["Incoming request"] --> B{"Verified session?"}
  B -- No --> C["401 UNAUTHORIZED"]
  B -- Yes --> D{"Role permits operation?"}
  D -- No --> E["403 FORBIDDEN"]
  D -- Yes --> F{"Resource visible / owned?"}
  F -- No --> G["404 NOT_FOUND (hide existence)"]
  F -- Yes --> H["Workflow validation (Phase 06)"]
  H --> I["Authorized service & repository"]
```

## Role Permission Matrix (`src/constants/permissions.ts`)

| Permission | Creator | Reviewer |
| --- | :---: | :---: |
| `dashboard:view` | Yes | Yes |
| `request:create` | Yes | No |
| `request:read:own` | Yes | No |
| `request:read:reviewable` | No | Yes |
| `request:submit` | Yes *(own)* | No |
| `request:cancel` | Yes *(own)* | No |
| `request:approve` | No | Yes *(reviewable)* |
| `request:reject` | No | Yes *(reviewable)* |
| `workflow:history:read` | Yes *(own)* | Yes *(reviewable)* |
| Delete requests | No | No |
| Change own role | No | No |

Unknown roles and unknown permissions are **denied by default**.

## Ownership & Visibility Policies

### Creator Ownership
A Creator may read, submit, cancel, or inspect workflow history **only** when `request.createdBy === user.id` (the authoritative local Prisma User ID — never email, `authUserId`, or client-supplied values).

### Reviewer Visibility (`src/server/authorization/request-visibility.ts`)
- `Submitted`, `Approved`, `Rejected`: **visible**.
- `Draft`: **hidden**.
- `Cancelled`: **visible only** when `WorkflowEvent` history explicitly proves the request previously transitioned to or from `Submitted`.
- `Cancelled` directly from `Draft`, or `Cancelled` with missing/ambiguous history: **hidden** (fail closed).

### Workflow History Visibility
Workflow events are exposed **only** when the authenticated user is authorized to read the parent request (`buildWorkflowHistoryVisibilityWhere`).

## Server Guards & HTTP Error Semantics

Implemented in `src/server/authorization/guards.ts`:

- `requireAuthenticatedUser()` → `401 UNAUTHORIZED`
- `requireRole(allowedRoles)` → `403 FORBIDDEN`
- `requirePermission(permission)` → `403 FORBIDDEN`
- `requireRequestAccess(requestId)` → `404 NOT_FOUND` (both missing and inaccessible private resources, preventing enumeration / IDOR)
- `requireRequestOwnership(requestId)` → `403 FORBIDDEN` (wrong role) or `404 NOT_FOUND` (missing or owned by another Creator)
- `checkPageAccess(allowedRoles)` → redirects guests to `/login`; returns `{ allowed: false, user }` so role-gated pages render `<AccessDenied />` cleanly.

## Database-Level Visibility Scoping

Repositories (`request.repository.ts`, `workflow-event.repository.ts`) accept trusted Prisma `where` scopes built by `buildRequestVisibilityWhere(user)` and `buildWorkflowHistoryVisibilityWhere(user, requestId)`. Filtering, search, pagination, counts, and status summaries all execute directly inside SQLite so unauthorized records are never retrieved or counted.

## Client-Side Utilities (Presentation Only)

- `src/lib/permissions.ts` — pure role checks shared cleanly between server and client.
- `src/features/authorization/hooks/use-permissions.ts` — `useRole`, `usePermissions`, `useCan` backed by the existing `useCurrentUser` TanStack Query cache (zero duplicate calls, deny-by-default while loading).
- `src/features/authorization/components/permission-gate.tsx` — hides unauthorized UI without flashing privileged controls.
- Shared UI: `RoleBadge`, `CapabilityList`, `AccessDenied` under `src/components/shared/`.

> **Security invariant:** Client-side permission utilities are strictly for UI presentation. Every protected server route and mutation must independently enforce server-side authorization.

## Assumptions & Phase Boundaries

- Reviewer historical visibility for `Cancelled` requests (visible only if previously submitted) is an application-level security policy to verify against the final assessment spec.
- Terminal-state cancellation eligibility (`Rejected → Cancelled`) belongs to **Phase 06** alongside the centralized status transition engine.
- Production request mutation APIs belong to **Phase 07**.
- Centralized workflow transition validation and lifecycle services are implemented in [docs/workflow-engine.md](workflow-engine.md).
- Role-based navigation registry and protected route guard map are documented in [docs/navigation.md](navigation.md).
