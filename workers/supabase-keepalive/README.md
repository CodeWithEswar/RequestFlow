# RequestFlow Supabase Keep-Alive Worker

Minimal zero-dependency Cloudflare Worker (`src/index.mjs`) with a daily Cron Trigger (`0 6 * * *` UTC) that sends an authenticated `POST` request to RequestFlow's `/api/internal/heartbeat` endpoint. That endpoint upserts the single private row (`id = 'primary'`) in `public.service_heartbeat` on Supabase PostgreSQL.

## Security Model
- No database URL or Supabase `service_role` key is stored in Cloudflare.
- `public.service_heartbeat` keeps **RLS enabled** and revokes all `anon` / `authenticated` Data API grants.
- Both Vercel and Cloudflare share only `CRON_SECRET`, verified with SHA-256 + `crypto.timingSafeEqual`.

## Current Status
- Worker name: `requestflow-supabase-keepalive`
- Bindings configured:
  - `HEARTBEAT_URL` (plain text): `https://requestflow1.vercel.app/api/internal/heartbeat`
  - `CRON_SECRET` (encrypted secret): bound on Cloudflare
- Cron Trigger: **`0 6 * * *`** (daily at 06:00 UTC) — requires creating your `workers.dev` subdomain once in the Cloudflare Dashboard (**Workers & Pages**).

## Verify
Once `CRON_SECRET` is added in Vercel and RequestFlow is deployed:
```powershell
curl.exe -X POST https://requestflow1.vercel.app/api/internal/heartbeat -H "Authorization: Bearer <CRON_SECRET>"
```
You should receive HTTP `200` with `{"success":true,"data":{"id":"primary","status":"ok",...}}` and see `ping_count` increment in `public.service_heartbeat`.
