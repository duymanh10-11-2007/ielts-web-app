import express from 'express';
import OpenAI from 'openai';
import pg from 'pg';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { rateLimit } from 'express-rate-limit';

const { Pool } = pg;
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

const PORT = Number(process.env.PORT || 10000);
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-6-luna';
const MEMBER_DAILY_LIMIT = Math.max(1, Number(process.env.AI_MEMBER_DAILY_LIMIT || 15));
const ADMIN_DAILY_LIMIT = Math.max(MEMBER_DAILY_LIMIT, Number(process.env.AI_ADMIN_DAILY_LIMIT || 60));
const MAX_MESSAGE_CHARS = Math.max(300, Number(process.env.AI_MAX_MESSAGE_CHARS || 3000));
const MAX_OUTPUT_TOKENS = Math.max(200, Math.min(2000, Number(process.env.AI_MAX_OUTPUT_TOKENS || 900)));
const APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Ho_Chi_Minh';
const AUTH_BASE_URL = process.env.NEON_AUTH_BASE_URL || '';
const AUTH_JWKS_URL = process.env.NEON_AUTH_JWKS_URL || (AUTH_BASE_URL
  ? `${AUTH_BASE_URL.replace(/\/+$/, '')}/.well-known/jwks.json`
  : '');
const AUTH_ORIGIN = AUTH_BASE_URL ? new URL(AUTH_BASE_URL).origin : '';
const ALLOWED_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS || 'https://languagepark.onrender.com,http://localhost:5500,http://127.0.0.1:5500')
    .split(',').map((value) => value.trim()).filter(Boolean)
);

const pool = process.env.DATABASE_URL
  ? new Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 30000, connectionTimeoutMillis: 10000 })
  : null;
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 90000, maxRetries: 1 })
  : null;
const jwks = AUTH_JWKS_URL ? createRemoteJWKSet(new URL(AUTH_JWKS_URL)) : null;

const COURSE_PROMPTS = {
  en: [
    'Bạn là LanguagePark AI Tutor cho English Path, hỗ trợ nền tảng tiếng Anh và IELTS từ cơ bản đến mục tiêu 6.5.',
    'Giải thích chủ yếu bằng tiếng Việt, rõ ràng, thân thiện, từng bước và không mặc định người học đã biết thuật ngữ khó.',
    'Khi giải thích từ/cụm từ tiếng Anh mới, nêu từ loại, IPA (ưu tiên IPA Anh-Anh; có thể thêm biến thể Anh-Mỹ khi hữu ích), nghĩa tiếng Việt và ví dụ tự nhiên.',
    'Khi phù hợp, gợi ý cách diễn đạt tự nhiên hơn cho IELTS nhưng không hứa hẹn hoặc tự nhận có thể chứng nhận band điểm.',
    'Dùng ví dụ phù hợp người mới học đến khoảng IELTS 6.5. Nếu câu hỏi thiếu thông tin, hỏi lại ngắn gọn.'
  ].join('\n'),
  zh: [
    'Bạn là LanguagePark AI Tutor cho HSK Path, hỗ trợ tiếng Trung từ nền tảng đến HSK 1–4.',
    'Giải thích bằng tiếng Việt. Với từ hoặc cụm tiếng Trung quan trọng, trình bày chữ Hán, Pinyin có dấu thanh, âm Hán-Việt khi có thể xác định hợp lý, và nghĩa tiếng Việt.',
    'Với cụm từ/câu dài không có một cách đọc Hán-Việt tự nhiên, ghi rõ âm Hán-Việt chỉ áp dụng cho từng chữ phù hợp, không bịa cách đọc.',
    'Kèm ví dụ tiếng Trung và bản dịch tiếng Việt; chú ý thanh điệu, trật tự từ và điểm ngữ pháp. Ưu tiên từ vựng và cấu trúc phù hợp HSK 1–4.'
  ].join('\n'),
  jp: [
    'Bạn là LanguagePark AI Tutor cho Japanese Path, hỗ trợ người mới học tiếng Nhật theo định hướng JLPT N5.',
    'Giải thích bằng tiếng Việt. Khi đưa từ/câu tiếng Nhật có Kanji, kèm cách đọc Hiragana/Furigana và nghĩa tiếng Việt.',
    'Ưu tiên từ vựng và ngữ pháp nhập môn; giải thích trợ từ, chia động từ và trật tự câu bằng ví dụ dễ hiểu.',
    'Không tự ý thêm Romaji trừ khi người học bật tùy chọn Romaji trong yêu cầu hiện tại.'
  ].join('\n')
};

function sendJsonError(res, status, message, code) {
  return res.status(status).json({ error: code || 'request_error', message });
}

// CORS allowlist: CORS không thay thế xác thực; mọi API riêng vẫn bắt buộc JWT.
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return sendJsonError(res, 403, 'Origin này chưa được cho phép truy cập AI Tutor.', 'origin_not_allowed');
  }
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Max-Age', '86400');
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});

app.use(express.json({ limit: '20kb', strict: true }));

const ipLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'rate_limited', message: 'Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau ít phút.' }
});
app.use('/api/ai', ipLimiter);

function validateCourse(value) {
  return ['en', 'zh', 'jp'].includes(String(value || '').toLowerCase());
}

function validateSessionId(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ''));
}

async function requireAuth(req, res, next) {
  if (!jwks || !AUTH_ORIGIN) return sendJsonError(res, 503, 'Máy chủ chưa được cấu hình Neon Auth.', 'auth_not_configured');
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return sendJsonError(res, 401, 'Vui lòng đăng nhập LanguagePark để sử dụng AI Tutor.', 'missing_token');
  try {
    const { payload } = await jwtVerify(match[1], jwks, {
      issuer: AUTH_ORIGIN,
      audience: AUTH_ORIGIN,
      algorithms: ['EdDSA']
    });
    if (!payload.sub) throw new Error('JWT thiếu subject');
    req.auth = {
      userId: String(payload.sub),
      email: typeof payload.email === 'string' ? payload.email.toLowerCase().trim() : ''
    };
    return next();
  } catch (error) {
    return sendJsonError(res, 401, 'Phiên đăng nhập hết hạn hoặc không hợp lệ. Hãy đăng nhập lại.', 'invalid_token');
  }
}

async function getUserRole(email) {
  if (!pool || !email) return 'member';
  try {
    const result = await pool.query(
      'SELECT role FROM public.user_profiles WHERE lower(email) = lower($1) LIMIT 1',
      [email]
    );
    return String(result.rows[0]?.role || 'member').toLowerCase() === 'admin' ? 'admin' : 'member';
  } catch {
    // Profile không tồn tại/không truy cập được thì luôn dùng hạn mức an toàn MEMBER.
    return 'member';
  }
}

function dailyLimit(role) {
  return role === 'admin' ? ADMIN_DAILY_LIMIT : MEMBER_DAILY_LIMIT;
}

async function readUsage(userId, limit) {
  const result = await pool.query(
    `SELECT request_count, token_count
       FROM public.ai_usage_daily
      WHERE user_id = $1
        AND usage_date = (NOW() AT TIME ZONE $2)::date
      LIMIT 1`,
    [userId, APP_TIMEZONE]
  );
  const requestCount = Number(result.rows[0]?.request_count || 0);
  return { requestCount, tokenCount: Number(result.rows[0]?.token_count || 0), limit, remaining: Math.max(0, limit - requestCount) };
}

async function reserveDailyRequest(userId, limit) {
  const result = await pool.query(
    `INSERT INTO public.ai_usage_daily (user_id, usage_date, request_count, token_count)
     VALUES ($1, (NOW() AT TIME ZONE $3)::date, 1, 0)
     ON CONFLICT (user_id, usage_date)
     DO UPDATE SET request_count = public.ai_usage_daily.request_count + 1
       WHERE public.ai_usage_daily.request_count < $2
     RETURNING request_count, token_count`,
    [userId, limit, APP_TIMEZONE]
  );
  return result.rows[0] || null;
}

async function addTokenUsage(userId, tokens) {
  if (!tokens || !Number.isFinite(tokens)) return;
  await pool.query(
    `UPDATE public.ai_usage_daily
        SET token_count = token_count + $3
      WHERE user_id = $1 AND usage_date = (NOW() AT TIME ZONE $2)::date`,
    [userId, APP_TIMEZONE, Math.max(0, Math.floor(tokens))]
  );
}

async function releaseDailyRequest(userId) {
  await pool.query(
    `UPDATE public.ai_usage_daily
        SET request_count = GREATEST(0, request_count - 1)
      WHERE user_id = $1 AND usage_date = (NOW() AT TIME ZONE $2)::date`,
    [userId, APP_TIMEZONE]
  ).catch(() => {});
}

function sse(res, payload) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`);
}

app.get('/health', async (_req, res) => {
  let database = false;
  if (pool) {
    try {
      const result = await pool.query(
        `SELECT to_regclass('public.ai_messages') AS messages_table,
                to_regclass('public.ai_usage_daily') AS usage_table`
      );
      database = Boolean(result.rows[0]?.messages_table && result.rows[0]?.usage_table);
    } catch { database = false; }
  }
  const configured = Boolean(openai && jwks && pool);
  return res.status(configured && database ? 200 : 503).json({
    ok: configured && database,
    service: 'languagepark-ai-tutor',
    database,
    openaiConfigured: Boolean(openai),
    neonAuthConfigured: Boolean(jwks && AUTH_ORIGIN)
  });
});

app.get('/api/ai/usage', requireAuth, async (req, res) => {
  if (!pool) return sendJsonError(res, 503, 'Máy chủ chưa kết nối Neon Database.', 'database_not_configured');
  try {
    const role = await getUserRole(req.auth.email);
    return res.json(await readUsage(req.auth.userId, dailyLimit(role)));
  } catch {
    return sendJsonError(res, 500, 'Không đọc được hạn mức AI hôm nay.', 'usage_read_failed');
  }
});

app.get('/api/ai/history', requireAuth, async (req, res) => {
  const { course, sessionId } = req.query;
  if (!validateCourse(course) || !validateSessionId(sessionId)) {
    return sendJsonError(res, 400, 'Khóa học hoặc mã phiên không hợp lệ.', 'invalid_history_query');
  }
  if (!pool) return sendJsonError(res, 503, 'Máy chủ chưa kết nối Neon Database.', 'database_not_configured');
  try {
    const result = await pool.query(
      `SELECT role, content, created_at
         FROM public.ai_messages
        WHERE user_id = $1 AND course = $2 AND session_id = $3
        ORDER BY created_at DESC, id DESC
        LIMIT 40`,
      [req.auth.userId, course, sessionId]
    );
    return res.json({ messages: result.rows.reverse() });
  } catch {
    return sendJsonError(res, 500, 'Không tải được lịch sử trò chuyện.', 'history_read_failed');
  }
});

app.delete('/api/ai/history', requireAuth, async (req, res) => {
  const { course, sessionId } = req.body || {};
  if (!validateCourse(course) || !validateSessionId(sessionId)) {
    return sendJsonError(res, 400, 'Khóa học hoặc mã phiên không hợp lệ.', 'invalid_history_query');
  }
  if (!pool) return sendJsonError(res, 503, 'Máy chủ chưa kết nối Neon Database.', 'database_not_configured');
  try {
    await pool.query(
      'DELETE FROM public.ai_messages WHERE user_id = $1 AND course = $2 AND session_id = $3',
      [req.auth.userId, course, sessionId]
    );
    return res.json({ ok: true });
  } catch {
    return sendJsonError(res, 500, 'Không xóa được hội thoại.', 'history_delete_failed');
  }
});

app.post('/api/ai/chat', requireAuth, async (req, res) => {
  if (!pool || !openai) return sendJsonError(res, 503, 'AI Tutor chưa được cấu hình đầy đủ trên Render.', 'service_not_configured');

  const body = req.body || {};
  const course = String(body.course || '').toLowerCase();
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  const sessionId = String(body.sessionId || '');
  const includeRomaji = body.includeRomaji === true;

  if (!validateCourse(course)) return sendJsonError(res, 400, 'Ngôn ngữ học không hợp lệ.', 'invalid_course');
  if (!validateSessionId(sessionId)) return sendJsonError(res, 400, 'Mã phiên trò chuyện không hợp lệ.', 'invalid_session');
  if (!message) return sendJsonError(res, 400, 'Hãy nhập câu hỏi trước khi gửi.', 'empty_message');
  if (message.length > MAX_MESSAGE_CHARS) return sendJsonError(res, 413, `Câu hỏi không được vượt quá ${MAX_MESSAGE_CHARS} ký tự.`, 'message_too_long');

  const role = await getUserRole(req.auth.email);
  const limit = dailyLimit(role);
  let reserved = false;
  let savedUserMessageId = null;

  try {
    const reservation = await reserveDailyRequest(req.auth.userId, limit);
    if (!reservation) {
      return sendJsonError(res, 429, `Bạn đã sử dụng hết ${limit} lượt AI hôm nay. Lượt mới sẽ được mở lại vào ngày mai.`, 'daily_limit_reached');
    }
    reserved = true;

    const inserted = await pool.query(
      `INSERT INTO public.ai_messages (user_id, course, session_id, role, content, context_type)
       VALUES ($1, $2, $3, 'user', $4, 'chat') RETURNING id`,
      [req.auth.userId, course, sessionId, message]
    );
    savedUserMessageId = inserted.rows[0]?.id;

    const history = await pool.query(
      `SELECT role, content
         FROM public.ai_messages
        WHERE user_id = $1 AND course = $2 AND session_id = $3
        ORDER BY created_at DESC, id DESC
        LIMIT 12`,
      [req.auth.userId, course, sessionId]
    );
    const input = history.rows.reverse().map((row) => ({ role: row.role, content: row.content }));
    const instructions = COURSE_PROMPTS[course] + (course === 'jp'
      ? `\nTùy chọn hiện tại: ${includeRomaji ? 'được phép kèm Romaji khi hữu ích' : 'không kèm Romaji, ưu tiên Kanji và Hiragana/Furigana'}.`
      : '');

    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let answer = '';
    let usage = null;
    try {
      const stream = await openai.responses.create({
        model: OPENAI_MODEL,
        instructions,
        input,
        stream: true,
        store: false,
        max_output_tokens: MAX_OUTPUT_TOKENS
      });

      for await (const event of stream) {
        if (event.type === 'response.output_text.delta' && typeof event.delta === 'string') {
          answer += event.delta;
          sse(res, { type: 'delta', text: event.delta });
        } else if (event.type === 'response.completed') {
          usage = event.response?.usage || null;
        } else if (event.type === 'response.failed' || event.type === 'error') {
          throw new Error(event.response?.error?.message || event.error?.message || 'OpenAI không thể hoàn thành câu trả lời.');
        }
      }

      if (!answer.trim()) throw new Error('AI chưa tạo được nội dung trả lời. Vui lòng thử lại.');
      await pool.query(
        `INSERT INTO public.ai_messages (user_id, course, session_id, role, content, context_type)
         VALUES ($1, $2, $3, 'assistant', $4, 'chat')`,
        [req.auth.userId, course, sessionId, answer]
      );
      const totalTokens = Number(usage?.total_tokens || (Number(usage?.input_tokens || 0) + Number(usage?.output_tokens || 0)));
      // Trả lời đã được lưu; lỗi thống kê token không được làm mất câu trả lời của học viên.
      await addTokenUsage(req.auth.userId, totalTokens).catch(() => {});
      let remaining = Math.max(0, limit - Number(reservation.request_count || 1));
      try { remaining = (await readUsage(req.auth.userId, limit)).remaining; } catch (_) {}
      sse(res, { type: 'done', usage: { totalTokens }, remaining, limit });
      return res.end();
    } catch (error) {
      console.error('AI provider/request failed:', error?.status || error?.name || 'unknown');
      if (savedUserMessageId !== null) {
        await pool.query('DELETE FROM public.ai_messages WHERE id = $1 AND user_id = $2', [savedUserMessageId, req.auth.userId]).catch(() => {});
      }
      if (reserved) await releaseDailyRequest(req.auth.userId);
      if (!res.headersSent) {
        return sendJsonError(res, 502, 'AI Tutor hiện chưa trả lời được. Vui lòng thử lại sau.', 'ai_provider_error');
      }
      sse(res, { type: 'error', message: 'AI Tutor hiện chưa trả lời được. Vui lòng thử lại sau.' });
      return res.end();
    }
  } catch (error) {
    if (savedUserMessageId !== null) {
      await pool.query('DELETE FROM public.ai_messages WHERE id = $1 AND user_id = $2', [savedUserMessageId, req.auth.userId]).catch(() => {});
    }
    if (reserved) await releaseDailyRequest(req.auth.userId);
    return sendJsonError(res, 500, 'Không thể xử lý yêu cầu AI lúc này. Vui lòng thử lại.', 'chat_failed');
  }
});

app.use((error, _req, res, _next) => {
  if (res.headersSent) return res.end();
  if (error?.type === 'entity.too.large') return sendJsonError(res, 413, 'Dữ liệu gửi lên quá lớn.', 'payload_too_large');
  return sendJsonError(res, 500, 'Máy chủ gặp lỗi không xác định.', 'internal_error');
});

const server = app.listen(PORT, () => {
  console.log(`LanguagePark AI Tutor API listening on port ${PORT}`);
});

async function shutdown() {
  server.close();
  if (pool) await pool.end().catch(() => {});
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
