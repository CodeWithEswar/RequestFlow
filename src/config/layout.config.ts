export const LAYOUT_CONFIG = {
  page: {
    compact: "max-w-3xl",
    default: "max-w-7xl",
    wide: "max-w-[1600px]",
    full: "max-w-none",
  },
  grid: {
    stats: "grid-cols-1 min-[360px]:grid-cols-2 xl:grid-cols-4",
    cards: "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
    split: "grid-cols-1 lg:grid-cols-2",
  },
  spacing: {
    page: "px-4 py-6 sm:px-6 lg:px-8 lg:py-8",
    section: "space-y-4 sm:space-y-5",
    grid: "gap-3 sm:gap-4",
  },
} as const;
