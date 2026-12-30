-- RequestFlow Supabase PostgreSQL Security Hardening
-- Run this SQL once in Supabase SQL Editor AFTER applying Prisma Cloud migrations.
--
-- Why?
-- RequestFlow enforces all authentication, RBAC, ownership, and workflow rules
-- exclusively inside Next.js server-side Route Handlers using Prisma.
-- Enabling RLS with NO permissive policies and revoking anon/authenticated
-- Data API grants ensures browser clients cannot bypass Next.js authorization
-- through the Supabase REST Data API (PostgREST).
--
-- NOTE: Prisma connects using the server-only database role configured in
-- CLOUD_DATABASE_URL (which typically bypasses RLS). Server-side authentication,
-- RBAC, ownership, and workflow checks in RequestFlow remain mandatory.

ALTER TABLE IF EXISTS public."User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."DemoSession" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."Request" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."WorkflowEvent" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."User" FROM anon, authenticated;
REVOKE ALL ON TABLE public."DemoSession" FROM anon, authenticated;
REVOKE ALL ON TABLE public."Request" FROM anon, authenticated;
REVOKE ALL ON TABLE public."WorkflowEvent" FROM anon, authenticated;

-- Also lock down Prisma's migration metadata table if present in public
ALTER TABLE IF EXISTS public."_prisma_migrations" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public."_prisma_migrations" FROM anon, authenticated;
