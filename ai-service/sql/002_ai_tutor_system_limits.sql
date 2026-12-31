-- LanguagePark contextual AI — global daily usage guard.
-- Run this once in the same Neon project/branch/database used by DATABASE_URL.
-- The backend reserves one global request atomically before calling OpenAI.

CREATE TABLE IF NOT EXISTS public.ai_system_usage_daily (
  usage_date DATE PRIMARY KEY,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  token_count BIGINT NOT NULL DEFAULT 0 CHECK (token_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ai_system_usage_daily ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ai_system_usage_daily FROM PUBLIC;
