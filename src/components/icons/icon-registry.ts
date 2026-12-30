/**
 * Centralized domain SVG icon paths for RequestFlow (24x24 viewBox).
 * All icons follow a 1.65px rounded stroke weight and inherit `currentColor`.
 * Matches the standalone editable files under `public/assets/icons/`.
 */
export const APP_ICON_PATHS = {
  // Navigation
  overview:
    '<rect x="3.5" y="3.5" width="7.2" height="7.2" rx="2"/><rect x="13.3" y="3.5" width="7.2" height="4.5" rx="1.6"/><rect x="13.3" y="10.8" width="7.2" height="9.7" rx="2"/><rect x="3.5" y="13.3" width="7.2" height="7.2" rx="2"/>',
  requests:
    '<path d="M7 3.5h7.2L18.5 7.8V19a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z"/><path d="M14 3.5v3.6a.9.9 0 0 0 .9.9h3.6"/><path d="M8.8 12.2h6.4M8.8 15.8h4.2"/>',
  reviewQueue:
    '<path d="M4 13.2h4.2l1.6 2.5h4.4l1.6-2.5H20"/><path d="M6.4 5h11.2a2 2 0 0 1 1.9 1.4L20.5 13v5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-5l1-6.6A2 2 0 0 1 6.4 5Z"/><path d="M9.6 9.5l1.6 1.6 3.4-3.4"/>',
  drafts:
    '<path d="M13.8 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5v-6.8"/><path d="M10.4 13.6l.6-3.1L17.4 4.1a1.5 1.5 0 0 1 2.1 2.1L13.1 12.6l-2.7 1Z"/>',
  submitted:
    '<path d="M13.5 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5v-6"/><circle cx="17" cy="7.5" r="4"/><path d="M17 5.7v2l1.3.9"/>',
  approved:
    '<path d="M13.5 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5v-6"/><path d="M8.8 11.5h3.2M8.8 15h3.8"/><circle cx="17.2" cy="7.2" r="3.8"/><path d="M15.6 7.3l1.1 1.1 2.2-2.3"/>',
  rejected:
    '<path d="M13.5 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5v-6"/><path d="M8.8 12h3.4M8.8 15.5h3.8"/><circle cx="17.2" cy="7.2" r="3.8"/><path d="M15.9 5.9l2.6 2.6M18.5 5.9l-2.6 2.6"/>',
  cancelled:
    '<path d="M7 3.5h7.2L18.5 7.8V19a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z"/><path d="M14 3.5v3.6a.9.9 0 0 0 .9.9h3.6"/><path d="M9.2 14.2h5.6"/>',
  activity:
    '<path d="M3.5 12.5h4l2.3-5.8 4.1 10.6 2.4-4.8h4.2"/>',
  workflowHistory:
    '<circle cx="6.5" cy="6.5" r="2.2"/><circle cx="6.5" cy="17.5" r="2.2"/><circle cx="17.5" cy="12" r="2.2"/><path d="M8.7 6.5h4.1a2 2 0 0 1 1.7 1l1.7 2.8"/><path d="M8.7 17.5h4.1a2 2 0 0 0 1.7-1l1.7-2.8"/>',

  // Workflow actions
  createRequest:
    '<path d="M13 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5v-6.5"/><path d="M17.5 3.5v6M14.5 6.5h6"/><path d="M8.8 12.5h5.4M8.8 16h3.8"/>',
  submitRequest:
    '<path d="M4.2 12.2L19.5 4.8l-3.9 14.4-4.3-4.3-7.1-2.7Z"/><path d="M11.3 14.9L19.5 4.8"/>',
  approveRequest:
    '<circle cx="12" cy="12" r="8.5"/><path d="M8.4 12.2l2.5 2.6 4.8-5.2"/>',
  rejectRequest:
    '<circle cx="12" cy="12" r="8.5"/><path d="M9.1 9.1l5.8 5.8M14.9 9.1l-5.8 5.8"/>',
  cancelRequest:
    '<circle cx="12" cy="12" r="8.5"/><path d="M8.2 12h7.6"/>',
  resolved:
    '<path d="M12 3.2l7 3v5.4c0 4.3-2.9 7.8-7 9.2-4.1-1.4-7-4.9-7-9.2V6.2l7-3Z"/><path d="M9.1 12.1l2.1 2.1 4-4.2"/>',

  // Workspace
  cloudWorkspace:
    '<path d="M7.2 18.2h9.9a3.9 3.9 0 0 0 .5-7.8A5.4 5.4 0 0 0 7.1 9.1 4.2 4.2 0 0 0 7.2 18.2Z"/><path d="M9.8 13.8l1.6 1.6 3.1-3.2"/>',
  localWorkspace:
    '<rect x="4.5" y="5" width="15" height="10.2" rx="2"/><path d="M2.8 18.5h18.4"/><path d="M9.5 11.4l1.5 1.5 3.2-3.3"/>',
  workspaceSwitch:
    '<path d="M4.5 8.5h13l-3.2-3.2"/><path d="M19.5 15.5h-13l3.2 3.2"/>',
  databaseIsolation:
    '<ellipse cx="12" cy="6.2" rx="7" ry="2.7"/><path d="M5 6.2v5.8c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7V6.2"/><path d="M5 12v5.8c0 1.5 3.1 2.7 7 2.7s7-1.2 7-2.7V12"/>',

  // Roles
  creator:
    '<circle cx="9.5" cy="8" r="3.2"/><path d="M3.8 19.2a5.7 5.7 0 0 1 11.4 0"/><path d="M18.2 11.2v5.2M15.6 13.8h5.2"/>',
  reviewer:
    '<circle cx="9.5" cy="8" r="3.2"/><path d="M3.8 19.2a5.7 5.7 0 0 1 11.4 0"/><path d="M15.4 13.8l1.7 1.7 3.5-3.6"/>',
} as const;

export type AppIconName = keyof typeof APP_ICON_PATHS;

export const APP_ICON_NAMES: readonly AppIconName[] = Object.keys(
  APP_ICON_PATHS
) as AppIconName[];

export const APP_ICON_ASSET_PATHS: Record<AppIconName, string> = {
  overview: "/assets/icons/navigation/overview.svg",
  requests: "/assets/icons/navigation/requests.svg",
  reviewQueue: "/assets/icons/navigation/review-queue.svg",
  drafts: "/assets/icons/navigation/drafts.svg",
  submitted: "/assets/icons/navigation/submitted.svg",
  approved: "/assets/icons/navigation/approved.svg",
  rejected: "/assets/icons/navigation/rejected.svg",
  cancelled: "/assets/icons/navigation/cancelled.svg",
  activity: "/assets/icons/navigation/activity.svg",
  workflowHistory: "/assets/icons/navigation/workflow-history.svg",
  createRequest: "/assets/icons/workflow/create-request.svg",
  submitRequest: "/assets/icons/workflow/submit-request.svg",
  approveRequest: "/assets/icons/workflow/approve-request.svg",
  rejectRequest: "/assets/icons/workflow/reject-request.svg",
  cancelRequest: "/assets/icons/workflow/cancel-request.svg",
  resolved: "/assets/icons/workflow/resolved.svg",
  cloudWorkspace: "/assets/icons/workspace/cloud-workspace.svg",
  localWorkspace: "/assets/icons/workspace/local-workspace.svg",
  workspaceSwitch: "/assets/icons/workspace/workspace-switch.svg",
  databaseIsolation: "/assets/icons/workspace/database-isolation.svg",
  creator: "/assets/icons/roles/creator.svg",
  reviewer: "/assets/icons/roles/reviewer.svg",
};
