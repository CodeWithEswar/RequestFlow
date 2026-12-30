# RequestFlow

A role-based request management platform with controlled approval workflows, built with Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Supabase Auth, Prisma 6, and SQLite.

## Recruiter Quick Start (Local Demo — No Google Account Needed)

```bash
# 1. Install dependencies
npm install

# 2. Initialize the isolated demo SQLite database (prisma/requestflow-demo.db)
npm run demo:setup

# 3. Start local demo mode on http://127.0.0.1:3000
npm run demo:dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in as **Demo Creator** (`creator@example.com`) or **Demo Reviewer** (`reviewer@example.com`).

To test a **production build** locally in demo mode:

```bash
npm run build
npm run demo:start
```

## Google OAuth Mode (Supabase Auth)

To enable real Google sign-in instead of local demo mode, follow [docs/supabase-setup.md](docs/supabase-setup.md) and run:

```bash
npm run db:setup
npm run dev
```

In development mode, the design system showcase is available at [http://localhost:3000/playground](http://localhost:3000/playground) (returns `404` in production builds).

## Key Scripts

| Command | Description |
| --- | --- |
| `npm run demo:setup` | Generate client, apply migrations, and seed `prisma/requestflow-demo.db` |
| `npm run demo:dev` | Start local demo dev server bound to `127.0.0.1:3000` |
| `npm run demo:start` | Start local demo production server bound to `127.0.0.1:3000` |
| `npm run db:setup` | Non-destructive setup for `prisma/requestflow.db` |
| `npm run db:migrate` | Create and apply development migrations |
| `npm run db:studio` | Open Prisma Studio |
| `npm run auth:assign-role -- --email <email> --role <Creator\|Reviewer>` | Assign role to a verified Supabase-linked user |
| `npm test` | Run Vitest unit & isolated SQLite integration tests |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run build` | Run Next.js production build |

## Documentation

- [Security Audit](docs/security-audit.md)
- [Performance Report](docs/performance.md)
- [Testing Strategy](docs/testing.md)
- [Concurrency Integrity](docs/concurrency.md)
- [UI/UX Audit](docs/ui-ux-audit.md)
- [Accessibility Guide](docs/accessibility.md)
- [Customer Experience & Journeys](docs/customer-experience.md)
- [Reviewer Workspace](docs/reviewer-workspace.md)
- [Creator Workspace](docs/creator-workspace.md)
- [Dashboard Architecture](docs/dashboard.md)
- [Analytics Formulas & Contract](docs/analytics.md)
- [Brand Guidelines](docs/brand-guidelines.md)
- [Custom Icon System](docs/icon-system.md)
- [Application Shell](docs/application-shell.md)
- [Navigation & Route Map](docs/navigation.md)
- [REST API Reference](docs/api.md)
- [API Testing Guide](docs/api-testing.md)
- [Dual Workspace Architecture](docs/workspaces.md)
- [Workflow & State Machine Engine](docs/workflow-engine.md)
- [Authentication Architecture](docs/authentication.md)
- [Authorization (RBAC) Architecture](docs/authorization.md)
- [Supabase Google OAuth Setup](docs/supabase-setup.md)
- [Local Demonstration Mode](docs/demo-mode.md)
- [Security Notes](docs/security.md)
- [Database Architecture](docs/database.md)
- [Design System](docs/design-system.md)
