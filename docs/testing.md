# RequestFlow Testing Strategy (Phase 13)

## Three-Layer Pyramid

1. **Unit tests (`npm run test:unit`)** — Pure logic with zero DB/network dependencies:
   - Workflow 5×4 transition matrix (`tests/unit/security/security-guards.test.ts`).
   - Open-redirect, loopback, and hosted-env security guards.
   - Analytics formulas (zero denominators, invalid durations, safe comparisons, UTC bounds, event bucketing).
   - Role-based navigation registry, active route matching, and metadata breadcrumbs.
   - SVG brand/icon asset existence, `viewBox`, and safety checks.
   - Typed API client error handling.
2. **Integration tests (`npm run test:integration`)** — Real Prisma + isolated temp SQLite DBs with committed migrations:
   - Schema constraints, foreign keys, transactions, rollbacks, and optimistic concurrency.
   - Local demo auth sessions, expiry, logout, and Google identity sync / conflict protection.
   - RBAC scoping, IDOR prevention (`404`/`403`), and dual-workspace isolation with identical IDs.
   - REST API validation, CSRF origin checks, mass-assignment rejection, and search/sort/pagination.
   - Full Creator (`create → edit draft → submit → cancel`) and Reviewer (`approve`, `reject`, `decision history`, concurrent races) lifecycles.
3. **Browser verification** — Interactive desktop (`1440×900`) and mobile (`390×844` / `320×640`) verification in Light and Dark themes covering auth, shell, charts, drawers, dialogs, `CommandSearch`, and zero horizontal overflow.

## Unified Quality Gate

```bash
npm run verify
# Runs: db:validate && lint && typecheck && test && build
```

## External Requirement Note
Live Google OAuth end-to-end sign-in requires configuring a Google Cloud OAuth client and redirect URIs in Supabase ([supabase-setup.md](supabase-setup.md)); automated tests cover identity synchronization and conflict logic using controlled inputs.
