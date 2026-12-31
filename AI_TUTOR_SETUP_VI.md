# LanguagePark AI — trợ giảng theo ngữ cảnh

## 1. Thay đổi đã chốt

LanguagePark **không còn chatbot hỏi đáp tự do** và không còn nút AI nổi cố định trên màn hình.

AI chỉ xuất hiện bên cạnh một câu trả lời sai trong hoạt động học. Người học phải chủ động nhấn **“AI giải thích lỗi sai này”**. Nếu không nhấn nút, website không gọi OpenAI.

Các điểm đã tích hợp trong bản này:

- English / IELTS: quiz bài học, Reading và Listening.
- 中文 / HSK: quiz bài học và câu hỏi Reading.
- 日本語 / JLPT: quiz bài học, Grammar, Listening và Reading.

AI giải thích ngắn bằng tiếng Việt. Với HSK, câu trả lời được hướng dẫn kèm chữ Hán và Pinyin có dấu thanh; với JLPT, ưu tiên Kanji và cách đọc Hiragana/Furigana khi có dữ kiện.

## 2. Hạn mức và bảo vệ chi phí

Mặc định trong Backend:

| Kiểm soát | Mặc định |
|---|---:|
| Mỗi tài khoản | 5 lượt/ngày |
| Toàn bộ LanguagePark | 10 lượt/ngày |
| Ngữ cảnh gửi lên | Tối đa 3.600 ký tự |
| Đầu ra AI | Tối đa 250 token |
| Giới hạn theo IP | 20 yêu cầu / 15 phút |

Hạn mức tài khoản dùng chung IELTS, HSK và JLPT. Backend kiểm tra JWT, sau đó đặt chỗ đồng thời cho cả quota tài khoản và quota toàn hệ thống trong Neon. Nếu không đặt được lượt, database lỗi, hoặc OpenAI chưa cấu hình thì backend dừng trước khi gọi OpenAI.

Không có tự động retry ở OpenAI SDK. Một lượt đã đặt chỗ vẫn bị tính nếu nhà cung cấp gặp lỗi, vì không thể chắc chắn request đã được xử lý hay chưa. Điều này tránh người dùng bấm gửi lặp lại nhiều lần và phát sinh các request tính phí ngoài dự kiến.

Các hạn mức làm giảm rủi ro nhưng không thể cam kết chi phí chính xác tuyệt đối. Khi bật API thật, hãy đặt mức chi tiêu dự án thấp trên OpenAI Platform và theo dõi Usage.

## 3. Cấu hình Neon — việc cần làm trước khi bật OpenAI

Bảng `ai_usage_daily` và `ai_messages` ban đầu đã được tạo. Bản trợ giảng theo ngữ cảnh này không còn lưu lịch sử hội thoại; bảng `ai_messages` được giữ lại nhưng không sử dụng.

Cần tạo thêm bảng giới hạn toàn hệ thống:

1. Mở Neon Console → đúng project, branch và database của LanguagePark → SQL Editor.
2. Mở file `ai-service/sql/002_ai_tutor_system_limits.sql`.
3. Chạy toàn bộ nội dung file.
4. Kiểm tra bằng câu lệnh:

```sql
SELECT to_regclass('public.ai_system_usage_daily') AS ai_system_usage_daily;
```

Kết quả phải là `ai_system_usage_daily`. Không cần chạy lại file `001_ai_tutor.sql`.

## 4. Backend trên Render

Tạo một Web Service riêng:

| Trường | Giá trị |
|---|---|
| Name | `languagepark-ai-tutor` |
| Runtime | Node |
| Branch | `main` |
| Root Directory | `ai-service` |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Health Check Path | `/healthz` |

Chọn gói Free trong giai đoạn thử nghiệm nếu tài khoản Render còn cho phép. Gói Free có thể ngủ khi không có truy cập; đây là giới hạn vận hành của Render, không phải lỗi AI.

## 5. Environment Variables trên Render

Thêm các biến sau tại Render → Web Service → Environment:

| Tên biến | Giá trị |
|---|---|
| `DATABASE_URL` | Pooled connection string từ Neon |
| `NEON_AUTH_BASE_URL` | URL Neon Auth đang dùng trong `assets/js/shared/neon-client.js` |
| `NEON_AUTH_JWKS_URL` | JWKS URL tương ứng, thường là `${NEON_AUTH_BASE_URL}/.well-known/jwks.json` |
| `ALLOWED_ORIGINS` | `https://languagepark.onrender.com` và origin local nếu thật sự cần |
| `AI_DAILY_LIMIT` | `5` |
| `AI_GLOBAL_DAILY_LIMIT` | `10` |
| `AI_MAX_CONTEXT_CHARS` | `3600` |
| `AI_MAX_OUTPUT_TOKENS` | `250` |
| `APP_TIMEZONE` | `Asia/Ho_Chi_Minh` |
| `OPENAI_API_KEY` | Để trống trong lúc kiểm tra ban đầu |
| `OPENAI_MODEL` | Để trống trong lúc kiểm tra ban đầu |

**Chưa nhập API Key OpenAI ở giai đoạn này.** Code không có model mặc định; khi cả `OPENAI_API_KEY` và `OPENAI_MODEL` chưa được khai báo, Backend trả về trạng thái chưa cấu hình và không gọi OpenAI.

Không bao giờ đưa `OPENAI_API_KEY` hoặc `DATABASE_URL` vào HTML, JavaScript frontend, ảnh chụp hoặc GitHub.

## 6. Kiểm tra trước khi bật AI thật

- `/healthz` phải trả HTTP 200 để Render biết tiến trình đang chạy.
- `/health` sẽ chưa sẵn sàng khi chưa nhập OpenAI API Key/model. Đây là trạng thái có chủ ý ở bước đầu.
- Xác nhận Neon đã có bảng `ai_usage_daily` và `ai_system_usage_daily`.
- Xác nhận `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL` và `DATABASE_URL` lấy từ đúng project/branch.
- Kiểm tra frontend không còn nút AI nổi và không còn ô chat tự do; chỉ có nút giải thích cạnh đáp án sai.

Chỉ sau khi các bước trên đã được xác nhận mới chọn model trong danh mục OpenAI hiện hành, đặt `OPENAI_MODEL`, thêm API Key và bật AI thật. Không chọn model ID từ tài liệu cũ hoặc tự đoán tên model.

## 7. API hiện tại

- `GET /healthz`: liveness check cho Render.
- `GET /health`: kiểm tra cấu hình dịch vụ.
- `GET /api/ai/usage`: đọc hạn mức của tài khoản đã đăng nhập.
- `POST /api/ai/explain`: giải thích một đáp án sai với ngữ cảnh có giới hạn.

Endpoint chat tự do, lịch sử chat và giao diện composer đã được loại bỏ khỏi luồng frontend/backend hiện tại.
