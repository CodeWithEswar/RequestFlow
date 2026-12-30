# RequestFlow System Architecture

This document summarizes the implemented architecture of RequestFlow using diagrams generated directly from the codebase.

## 1. High-Level Architecture

```mermaid
flowchart TB
  subgraph Client["Browser Client (React 19 + Next.js App Router)"]
    UI["Pages, Shell & Drawers<br/>(shadcn/ui + Tailwind v4 + Motion)"]
    RQ["TanStack Query Cache<br/>(workspace & role scoped)"]
    ApiClient["Typed API Client<br/>(src/lib/api-client.ts)"]
    UI --> RQ --> ApiClient
  end

  subgraph Edge["Next.js Server Boundary (Node.js runtime)"]
    Proxy["src/proxy.ts<br/>(route & workspace gate)"]
    Routes["REST Route Handlers<br/>(src/app/api/**)"]
    Auth["Auth & Session Resolver<br/>(Supabase PKCE / Demo SHA-256)"]
    WS["Workspace Resolver<br/>(src/server/workspace/workspace-context.ts)"]
    RBAC["Centralized RBAC & Ownership<br/>(src/server/authorization/)"]
    Svc["Domain Services<br/>(request, review, dashboard-analytics)"]
    WF["Centralized Workflow Engine<br/>(src/server/workflow/)"]
    Repo["Repositories & Mappers<br/>(src/server/repositories/)"]
  end

  subgraph Storage["Isolated Dual-Provider Persistence (Prisma 6)"]
    CloudDB[("Cloud PostgreSQL<br/>(Supabase · prisma-cloud)")]
    LocalDB[("Local Demo SQLite<br/>(prisma/requestflow-demo.db · prisma-local)")]
  end

  External["Supabase Auth<br/>(Google OAuth PKCE)"]

  ApiClient -->|HTTP JSON + HttpOnly Cookie| Routes
  UI -.->|Page requests| Proxy
  Routes --> Auth --> WS --> RBAC --> Svc --> WF --> Repo
  Auth <-->|getUser() verification| External
  Repo -->|getCloudPrisma()| CloudDB
  Repo -->|getLocalPrisma()| LocalDB
```

## 2. End-to-End Request Lifecycle (Sequence)

```mermaid
sequenceDiagram
  participant User as Browser UI
  participant API as Next.js Route Handler
  participant Auth as resolveWorkspaceContext()
  participant RBAC as Authorization Guard
  participant Engine as Workflow Engine
  participant DB as Workspace Prisma (SQLite)

  User->>API: POST /api/requests/[id]/approve (HttpOnly cookie + Origin)
  API->>API: Check Content-Type, 64 KB limit, CSRF Origin & strict Zod body
  API->>Auth: Verify session & resolve active workspace
  Auth-->>API: WorkspaceContext { user, workspace, db }
  API->>RBAC: Verify permission & resource visibility
  RBAC-->>API: Authorized (or 401/403/404)
  API->>Engine: executeTransition(id, expectedStatus: "Submitted", action: "approve")
  Engine->>DB: $transaction: updateMany WHERE id & status = "Submitted"
  alt count === 1
    Engine->>DB: insert WorkflowEvent(Submitted -> Approved, actorId)
    DB-->>Engine: commit
    Engine-->>API: Updated Request + WorkflowEvent
    API-->>User: 200 OK { success: true, data }
  else count === 0
    Engine->>DB: inspect current status
    Engine-->>API: 404 NOT_FOUND or 409 INVALID_TRANSITION
    API-->>User: Structured error envelope
  end
```

## 3. Dual Authentication & Session Architecture

```mermaid
flowchart LR
  Entry["/workspace"] -->|Cloud Workspace| CloudLogin["/login/cloud"]
  Entry -->|Local Workspace| LocalLogin["/login/local"]

  subgraph Cloud["Cloud Auth (Supabase Google OAuth)"]
    CloudLogin --> Google["Google OAuth Consent"]
    Google --> SupaCallback["Supabase /auth/v1/callback"]
    SupaCallback --> AppCallback["/auth/callback (PKCE exchange)"]
    AppCallback --> Sync["Sync User in Cloud PostgreSQL<br/>(default role: Creator)"]
    Sync --> CloudCookie["Supabase SSR HttpOnly Cookie"]
  end

  subgraph Local["Local Demo Auth (Loopback Only)"]
    LocalLogin --> Guard{"Fail-Closed Check<br/>Not hosted & loopback?"}
    Guard -->|Blocked| Deny["403 Forbidden"]
    Guard -->|Allowed| DemoPOST["POST /api/auth/demo<br/>{ account: creator | reviewer }"]
    DemoPOST --> Hash["SHA-256 hash opaque token<br/>store in DemoSession"]
    Hash --> DemoCookie["rf_demo_session HttpOnly Cookie"]
  end
```

## 4. Workspace Database Isolation

```mermaid
flowchart TB
  Req["Incoming Authenticated Request"] --> Cookie["Read rf_workspace preference cookie"]
  Cookie --> Check{"Server Availability Check<br/>(getWorkspaceConfig)"}
  Check -->|cloud enabled & Supabase session| CloudCtx["WorkspaceContext<br/>workspace = 'cloud'<br/>db = getCloudPrisma()"]
  Check -->|local enabled & loopback & DemoSession| LocalCtx["WorkspaceContext<br/>workspace = 'local'<br/>db = getLocalPrisma()"]
  Check -->|mismatch / disabled| Reject["401 / 403 Structured Error"]

  CloudCtx --> CloudFile[("Supabase PostgreSQL")]
  LocalCtx --> LocalFile[("prisma/requestflow-demo.db")]
```

Key guarantee: `getCloudPrisma()` (`src/generated/prisma-cloud`, PostgreSQL) and `getLocalPrisma()` (`src/generated/prisma-local`, SQLite) are completely separate generated Prisma Clients with separate migration histories. There is **no runtime mutation of `DATABASE_URL`**, **no silent fallback from Cloud to Local**, and **no Cloud-to-Local sync**.

## 5. Creator–Reviewer Collaboration Flow

```mermaid
flowchart LR
  subgraph Creator["Creator Workspace (/requests)"]
    C1["Create Draft"] --> C2["Edit Draft"]
    C2 --> C3["Submit Request"]
    C2 --> C4["Cancel Draft"]
    C3 --> C5["Cancel Submitted"]
  end

  subgraph Reviewer["Reviewer Workspace (/review)"]
    R1["Review Queue"] --> R2["Review Studio"]
    R2 --> R3["Approve Request"]
    R2 --> R4["Reject Request"]
    R3 --> R5["Decision History"]
    R4 --> R5
  end

  C3 -->|Status: Submitted| R1
  R3 -->|Status: Approved| Creator
  R4 -->|Status: Rejected| Creator
```

## 6. Atomic Conditional Transition Flow

```mermaid
flowchart TD
  Start["Transition Request<br/>(requestId, action, actor)"] --> Validate["Validate in TRANSITION_REGISTRY<br/>(pure check)"]
  Validate -->|Invalid| Err409A["Throw 409 INVALID_TRANSITION"]
  Validate -->|Valid| Tx["Begin prisma.$transaction"]
  Tx --> Update["updateMany<br/>WHERE id = requestId AND status = expectedStatus<br/>SET status = targetStatus"]
  Update --> Count{"count === 1?"}
  Count -->|No| Check["findUnique(id)"]
  Check -->|Missing| Err404["Rollback → 404 NOT_FOUND"]
  Check -->|Different status| Err409B["Rollback → 409 INVALID_TRANSITION"]
  Count -->|Yes| Event["Insert WorkflowEvent<br/>(requestId, actorId, fromStatus, toStatus)"]
  Event -->|Success| Commit["Commit & return DTOs"]
  Event -->|Error| Rollback["Full rollback (no orphan status update)"]
```

## Related Documentation

- [Database Architecture](database.md)
- [Workflow Engine](workflow-engine.md)
- [Dual Workspaces](workspaces.md)
- [Authentication](authentication.md)
- [Authorization (RBAC)](authorization.md)
- [REST API Reference](api.md)
