# RequestFlow Evaluator Guide (5–10 Minutes)

This walkthrough lets you verify every core requirement of RequestFlow locally with **zero external accounts or API keys**.

## Prerequisites

- Node.js 22 LTS or newer (verified on Node `v24.18.0`)
- npm

## 1. Fresh Setup (~1 minute)

```bash
git clone https://github.com/CodeWithEswar/RequestFlow.git
cd RequestFlow
npm ci
npm run demo:setup
npm run demo:dev
```

Open [http://localhost:3000](http://localhost:3000).

To inspect the **production build** instead (without the Next.js dev indicator):

```bash
npm run build
npm run demo:start
```

## 2. Select Local Workspace (~30 seconds)

1. On `/workspace`, verify both workspace cards appear (**Cloud Workspace** and **Local Workspace**). Cloud Workspace gracefully indicates configuration is optional when Supabase credentials are absent.
2. Click **Choose Local** to open `/login/local`.
3. Select **Demo Creator** (`creator@example.com`).

## 3. Explore Creator Workflow (~3 minutes)

1. On **Overview** (`/dashboard`), inspect the role-specific KPI cards, **Request activity** chart, **Status distribution** chart, and switch the analytics range (`Last 7 days`, `Last 30 days`, `Last 90 days`, `All time`).
2. Click **My requests** in the sidebar (`/requests`).
   - Test search, status filter pills (`All`, `Draft`, `Submitted`, `Approved`, `Rejected`, `Cancelled`), sorting, and **Table / Grid** toggle.
3. Click **New request** to open the creation drawer.
   - Try submitting empty fields to confirm inline Zod validation.
   - Create a request (e.g., `"QA workstation upgrade"`). It starts as **`Draft`**.
4. Open the created request details page (`/requests/[id]`):
   - Click **Edit draft**, update the description, and save.
   - Click **Submit request** and confirm the dialog.
   - Observe the status badge changes to **`Submitted`**, the **Workflow progress** stepper advances, and **Activity history** records both `Created` and `Submitted` events.
5. Open a `Submitted` or `Draft` request you want to withdraw, click **Cancel**, and confirm. Observe the status becomes **`Cancelled`** and no further actions remain.

## 4. Explore Reviewer Workflow (~3 minutes)

1. Open the account menu at the bottom of the sidebar → **Switch account** (or **Sign out** → `/login/local`).
2. Sign in as **Demo Reviewer** (`reviewer@example.com`).
3. Verify the sidebar switches to Reviewer navigation: **Overview**, **Review queue**, **Approved**, **Rejected**, **Decision history**, **Activity**, **Settings**.
4. Confirm you **cannot** see private `Draft` requests created by Creators.
5. Click **Review queue** (`/review`), open the submitted request you created earlier to enter **Review Studio** (`/review/[id]`).
6. Click **Approve** (or **Reject**) and confirm the dialog.
   - Confirm the status updates immediately, a completion banner appears with **Review next pending**, and **Activity history** records your decision.
7. Open **Decision history** (`/review/history`) and toggle **All decisions** vs **My decisions** to inspect recorded turnaround times and actors.

## 5. Verify Authorization, Concurrency & Polish (~2 minutes)

- **Global command search:** Press `Ctrl+K` (`Cmd+K` on macOS) and jump directly to requests or navigation pages.
- **Theme & preferences:** Open **Settings** (`/settings`) and switch **Light / Dark / System** and sidebar default (**Expanded / Collapsed**).
- **Direct URL protection:** While signed in as Reviewer, visit `/requests/new` — the server blocks Creator-only actions.
- **Mobile responsiveness:** Resize viewport to `390×844` — verify the mobile drawer opens cleanly and `/requests` renders stacked cards with zero horizontal overflow.

## 6. Automated Verification

Run the complete quality gate against isolated temporary SQLite databases (does not modify your demo data):

```bash
npm run verify
```

Expected: `db:validate`, `lint`, `typecheck`, `test` (23 files / 123 tests), and `build` all pass.
