# RequestFlow Custom Icon System

## Design Rules

RequestFlow combines **custom domain SVG icons** for business concepts with **Hugeicons** for standard utility controls (search, chevrons, menu, settings, logout, theme toggle).

Every custom icon in `public/assets/icons/` and `src/components/icons/icon-registry.ts`:
- Uses a `24 × 24` `viewBox`.
- Uses a consistent `1.65px` stroke width (`strokeLinecap="round"`, `strokeLinejoin="round"`).
- Inherits `currentColor` for automatic Light, Dark, and System theme contrast.
- Renders cleanly at `14px`, `16px`, `18px`, `20px`, `24px`, and `32px`.
- Marks decorative icons with `aria-hidden="true"`; standalone meaningful icons accept `label` (`role="img"` + `aria-label`).

## Domain Icon Inventory

### Navigation (`public/assets/icons/navigation/`)
`overview`, `requests`, `reviewQueue` (`review-queue.svg`), `drafts`, `submitted`, `approved`, `rejected`, `cancelled`, `activity`, `workflowHistory` (`workflow-history.svg`).

### Workflow Actions (`public/assets/icons/workflow/`)
`createRequest` (`create-request.svg`), `submitRequest` (`submit-request.svg`), `approveRequest` (`approve-request.svg`), `rejectRequest` (`reject-request.svg`), `cancelRequest` (`cancel-request.svg`), `resolved`.

### Workspace (`public/assets/icons/workspace/`)
`cloudWorkspace` (`cloud-workspace.svg`), `localWorkspace` (`local-workspace.svg`), `workspaceSwitch` (`workspace-switch.svg`), `databaseIsolation` (`database-isolation.svg`).

### Roles (`public/assets/icons/roles/`)
`creator`, `reviewer`.

## Usage (`src/components/icons/`)

```tsx
import { AppIcon } from "@/components/icons";

// Decorative icon beside visible text
<AppIcon name="reviewQueue" size={18} />

// Standalone meaningful icon
<AppIcon name="resolved" size={20} label="Request resolved" />
```

## Security & Asset Integrity

`AppIcon` renders **only** static internal SVG literal paths from `APP_ICON_PATHS`. Automated validation in `tests/unit/brand/assets.test.ts` checks that every standalone SVG exists under `public/assets/icons/`, defines `viewBox="0 0 24 24"`, and contains no scripts, base64 images, or external URLs.

## Status Badge Pairing

`StatusBadge` (`src/components/shared/status-badge.tsx`) pairs each database `RequestStatus` with its corresponding custom icon (`drafts`, `submitted`, `approved`, `rejected`, `cancelled`) and semantic color token so status is never communicated by color alone.
