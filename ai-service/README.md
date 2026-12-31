# LanguagePark AI Tutor API

Node.js + Express service chạy riêng trên Render Web Service. API key OpenAI và DATABASE_URL chỉ nằm trong Environment của Render.

## Render settings

- Service type: **Web Service**
- Name: `languagepark-ai-tutor`
- Root Directory: `ai-service`
- Runtime: Node
- Build Command: `npm install`
- Start Command: `npm start`
- Health Check Path: `/health`

Sau khi tạo đúng tên `languagepark-ai-tutor`, URL mặc định sẽ là `https://languagepark-ai-tutor.onrender.com`. Frontend hiện gọi URL này. Nếu bạn đặt tên khác, sửa `AI_API_BASE` trong `assets/js/shared/ai-client.js` trước khi deploy Static Site.

## Environment variables

Thiết lập các biến trong Render → Web Service → Environment:

- `OPENAI_API_KEY`: API key lấy từ OpenAI Platform. Không commit key vào GitHub.
- `OPENAI_MODEL`: mặc định `gpt-6-luna`.
- `DATABASE_URL`: connection string PostgreSQL từ Neon Console (nên dùng pooled connection string).
- `NEON_AUTH_BASE_URL`: Neon Auth URL hiện có trong `assets/js/shared/neon-client.js` (xem `.env.example`).
- `NEON_AUTH_JWKS_URL`: `${NEON_AUTH_BASE_URL}/.well-known/jwks.json`.
- `ALLOWED_ORIGINS`: phân tách bằng dấu phẩy; gồm domain LanguagePark và origin Live Server đang sử dụng.
- `AI_MEMBER_DAILY_LIMIT`: mặc định 15.
- `AI_ADMIN_DAILY_LIMIT`: mặc định 60.
- `AI_MAX_MESSAGE_CHARS`: mặc định 3000.
- `AI_MAX_OUTPUT_TOKENS`: mặc định 900.
- `APP_TIMEZONE`: mặc định `Asia/Ho_Chi_Minh`.

Issuer và audience của Managed Neon Auth được kiểm tra theo origin của `NEON_AUTH_BASE_URL`. JWT được xác minh bằng JWKS với thuật toán EdDSA.

## Database setup

Mở Neon Console → SQL Editor, chọn đúng project/branch/database mà website đang sử dụng, chạy toàn bộ nội dung `sql/001_ai_tutor.sql` một lần.

Backend cũng đọc `public.user_profiles(email, role)` để nhận diện ADMIN. Nếu không tìm thấy profile, người dùng nhận hạn mức MEMBER. `user_id` luôn lấy từ claim `sub` trong JWT đã xác minh.

## Endpoints

- `GET /health`: kiểm tra service/DB (không trả bí mật).
- `GET /api/ai/usage`: số lượt còn lại trong ngày.
- `GET /api/ai/history?course=en&sessionId=<uuid>`: lịch sử phiên của chính người gọi.
- `DELETE /api/ai/history`: xóa một phiên của chính người gọi.
- `POST /api/ai/chat`: stream câu trả lời dạng SSE.

Các API chat/history/usage đều cần `Authorization: Bearer <Neon Auth JWT>`.

## Local development

```bash
cd ai-service
cp .env.example .env
# Điền biến môi trường thật trong .env cục bộ, không commit file này.
npm install
npm start
```

Local frontend dùng Live Server; thêm origin chính xác (ví dụ `http://127.0.0.1:5500`) vào `ALLOWED_ORIGINS`. Frontend cần trỏ `AI_API_BASE` tới `http://localhost:10000` khi phát triển local.
