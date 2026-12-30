# RequestFlow Demo Script (3–5 Minutes)

A timed walkthrough for live technical interviews or recorded product demos.

| Segment | Time | Screen | Talking Points |
| --- | --- | --- | --- |
| **1. Workspace Entry** | 0:00 – 0:30 | `/workspace` | Explain the dual-workspace design: **Cloud Workspace** (Supabase Google OAuth + `cloudPrisma`) and **Local Workspace** (isolated demo SQLite + fail-closed security guards). |
| **2. Creator Dashboard** | 0:30 – 1:15 | `/dashboard` (Creator) | Show real SQLite-backed KPI cards, event-driven Recharts activity & distribution charts, and date-range switching (`7d`, `30d`, `90d`, `all`). |
| **3. Create → Edit → Submit** | 1:15 – 2:15 | `/requests` → Drawer → `/requests/[id]` | Create a `Draft` with inline Zod validation, edit it atomically (`PATCH /api/requests/[id]`), then submit it (`Draft → Submitted`). Highlight the copyable ID, stepper, and `WorkflowEvent` audit trail. |
| **4. Reviewer Decision** | 2:15 – 3:15 | `/review` → `/review/[id]` → `/review/history` | Switch to **Demo Reviewer**, verify private drafts are hidden, open **Review Studio**, **Approve** the request, and inspect **Decision history** turnaround time. |
| **5. Security & Polish** | 3:15 – 4:15 | `Ctrl+K`, `/settings`, Mobile / Dark | Show command search, Light/Dark monochrome Zinc theme, mobile stacked rows, and mention server-side RBAC, CSRF origin checks, optimistic concurrency (`409`), and isolated Vitest suite. |
| **6. Engineering Close** | 4:15 – 5:00 | Terminal / Code | Summarize `npm run verify` (23 test files / 123 tests), centralized `TRANSITION_REGISTRY`, and honest tradeoffs (SQLite single-writer scope, optional live Google OAuth credentials). |

## Quick Reset Note

If you want a fresh demo dataset before recording, note that `npm run demo:setup` is non-destructive and idempotent. Avoid running `npm run db:reset` against your main database unless you explicitly want to wipe local data.
