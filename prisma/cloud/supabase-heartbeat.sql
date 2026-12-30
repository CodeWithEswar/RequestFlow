-- RequestFlow Cloud Keep-Alive Heartbeat & Monitoring History Tables
-- Creates private tables updated by the Cloudflare Cron Worker
-- (via POST /api/internal/heartbeat) so Supabase PostgreSQL registers real activity
-- and the public /status page displays genuine sampled availability history
-- across Web application, Cloud database, Authentication, and Scheduled worker.
--
-- Security:
-- RLS is enabled with NO permissive policies, and anon/authenticated Data API
-- grants are revoked. Browser clients cannot read or modify these tables.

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

CREATE TABLE IF NOT EXISTS public.service_heartbeat_log (
  id BIGSERIAL PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'ok',
  source TEXT NOT NULL DEFAULT 'cloudflare-cron',
  latency_ms INTEGER,
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS service_heartbeat_log_checked_at_idx
  ON public.service_heartbeat_log (checked_at DESC);

ALTER TABLE public.service_heartbeat_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.service_heartbeat_log FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.service_heartbeat_log_id_seq FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS public.service_health_history (
  id BIGSERIAL PRIMARY KEY,
  service_id TEXT NOT NULL CHECK (service_id IN ('application', 'database', 'auth', 'scheduler')),
  status TEXT NOT NULL CHECK (status IN ('ok', 'degraded', 'error')),
  latency_ms INTEGER,
  source TEXT NOT NULL DEFAULT 'cloudflare-cron',
  checked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS service_health_history_service_checked_idx
  ON public.service_health_history (service_id, checked_at DESC);

ALTER TABLE public.service_health_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.service_health_history FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.service_health_history_id_seq FROM anon, authenticated;
