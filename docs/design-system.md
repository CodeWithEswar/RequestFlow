# RequestFlow Design System

## Overview

RequestFlow uses a consistent, accessible and responsive interface designed for structured request management.

## Technology

- Tailwind CSS
- shadcn/ui (`base-maia` / Base UI)
- Hugeicons
- next-themes
- Motion
- Sonner

## Visual Principles

- Use a neutral Zinc-based theme.
- Use semantic theme tokens rather than hardcoded colors.
- Reserve status colors for meaningful workflow states.
- Maintain consistent spacing, typography and border radii.
- Prefer clarity over decorative complexity.

## Component Architecture

- `components/brand`: Original SVG brand marks, lockups, wordmarks, and loading indicator.
- `components/icons`: Typed custom domain SVG icon registry (`AppIcon`, `APP_ICON_PATHS`).
- `components/ui`: Base UI primitives.
- `components/shared`: Reusable application components.
- `components/layout`: Responsive layout primitives.
- `components/shell`: Authenticated application shell (`AppShell`, `AppSidebar`, `AppHeader`, `AppBreadcrumbs`, `MobileNavigation`, `ProfileMenu`, `CommandSearch`, `ShellSkeleton`).
- `components/forms`: Reusable form controls.
- `components/workflow`: Workflow visualization.
- `features`: Feature-specific functionality.

Generic UI components must not import feature-specific business logic or database modules.

See [docs/brand-guidelines.md](brand-guidelines.md), [docs/icon-system.md](icon-system.md), and [docs/application-shell.md](application-shell.md).

## Responsive Design

- Use mobile-first layouts.
- Prevent unintended horizontal overflow.
- Allow long request titles and identifiers to wrap.
- Stack form actions on narrow screens.
- Use shared container and grid configuration (`src/config/layout.config.ts`).

## Accessibility

- Provide accessible names for interactive controls.
- Maintain visible keyboard focus (`:focus-visible`).
- Associate form inputs with labels and errors (`htmlFor`, `aria-describedby`, `role="alert"`).
- Use text and icons alongside semantic status colors.
- Respect reduced-motion preferences.
- Include skip-to-main-content navigation.
- Target WCAG 2.2 AA accessibility.

## Form Behavior

- Validate inputs using shared Zod schemas (`src/schemas/request.schema.ts`).
- Centralize character limits (`src/constants/request-limits.ts`).
- Preserve user input when an operation fails.
- Disable submission controls during pending operations.
- Display field-level errors and operation-level toast feedback.
- Independently validate all requests on the server.

## Workflow Visualization

Workflow components represent request status and recorded activity. They are not responsible for authorization or enforcing business rules.

The backend is the authoritative source of valid transitions.

## Development Playground

The `/playground` route contains temporary component previews and mock data. It is restricted to development (`process.env.NODE_ENV === "development"`) and returns `notFound()` in production builds.

## Verification

Run linting, TypeScript checks and production compilation before committing changes:

- `npm run lint`
- `npm run typecheck`
- `npm run build`

Perform responsive and keyboard accessibility testing before release.
