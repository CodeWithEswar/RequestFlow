# RequestFlow Accessibility Guide

Target standard: **WCAG 2.2 AA practices** *(note: this is an engineering target, not a formal third-party accessibility certification)*.

## Implemented Practices

- **Semantic structure:** Single `<h1>` per page, logical heading order, `<nav aria-label>`, `<main id="main-content" tabIndex={-1}>`, and skip-to-main-content link ([skip-link.tsx](../src/components/layout/skip-link.tsx)).
- **Keyboard navigation:**
  - `Ctrl/Cmd + K` opens global `CommandSearch` with `ArrowUp`/`ArrowDown`/`Enter`/`Escape` and focus restoration.
  - All menus, tabs, toggles, dialogs, and drawers support keyboard interaction and visible `:focus-visible` outlines.
- **Screen reader labeling:**
  - Icon-only buttons carry explicit `aria-label`s.
  - Custom decorative `<AppIcon>` SVGs default to `aria-hidden="true"`; standalone meaningful icons accept `label` (`role="img"` + `aria-label`).
  - Dynamic breadcrumbs mark the final item with `aria-current="page"`.
  - Status badges and workflow controls always combine **text + icon + semantic color** (never color alone).
  - Recharts charts include interactive accessible legends and textual screen-reader summaries.
- **Forms & overlays:**
  - Inputs link labels (`htmlFor`), descriptions, and inline `role="alert"` errors via `aria-describedby`.
  - Base UI `Dialog` / `Sheet` overlays trap focus, prevent accidental dismissal during pending mutations, and restore focus on close.
  - Destructive workflows (`Cancel`, `Reject`, `Discard unsaved changes`) require explicit confirmation.
- **Motion & contrast:**
  - All transitions and loading pulses honor `prefers-reduced-motion` (`motion-reduce:transition-none`, `motion-reduce:animate-none`, Recharts `isAnimationActive={!shouldReduceMotion}`).
  - Monochrome Zinc palette with semantic workflow tokens maintains strong contrast in both Light and Dark themes.
- **Mobile & zoom:**
  - Minimum `40–44px` interactive touch targets on mobile controls.
  - Zero document-level horizontal overflow on `320px–1920px` viewports.
