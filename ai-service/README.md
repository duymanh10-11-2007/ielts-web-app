# LanguagePark Contextual AI Service

Node.js + Express backend for short, lesson-specific AI explanations. This is **not a free-form chatbot**: the only AI generation endpoint explains a selected wrong answer in the current IELTS, HSK, or JLPT activity.

The OpenAI key and Neon database connection string belong only in Render Environment Variables. They must never be placed in frontend JavaScript or committed to GitHub.

## Render settings

- Service type: **Web Service**
- Name: `languagepark-ai-tutor`
- Root Directory: `ai-service`
- Runtime: Node
- Build Command: `npm install`
- Start Command: `npm start`
- Health Check Path: `/healthz`

The frontend currently calls `https://languagepark-ai-tutor.onrender.com`. If the Render service gets another name, update `API_BASE` in `assets/js/shared/ai-client.js` before deploying the static site.

## Environment variables

Configure these in Render → Web Service → Environment:

- `DATABASE_URL`: pooled PostgreSQL connection string from the correct Neon project/branch.
- `NEON_AUTH_BASE_URL`: Managed Neon Auth base URL used by the website.
- `NEON_AUTH_JWKS_URL`: the matching JWKS endpoint.
- `ALLOWED_ORIGINS`: comma-separated exact website origins.
- `AI_DAILY_LIMIT`: default `5` contextual explanations per account per Vietnam day.
- `AI_GLOBAL_DAILY_LIMIT`: default `10` explanations across the entire website per Vietnam day.
- `AI_MAX_CONTEXT_CHARS`: default `3600` characters for all supplied lesson context.
- `AI_MAX_OUTPUT_TOKENS`: default `250` output tokens.
- `APP_TIMEZONE`: default `Asia/Ho_Chi_Minh`.
- `OPENAI_API_KEY` and `OPENAI_MODEL`: leave empty while checking database/auth/quotas. Set both only when the safeguards have been checked and a model has been selected in the OpenAI model catalogue.

There is intentionally no model ID fallback. If either OpenAI setting is empty, the backend refuses the request before reserving quota or calling OpenAI.

## Database setup

The project already has `public.ai_usage_daily` and `public.ai_messages`. The contextual assistant no longer uses chat history, so `ai_messages` is retained but not read or written by this version.

Run `sql/002_ai_tutor_system_limits.sql` once in the same Neon database used by `DATABASE_URL`. It creates the global daily counter table required by the backend. Do not rerun or replace the already completed initial schema just to apply this migration.

## Safeguards

1. The browser sends only a bounded learning context: course, activity, question, selected answer, correct answer, and optional lesson/source text. Extra fields, including a free-form `message`, are rejected.
2. All AI requests require a verified Neon Auth JWT. `user_id` is taken from the JWT `sub`, never from the browser body.
3. User and site-wide request slots are reserved in one PostgreSQL transaction before OpenAI is called. Parallel requests cannot bypass those counters.
4. Default limits are 5 requests/account/day and 10 requests/site/day, shared by English, Chinese, and Japanese.
5. The model output is capped at 250 tokens by default; the request context is capped at 3,600 characters.
6. The OpenAI SDK has automatic retries disabled. Failed provider attempts still consume the reserved request slot, avoiding accidental repeated billable calls.
7. Responses API requests use `store: false`. No multi-turn chat or previous-response state is used.
8. If quota checks or the database are unavailable, the backend stops before calling OpenAI.

These controls reduce exposure but do not guarantee an exact monetary ceiling. Set a low OpenAI project spend limit, turn Auto Recharge off, and monitor API usage before allowing real users.

## Endpoints

- `GET /healthz`: Render liveness endpoint; returns 200 while the process is running.
- `GET /health`: configuration diagnostics; returns ready only when Neon DB tables, Neon Auth and OpenAI settings are present.
- `GET /api/ai/usage`: authenticated account usage for today (read-only; no OpenAI call).
- `POST /api/ai/explain`: authenticated, context-only explanation of a wrong answer.

There is no `/api/ai/chat`, free-text composer, conversation history, or public model endpoint.

## Local development

```bash
cd ai-service
cp .env.example .env
# Add local values only to .env; keep it out of Git.
npm install
npm run check
npm start
```

For a local frontend, add its exact origin to `ALLOWED_ORIGINS`. The website can set `window.LP_AI_API_BASE = 'http://localhost:10000'` before `ai-client.js` is loaded. Keep `OPENAI_API_KEY` empty until database, auth and quota checks are confirmed.
