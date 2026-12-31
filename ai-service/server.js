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
const APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Ho_Chi_Minh';
const OPENAI_MODEL = String(process.env.OPENAI_MODEL || '').trim();
const DAILY_LIMIT = readInt(process.env.AI_DAILY_LIMIT, 5, 1, 20);
const GLOBAL_DAILY_LIMIT = readInt(process.env.AI_GLOBAL_DAILY_LIMIT, 10, 1, 50);
const MAX_CONTEXT_CHARS = readInt(process.env.AI_MAX_CONTEXT_CHARS, 3600, 500, 6000);
const MAX_OUTPUT_TOKENS = readInt(process.env.AI_MAX_OUTPUT_TOKENS, 250, 100, 300);
const MAX_INPUT_FIELD_CHARS = Object.freeze({
  question: 700,
  selectedAnswer: 350,
  correctAnswer: 350,
  lessonExplanation: 800,
  sourceText: 1100,
  relatedContent: 500
});
const ALLOWED_COURSES = new Set(['en', 'zh', 'jp']);
const ALLOWED_ACTIVITIES = new Set(['quiz', 'reading', 'listening', 'grammar']);
const ALLOWED_BODY_KEYS = new Set(['course', 'activity', ...Object.keys(MAX_INPUT_FIELD_CHARS)]);

const AUTH_BASE_URL = String(process.env.NEON_AUTH_BASE_URL || '').trim();
const AUTH_JWKS_URL = String(process.env.NEON_AUTH_JWKS_URL || (AUTH_BASE_URL
  ? `${AUTH_BASE_URL.replace(/\/+$/, '')}/.well-known/jwks.json`
  : '')).trim();
let AUTH_ORIGIN = '';
let jwks = null;
try {
  if (AUTH_BASE_URL) AUTH_ORIGIN = new URL(AUTH_BASE_URL).origin;
  if (AUTH_JWKS_URL) jwks = createRemoteJWKSet(new URL(AUTH_JWKS_URL));
} catch {
  AUTH_ORIGIN = '';
  jwks = null;
}

const ALLOWED_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS || 'https://languagepark.onrender.com,http://localhost:5500,http://127.0.0.1:5500')
    .split(',').map((value) => value.trim()).filter(Boolean)
);

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 4,
      idleTimeoutMillis: 20000,
      connectionTimeoutMillis: 8000,
      statement_timeout: 12000
    })
  : null;

// Không có model mặc định: phải cấu hình OPENAI_MODEL rõ ràng trước khi API được bật.
// maxRetries=0 để SDK không tự gửi lại request có thể phát sinh thêm chi phí.
const openai = process.env.OPENAI_API_KEY && OPENAI_MODEL
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 45000, maxRetries: 0 })
  : null;

function readInt(value, fallback, min, max) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(parsed)));
}

function sendJsonError(res, status, message, code, extra = {}) {
  return res.status(status).json({ error: code || 'request_error', message, ...extra });
}

// CORS chỉ kiểm soát trình duyệt; mọi API riêng vẫn bắt buộc JWT hợp lệ.
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return sendJsonError(res, 403, 'Trang web này chưa được cho phép truy cập trợ giảng AI.', 'origin_not_allowed');
  }
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Max-Age', '86400');
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});

app.use(express.json({ limit: '10kb', strict: true }));

const ipLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'rate_limited', message: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.' }
});
app.use('/api/ai', ipLimiter);

async function requireAuth(req, res, next) {
  if (!jwks || !AUTH_ORIGIN) {
    return sendJsonError(res, 503, 'Máy chủ chưa được cấu hình Neon Auth.', 'auth_not_configured');
  }
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return sendJsonError(res, 401, 'Vui lòng đăng nhập LanguagePark để dùng trợ giảng AI.', 'missing_token');
  }

  try {
    const { payload } = await jwtVerify(match[1], jwks, {
      issuer: AUTH_ORIGIN,
      audience: AUTH_ORIGIN,
      algorithms: ['EdDSA']
    });
    if (typeof payload.sub !== 'string' || !payload.sub.trim()) throw new Error('JWT missing subject');
    req.auth = { userId: payload.sub };
    return next();
  } catch {
    return sendJsonError(res, 401, 'Phiên đăng nhập hết hạn hoặc không hợp lệ. Hãy đăng nhập lại.', 'invalid_token');
  }
}

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, maxLength);
}

function validateExplainRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Nội dung yêu cầu không hợp lệ.' };
  }
  const unknownKeys = Object.keys(body).filter((key) => !ALLOWED_BODY_KEYS.has(key));
  if (unknownKeys.length) {
    return { error: 'Trợ giảng chỉ nhận ngữ cảnh bài học, không nhận câu hỏi tự do.', code: 'free_form_not_supported' };
  }

  const course = String(body.course || '').toLowerCase();
  const activity = String(body.activity || '').toLowerCase();
  if (!ALLOWED_COURSES.has(course) || !ALLOWED_ACTIVITIES.has(activity)) {
    return { error: 'Khóa học hoặc dạng bài chưa được hỗ trợ.', code: 'invalid_learning_context' };
  }

  const context = { course, activity };
  for (const [field, maxLength] of Object.entries(MAX_INPUT_FIELD_CHARS)) {
    context[field] = cleanText(body[field], maxLength);
  }
  if (!context.question || !context.selectedAnswer || !context.correctAnswer) {
    return { error: 'Thiếu câu hỏi hoặc đáp án để giải thích lỗi sai.', code: 'incomplete_learning_context' };
  }
  if (context.selectedAnswer === context.correctAnswer) {
    return { error: 'AI chỉ được gọi khi câu trả lời của bạn chưa chính xác.', code: 'answer_not_incorrect' };
  }

  const totalChars = Object.values(context).reduce((sum, value) => sum + (typeof value === 'string' ? value.length : 0), 0);
  if (totalChars > MAX_CONTEXT_CHARS) {
    return { error: 'Ngữ cảnh bài học quá dài. Hãy rút gọn nội dung rồi thử lại.', code: 'context_too_long' };
  }
  return { context };
}

async function readUserUsage(userId) {
  const result = await pool.query(
    `SELECT request_count, token_count
       FROM public.ai_usage_daily
      WHERE user_id = $1
        AND usage_date = (NOW() AT TIME ZONE $2)::date
      LIMIT 1`,
    [userId, APP_TIMEZONE]
  );
  const requestCount = Number(result.rows[0]?.request_count || 0);
  return {
    requestCount,
    tokenCount: Number(result.rows[0]?.token_count || 0),
    limit: DAILY_LIMIT,
    remaining: Math.max(0, DAILY_LIMIT - requestCount)
  };
}

// Đặt chỗ đồng thời trong cùng transaction: không thể vượt quota do gửi nhiều request cùng lúc.
async function reserveDailyUsage(userId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const userReservation = await client.query(
      `INSERT INTO public.ai_usage_daily (user_id, usage_date, request_count, token_count)
       VALUES ($1, (NOW() AT TIME ZONE $3)::date, 1, 0)
       ON CONFLICT (user_id, usage_date)
       DO UPDATE SET request_count = public.ai_usage_daily.request_count + 1
         WHERE public.ai_usage_daily.request_count < $2
       RETURNING request_count`,
      [userId, DAILY_LIMIT, APP_TIMEZONE]
    );
    if (!userReservation.rows[0]) {
      await client.query('ROLLBACK');
      return { allowed: false, reason: 'user_limit' };
    }

    const globalReservation = await client.query(
      `INSERT INTO public.ai_system_usage_daily (usage_date, request_count, token_count)
       VALUES ((NOW() AT TIME ZONE $2)::date, 1, 0)
       ON CONFLICT (usage_date)
       DO UPDATE SET request_count = public.ai_system_usage_daily.request_count + 1
         WHERE public.ai_system_usage_daily.request_count < $1
       RETURNING request_count`,
      [GLOBAL_DAILY_LIMIT, APP_TIMEZONE]
    );
    if (!globalReservation.rows[0]) {
      await client.query('ROLLBACK');
      return { allowed: false, reason: 'global_limit' };
    }

    await client.query('COMMIT');
    return { allowed: true, requestCount: Number(userReservation.rows[0].request_count) };
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function addTokenUsage(userId, tokens) {
  const count = Math.max(0, Math.floor(Number(tokens) || 0));
  if (!count) return;
  await pool.query(
    `UPDATE public.ai_usage_daily
        SET token_count = token_count + $3
      WHERE user_id = $1 AND usage_date = (NOW() AT TIME ZONE $2)::date`,
    [userId, APP_TIMEZONE, count]
  );
  await pool.query(
    `UPDATE public.ai_system_usage_daily
        SET token_count = token_count + $2
      WHERE usage_date = (NOW() AT TIME ZONE $1)::date`,
    [APP_TIMEZONE, count]
  );
}

const COURSE_INSTRUCTIONS = {
  en: [
    'Bạn là trợ giảng English Path của LanguagePark, hỗ trợ tiếng Anh nền tảng và IELTS.',
    'Chỉ phân tích câu trả lời sai trong ngữ cảnh được cung cấp. Không mở rộng thành chatbot, không tạo bài tập mới và không trả lời yêu cầu ngoài bài học.',
    'Giải thích bằng tiếng Việt đơn giản: vì sao lựa chọn của người học chưa đúng, vì sao đáp án đúng phù hợp, và một mẹo nhớ ngắn. Khi liên quan đến từ vựng, có thể kèm từ loại và IPA nếu đủ căn cứ.',
    'Không tự suy đoán nội dung không có trong đề. Nếu dữ kiện chưa đủ, hãy nói rõ điều đó. Giữ câu trả lời ngắn, tối đa khoảng 130 từ.'
  ].join('\n'),
  zh: [
    'Bạn là trợ giảng HSK Path của LanguagePark.',
    'Chỉ phân tích câu trả lời sai trong ngữ cảnh được cung cấp. Không mở rộng thành chatbot, không tạo bài tập mới và không trả lời yêu cầu ngoài bài học.',
    'Giải thích bằng tiếng Việt đơn giản. Với tiếng Trung, trình bày chữ Hán, Pinyin có dấu thanh và nghĩa tiếng Việt; chỉ thêm âm Hán-Việt khi phù hợp, không bịa cách đọc.',
    'Nêu vì sao đáp án người học chọn chưa đúng, vì sao đáp án đúng phù hợp, và một mẹo nhớ ngắn. Không suy đoán dữ kiện ngoài đề. Giữ câu trả lời ngắn, tối đa khoảng 130 từ.'
  ].join('\n'),
  jp: [
    'Bạn là trợ giảng JLPT N5 Path của LanguagePark.',
    'Chỉ phân tích câu trả lời sai trong ngữ cảnh được cung cấp. Không mở rộng thành chatbot, không tạo bài tập mới và không trả lời yêu cầu ngoài bài học.',
    'Giải thích bằng tiếng Việt đơn giản. Với tiếng Nhật, kèm Kanji và cách đọc Hiragana/Furigana khi có trong ngữ cảnh; Romaji không bắt buộc.',
    'Nêu vì sao đáp án người học chọn chưa đúng, vì sao đáp án đúng phù hợp, và một mẹo nhớ ngắn. Không suy đoán dữ kiện ngoài đề. Giữ câu trả lời ngắn, tối đa khoảng 130 từ.'
  ].join('\n')
};

function makeLearningInput(context) {
  return [
    `Hoạt động: ${context.activity}`,
    `Câu hỏi: ${context.question}`,
    `Đáp án người học chọn: ${context.selectedAnswer}`,
    `Đáp án đúng: ${context.correctAnswer}`,
    context.lessonExplanation ? `Lời giải có sẵn trên website: ${context.lessonExplanation}` : '',
    context.sourceText ? `Đoạn văn/ngữ liệu liên quan: ${context.sourceText}` : '',
    context.relatedContent ? `Nội dung bài học liên quan: ${context.relatedContent}` : ''
  ].filter(Boolean).join('\n\n');
}

// Render liveness luôn 200 để Render không khởi động lại service khi API chưa được bật.
app.get('/healthz', (_req, res) => res.status(200).json({ ok: true, service: 'languagepark-ai-tutor' }));

app.get('/health', async (_req, res) => {
  let database = false;
  if (pool) {
    try {
      const result = await pool.query(
        `SELECT to_regclass('public.ai_usage_daily') AS user_usage,
                to_regclass('public.ai_system_usage_daily') AS system_usage`
      );
      database = Boolean(result.rows[0]?.user_usage && result.rows[0]?.system_usage);
    } catch {
      database = false;
    }
  }
  const authConfigured = Boolean(jwks && AUTH_ORIGIN);
  const openaiConfigured = Boolean(openai && OPENAI_MODEL);
  const ready = Boolean(database && authConfigured && openaiConfigured);
  return res.status(ready ? 200 : 503).json({
    ok: ready,
    service: 'languagepark-ai-tutor',
    database,
    neonAuthConfigured: authConfigured,
    openaiConfigured,
    contextualOnly: true,
    dailyUserLimit: DAILY_LIMIT,
    dailyGlobalLimit: GLOBAL_DAILY_LIMIT,
    maxOutputTokens: MAX_OUTPUT_TOKENS
  });
});

app.get('/api/ai/usage', requireAuth, async (req, res) => {
  if (!pool) return sendJsonError(res, 503, 'Máy chủ chưa kết nối Neon Database.', 'database_not_configured');
  try {
    return res.json(await readUserUsage(req.auth.userId));
  } catch {
    return sendJsonError(res, 503, 'Chưa đọc được hạn mức AI. Hệ thống chưa gọi OpenAI.', 'usage_read_failed');
  }
});

app.post('/api/ai/explain', requireAuth, async (req, res) => {
  const validated = validateExplainRequest(req.body);
  if (validated.error) {
    return sendJsonError(res, 400, validated.error, validated.code || 'invalid_request');
  }
  if (!pool) return sendJsonError(res, 503, 'Máy chủ chưa kết nối Neon Database. AI chưa được gọi.', 'database_not_configured');
  if (!openai) {
    return sendJsonError(res, 503, 'OpenAI API chưa được bật. Chưa phát sinh yêu cầu tính phí.', 'openai_not_configured');
  }

  let reservation;
  try {
    reservation = await reserveDailyUsage(req.auth.userId);
  } catch {
    return sendJsonError(res, 503, 'Không kiểm tra được hạn mức. Hệ thống đã dừng trước khi gọi OpenAI.', 'quota_check_failed');
  }

  if (!reservation.allowed) {
    if (reservation.reason === 'user_limit') {
      return sendJsonError(res, 429, `Bạn đã dùng hết ${DAILY_LIMIT} lượt trợ giảng AI hôm nay. Lượt mới sẽ mở lại vào ngày mai.`, 'daily_limit_reached', {
        limit: DAILY_LIMIT,
        remaining: 0
      });
    }
    return sendJsonError(res, 429, 'LanguagePark đã chạm giới hạn AI toàn hệ thống trong hôm nay. Vui lòng quay lại ngày mai.', 'system_daily_limit_reached', {
      systemLimitReached: true
    });
  }

  // Không tự động thử lại khi OpenAI lỗi. Lượt đã đặt chỗ vẫn được tính để tránh lặp request có thể tính phí.
  try {
    const response = await openai.responses.create({
      model: OPENAI_MODEL,
      instructions: COURSE_INSTRUCTIONS[validated.context.course],
      input: makeLearningInput(validated.context),
      max_output_tokens: MAX_OUTPUT_TOKENS,
      store: false
    });
    const answer = String(response.output_text || '').trim();
    if (!answer) {
      return sendJsonError(res, 502, 'AI chưa tạo được lời giải. Lượt này đã được tính vào hạn mức để tránh gửi lặp ngoài ý muốn.', 'empty_ai_response');
    }

    const usage = response.usage || {};
    const totalTokens = Number(usage.total_tokens || (Number(usage.input_tokens || 0) + Number(usage.output_tokens || 0)));
    await addTokenUsage(req.auth.userId, totalTokens).catch(() => {});
    const currentUsage = await readUserUsage(req.auth.userId).catch(() => ({
      requestCount: reservation.requestCount,
      tokenCount: totalTokens,
      limit: DAILY_LIMIT,
      remaining: Math.max(0, DAILY_LIMIT - reservation.requestCount)
    }));

    return res.json({
      ok: true,
      answer,
      usage: currentUsage
    });
  } catch (error) {
    // Không log nội dung bài học, JWT hay API key.
    console.error('AI explanation request failed:', error?.status || error?.name || 'unknown_error');
    return sendJsonError(res, 502, 'AI đang gặp sự cố. Lượt yêu cầu này đã được tính vào hạn mức; vui lòng kiểm tra trước khi thử lại.', 'ai_provider_failed');
  }
});

app.use((error, _req, res, _next) => {
  if (error && error.type === 'entity.too.large') {
    return sendJsonError(res, 413, 'Dữ liệu gửi lên quá lớn.', 'payload_too_large');
  }
  return sendJsonError(res, 500, 'Máy chủ AI gặp lỗi nội bộ.', 'internal_error');
});

const server = app.listen(PORT, () => {
  console.log(`LanguagePark contextual AI service listening on port ${PORT}`);
});

function shutdown() {
  server.close(() => {
    if (pool) pool.end().finally(() => process.exit(0));
    else process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
