-- RequestFlow Cloud Keep-Alive Heartbeat Table
-- Creates a private single-row table updated daily by the Cloudflare Cron Worker
-- (via POST /api/internal/heartbeat) so Supabase PostgreSQL registers real activity.
--
-- Security:
-- RLS is enabled with NO permissive policies, and anon/authenticated Data API
-- grants are revoked. Browser clients cannot read or modify this table.

CREATE TABLE IF NOT EXISTS public.service_heartbeat (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'ok',
  source TEXT NOT NULL DEFAULT 'cloudflare-cron',
  last_ping_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ping_count BIGINT NOT NULL DEFAULT 1,
  note TEXT
);

ALTER TABLE public.service_heartbeat ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.service_heartbeat FROM anon, authenticated;

INSERT INTO public.service_heartbeat (id, status, source, last_ping_at, ping_count, note)
VALUES ('primary', 'ok', 'initial-setup', NOW(), 1, 'Keep-alive heartbeat initialized')
ON CONFLICT (id) DO NOTHING;
