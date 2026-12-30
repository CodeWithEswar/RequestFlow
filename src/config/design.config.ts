export const designConfig = {
  theme: {
    default: "system",
    storageKey: "requestflow-theme",
  },

  layout: {
    sidebarWidth: 256,
    collapsedSidebarWidth: 64,
    headerHeight: 56,
    maxContentWidth: 1440,
  },

  animation: {
    fast: 0.15,
    normal: 0.2,
    slow: 0.3,
  },
} as const;
