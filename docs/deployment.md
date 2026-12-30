# RequestFlow Deployment Guide

This guide covers deploying RequestFlow safely to production and explains the storage constraints of SQLite.

> **Critical SQLite Constraint:** SQLite stores data in a local filesystem file (`prisma/requestflow.db`). It is **not durable** on ephemeral serverless filesystems (such as standard serverless functions where local disk is wiped on cold start or scale-out). Deploy RequestFlow to a **single persistent host** with a mounted writable volume (Linux VPS, Docker host, Fly.io/Railway with persistent volume), or migrate the Prisma datasource to a managed PostgreSQL instance if you need multi-instance horizontal scaling.

## Hosting Option Comparison

| Environment | Suitability | Notes |
| --- | --- | --- |
| **Linux VPS / VM (systemd + reverse proxy)** | Recommended for SQLite | Persistent disk, simple backups, single writer |
| **Docker on persistent volume** | Recommended for SQLite | Reproducible runtime, mount `/data` volume |
| **Ephemeral serverless (e.g. default Vercel Functions)** | Not supported for SQLite | Filesystem is ephemeral; requires PostgreSQL migration |

## Production Environment Variables

Configure these variables in your host's secret manager (never commit `.env` or `.env.local`):

| Variable | Required | Production Value |
| --- | --- | --- |
| `DATABASE_URL` | Yes | `file:/data/requestflow.db` (persistent volume path) |
| `CLOUD_DATABASE_URL` | Yes | `file:/data/requestflow.db` |
| `APP_ORIGIN` | Yes | `https://your-domain.example` (exact public origin) |
| `ENABLE_CLOUD_WORKSPACE` | Yes | `true` |
| `ENABLE_LOCAL_WORKSPACE` | Yes | `false` (also auto-disabled on hosted platforms & non-loopback origins) |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes (Cloud) | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes (Cloud) | Your Supabase publishable (`sb_publishable_...`) or legacy anon key |

> **Fail-closed safety:** Local demonstration mode (`POST /api/auth/demo`) automatically refuses to run when `APP_ORIGIN` is non-loopback or when hosted platform variables (`VERCEL`, `RAILWAY_ENVIRONMENT`, `RENDER`, `FLY_APP_NAME`, `NETLIFY`, `AWS_LAMBDA_FUNCTION_NAME`) are detected.

## Standard Node.js Deployment

Requires Node.js 22 LTS+ (verified locally on Node `v24.18.0`; CI runs Node `22`).

```bash
# 1. Install locked dependencies
npm ci

# 2. Generate Prisma Client and apply committed migrations
npm run db:generate
npm run db:deploy

# 3. Build production bundle
npm run build

# 4. Start production server behind HTTPS reverse proxy
NODE_ENV=production npm run start
```

## Optional Docker Deployment

This repository includes an optional multi-stage `Dockerfile`, `.dockerignore`, and `compose.yaml` configured to:
- Build with Node 22 slim.
- Run as a non-root user (`nextjs`).
- Store SQLite inside a persistent `/data` volume (`file:/data/requestflow.db`).
- Disable Local demo mode (`ENABLE_LOCAL_WORKSPACE=false`).
- Keep `.env` files out of the image.

> **Verification status:** Docker is **not installed** in the current development machine, so container build and runtime execution have **not** been executed locally. Test the image on a Docker-enabled host before relying on it in production.

```bash
# Create an .env file with production Supabase credentials and APP_ORIGIN
docker compose up -d --build

# Run migrations inside the container volume if initializing fresh
docker compose exec app npx prisma migrate deploy
```

## HTTPS, Cookies & Security Checklist

- Terminate TLS at a reverse proxy (Caddy, Nginx, Traefik, or cloud load balancer) forwarding HTTPS traffic to port `3000`.
- Verify `APP_ORIGIN` matches the exact `https://` origin users visit (required for CSRF origin checks and OAuth redirects).
- Add `https://your-domain.example/auth/callback` to **Supabase → Authentication → URL Configuration → Additional Redirect URLs**.
- Keep `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy` headers enabled (configured in `next.config.ts`).
- Confirm `/api/health` returns HTTP `200`.
- Confirm `/playground` returns HTTP `404` in production builds.
- Confirm `POST /api/auth/demo` returns HTTP `403` in production.

## SQLite Backups & Rollback

Because SQLite stores state in a single file (plus optional `-wal`/`-shm` files when WAL mode is active), use SQLite's safe online backup command rather than copying a live database file blindly:

```bash
# Safe online backup
sqlite3 /data/requestflow.db ".backup '/backups/requestflow-$(date +%F).db'"

# Verify backup integrity
sqlite3 /backups/requestflow-YYYY-MM-DD.db "PRAGMA integrity_check;"
```

### Rollback procedure
1. Stop the application process.
2. Restore the verified backup file to `/data/requestflow.db` (and remove stale `-wal`/`-shm` files if present).
3. Start the previous verified application build/image.
4. Check `/api/health` and sign in to verify read/write health.

## Related Documentation

- [Supabase Google OAuth Setup](supabase-setup.md)
- [Security Audit](security-audit.md)
- [Database Architecture](database.md)
