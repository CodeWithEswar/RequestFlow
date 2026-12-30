# RequestFlow Customer Experience & User Journeys

## First-Time Creator Journey
1. Open RequestFlow → choose **Local Workspace** (or **Cloud Workspace** with Google OAuth).
2. Sign in as **Demo Creator** → land on personalized **Overview** dashboard showing live totals, event-driven activity chart, status distribution, and deterministic action center.
3. Click **New request** → right-side `CreateRequestDrawer` opens with `Draft` badge, live character counters, validation, and unsaved-changes protection.
4. Locate the new Draft under **My requests** (`/requests?status=Draft`), optionally **Edit draft** (`PATCH /api/requests/[id]`), then **Submit request**.
5. Track status and audit history on `/requests/[id]` with copyable ID, `WorkflowStepper`, and `WorkflowTimeline`.

## First-Time Reviewer Journey
1. Sign in as **Demo Reviewer** → land on **Overview** showing pending review count, turnaround time, and oldest-first pending queue (private drafts hidden as `Private`).
2. Open **Review center** (`/review`) → defaults to **Pending review**, sorted oldest submitted first, searchable by title, ID, or Creator name.
3. Open **Review Studio** (`/review/[id]`) → inspect read-only description, Creator identity, and history, then confirm **Approve** or **Reject**.
4. See recorded outcome banner with **Back to queue** or **Review next pending**.
5. Audit past decisions in **Decision history** (`/review/history`) with **All decisions** / **My decisions** filters and valid turnaround durations.

## Hiring Evaluator Experience
- Zero external credentials required: `npm run demo:setup && npm run demo:dev`.
- Immediate access to both seeded roles (`Demo Creator`, `Demo Reviewer`) on an isolated SQLite database (`prisma/requestflow-demo.db`).
- Clear visual distinction between server-side Cloud SQLite storage and Local demo SQLite storage (no misleading cloud-sync claims).
- Full server-side enforcement of RBAC (`403`), ownership/visibility (`404`), and workflow conflicts (`409`).
