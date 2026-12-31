-- LanguagePark AI Tutor — Giai đoạn 0/1
-- Chạy một lần trong Neon SQL Editor bằng đúng database/branch đang phục vụ website.
-- Các bảng này chỉ được backend truy cập qua DATABASE_URL; không bật Data API/RLS trực tiếp cho client.

CREATE TABLE IF NOT EXISTS public.ai_messages (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  course TEXT NOT NULL CHECK (course IN ('en', 'zh', 'jp')),
  session_id UUID NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  context_type TEXT NOT NULL DEFAULT 'chat',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ai_messages_user_course_session_created_idx
  ON public.ai_messages (user_id, course, session_id, created_at, id);

CREATE INDEX IF NOT EXISTS ai_messages_created_at_idx
  ON public.ai_messages (created_at DESC);

CREATE TABLE IF NOT EXISTS public.ai_usage_daily (
  user_id TEXT NOT NULL,
  usage_date DATE NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  token_count BIGINT NOT NULL DEFAULT 0 CHECK (token_count >= 0),
  PRIMARY KEY (user_id, usage_date)
);

-- Không tạo foreign key tới neon_auth.users: user_id là subject (sub) trong JWT,
-- backend xác thực chữ ký JWT trước khi ghi và không nhận user_id từ trình duyệt.

-- Không cho trình duyệt đọc/ghi trực tiếp qua Neon Data API.
-- Backend dùng DATABASE_URL với role quản trị DB; mọi thao tác được lọc theo sub từ JWT đã xác minh.
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_daily ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.ai_messages FROM PUBLIC;
REVOKE ALL ON TABLE public.ai_usage_daily FROM PUBLIC;
REVOKE ALL ON SEQUENCE public.ai_messages_id_seq FROM PUBLIC;
