# LanguagePark AI Tutor — hướng dẫn cài đặt Giai đoạn 0 + 1

Tài liệu này đi kèm bản cập nhật dự án. Làm đúng thứ tự bên dưới; giao diện chat có thể xuất hiện sau khi Static Site deploy, nhưng AI chỉ trả lời khi Web Service, OpenAI và Neon được cấu hình đầy đủ.

## A. Những gì đã được thêm vào dự án

### Trên website (frontend)

- `assets/css/ai-tutor.css`: giao diện Drawer trượt bên phải, màu xanh LanguagePark, hỗ trợ sáng/tối và điện thoại.
- `assets/js/shared/ai-client.js`: lấy JWT từ Neon Auth, gọi API Proxy và đọc câu trả lời streaming.
- `assets/js/shared/ai-tutor.js`: cửa sổ chat chung cho English / 中文 / 日本語, lịch sử riêng theo ngôn ngữ, xóa hội thoại và tùy chọn Romaji cho Japanese Path.
- `assets/js/shared/neon-client.js`: bổ sung hàm công khai `getAccessToken()` để lấy JWT ngắn hạn do Neon Auth cấp; không lưu khóa API AI ở frontend.
- `index.html`, `zh.html`, `jp.html`: nạp CSS và JavaScript AI Tutor.
- `sw.js`: tăng phiên bản cache và đưa các file AI Tutor vào precache. API AI không được đưa vào cache.

### Trên backend

Thư mục `ai-service/` là một Node.js + Express Web Service riêng. Backend:

1. Xác minh JWT Neon Auth bằng JWKS, issuer, audience và EdDSA.
2. Lấy `user_id` từ claim `sub`, không nhận `user_id` từ trình duyệt.
3. Chỉ cho phép origin được liệt kê trong `ALLOWED_ORIGINS`.
4. Đọc role từ `public.user_profiles`; không tìm thấy profile thì áp dụng hạn mức MEMBER.
5. Giới hạn mặc định 15 lượt/ngày cho MEMBER và 60 lượt/ngày cho ADMIN.
6. Gọi OpenAI Responses API và stream câu trả lời về Drawer.
7. Lưu lịch sử theo `user_id + course + session_id`; EN, ZH và JP không trộn hội thoại.
8. Lưu tổng lượt và token theo ngày Việt Nam trong `ai_usage_daily`.

## B. Làm theo thứ tự này

### Bước 1 — Sao lưu dự án

Trước khi ghi đè file, tạo một bản sao thư mục dự án hiện tại. Không xóa repository GitHub hoặc thay đổi cấu hình Static Site đang chạy.

### Bước 2 — Chạy SQL trong Neon

1. Đăng nhập Neon Console và mở đúng project/branch/database mà LanguagePark hiện tại đang dùng.
2. Mở **SQL Editor**.
3. Mở file `ai-service/sql/001_ai_tutor.sql` trong VS Code.
4. Copy toàn bộ nội dung, dán vào SQL Editor và chạy một lần.
5. Xác nhận hai bảng `public.ai_messages` và `public.ai_usage_daily` đã được tạo.

SQL bật Row Level Security và không tạo policy truy cập từ trình duyệt. Backend dùng `DATABASE_URL` phía máy chủ để đọc/ghi các bảng này. Không tạo API key ở frontend.

### Bước 3 — Đưa bản cập nhật lên GitHub

1. Giải nén `LanguagePark_AI_Tutor_Phase0_1_Patch.zip`.
2. Chép các file/thư mục bên trong vào thư mục gốc repository LanguagePark, giữ đúng cấu trúc và cho phép ghi đè file trùng tên.
3. Kiểm tra repository có thư mục `ai-service/` và các file `assets/js/shared/ai-client.js`, `assets/js/shared/ai-tutor.js`, `assets/css/ai-tutor.css`.
4. Commit và Push lên GitHub như các lần cập nhật website trước.
5. Render Static Site sẽ tự deploy các thay đổi frontend nếu đã bật Auto-Deploy.

### Bước 4 — Tạo OpenAI API Key

1. Mở https://platform.openai.com/api-keys và đăng nhập OpenAI Platform.
2. Tạo API key mới cho LanguagePark.
3. Sao chép key và giữ riêng. Không gửi key vào cuộc trò chuyện, không đặt key trong HTML/JS và không commit key lên GitHub.
4. Kiểm tra API billing/credit trên OpenAI Platform. Chi phí API được tính riêng, không tự động nằm trong gói ChatGPT.

Model mặc định: `gpt-6-luna` (có thể đổi bằng biến `OPENAI_MODEL` trong Render). Model được chọn theo hướng tiết kiệm chi phí cho lượt hỏi học tập ngắn.

### Bước 5 — Lấy DATABASE_URL từ Neon

1. Trên Neon Console, mở project và chọn đúng branch.
2. Chọn **Connect**.
3. Chọn database `neondb` và role có quyền tạo/đọc/ghi bảng (thường là role owner được Neon cung cấp).
4. Sao chép connection string; nên chọn pooled connection string cho dịch vụ web.
5. Không dán connection string vào source code hoặc GitHub. Chỉ nhập vào biến môi trường của Render ở bước sau.

### Bước 6 — Tạo Render Web Service riêng

Không thay Static Site LanguagePark hiện tại. Tạo thêm một dịch vụ:

1. Render Dashboard → **New** → **Web Service**.
2. Kết nối đúng repository GitHub của LanguagePark.
3. Đặt **Name** chính xác là `languagepark-ai-tutor` để URL khớp với frontend: `https://languagepark-ai-tutor.onrender.com`.
4. Chọn branch đang deploy website (thường là `main`).
5. **Root Directory**: `ai-service`.
6. **Runtime**: Node.
7. **Build Command**: `npm install`.
8. **Start Command**: `npm start`.
9. **Health Check Path**: `/health`.
10. Chọn gói dịch vụ phù hợp rồi tạo Web Service.

Nếu tên `languagepark-ai-tutor` không khả dụng và bạn phải dùng tên khác, sửa `API_BASE` trong `assets/js/shared/ai-client.js` thành URL Web Service mới, rồi push lại Static Site.

### Bước 7 — Điền Environment trên Render

Trong Web Service `languagepark-ai-tutor` → **Environment**, thêm từng biến sau:

| Key | Value |
|---|---|
| `OPENAI_API_KEY` | API key vừa tạo ở OpenAI Platform |
| `OPENAI_MODEL` | `gpt-6-luna` |
| `DATABASE_URL` | Connection string vừa sao chép từ Neon |
| `NEON_AUTH_BASE_URL` | `https://ep-weathered-flower-brho3sjp.neonauth.c-6.ap-southeast-1.aws.neon.tech/neondb/auth` |
| `NEON_AUTH_JWKS_URL` | `https://ep-weathered-flower-brho3sjp.neonauth.c-6.ap-southeast-1.aws.neon.tech/neondb/auth/.well-known/jwks.json` |
| `ALLOWED_ORIGINS` | `https://languagepark.onrender.com,http://localhost:5500,http://127.0.0.1:5500,http://localhost:3000,http://127.0.0.1:3000` |
| `AI_MEMBER_DAILY_LIMIT` | `15` |
| `AI_ADMIN_DAILY_LIMIT` | `60` |
| `AI_MAX_MESSAGE_CHARS` | `3000` |
| `AI_MAX_OUTPUT_TOKENS` | `900` |
| `APP_TIMEZONE` | `Asia/Ho_Chi_Minh` |

Không cần tự đặt `PORT`; Render tự cấp biến này. Lưu Environment để Render deploy lại.

Nếu Live Server của bạn chạy ở port khác 5500 (xem URL trên trình duyệt), thêm đúng origin đó vào `ALLOWED_ORIGINS`, ví dụ `http://127.0.0.1:5501`.

### Bước 8 — Kiểm tra backend

Sau khi deploy hoàn tất, mở:

`https://languagepark-ai-tutor.onrender.com/health`

Kết quả sẵn sàng có dạng:

```json
{
  "ok": true,
  "service": "languagepark-ai-tutor",
  "database": true,
  "openaiConfigured": true,
  "neonAuthConfigured": true
}
```

Nếu `ok` là `false`, không bật thử chat vội. Đọc các cờ `database`, `openaiConfigured`, `neonAuthConfigured` để kiểm tra biến môi trường hoặc SQL migration.

### Bước 9 — Kiểm tra AI Tutor trên website

1. Mở `https://languagepark.onrender.com/` và đăng nhập tài khoản LanguagePark.
2. Nhấn nút xanh **AI Tutor** ở góc dưới bên phải.
3. Drawer AI Tutor trượt vào từ bên phải.
4. Tab `EN`, `中文`, `日本語` để đổi môn học. Mỗi ngôn ngữ có lịch sử riêng.
5. Thử câu hỏi gợi ý. English giải thích tiếng Việt và kèm IPA cho từ mới; Chinese hiển thị chữ Hán/Pinyin/Hán-Việt khi phù hợp; Japanese hiển thị Kanji và cách đọc Hiragana/Furigana. Có thể bật **Kèm Romaji** trong tab Japanese.
6. Xem số lượt còn lại trong ngày ở dòng trạng thái bên dưới thanh chọn khóa học.
7. Nút **Xóa chat** xóa lịch sử của phiên hiện tại và ngôn ngữ đang chọn.

## C. Lỗi thường gặp

- **`404` hoặc không kết nối được:** kiểm tra Web Service đã deploy và URL trong `API_BASE` có đúng tên service.
- **`503` / health `database: false`:** kiểm tra `DATABASE_URL`, đúng branch/database, và đã chạy SQL migration.
- **`503` / `openaiConfigured: false`:** kiểm tra `OPENAI_API_KEY` trong Environment của Web Service.
- **`503` / `neonAuthConfigured: false`:** kiểm tra hai biến `NEON_AUTH_BASE_URL`, `NEON_AUTH_JWKS_URL`.
- **`401` khi chat:** đăng nhập lại LanguagePark; token Neon Auth ngắn hạn được làm mới khi cần.
- **`403 Origin`:** thêm origin đúng (gồm scheme và port, không thêm dấu `/` cuối) vào `ALLOWED_ORIGINS`.
- **`429`:** đã hết lượt theo ngày hoặc gửi quá nhanh. Hạn mức mặc định là 15 MEMBER / 60 ADMIN mỗi ngày theo giờ Việt Nam.
- **Lần đầu phản hồi chậm:** Web Service có thể đang khởi động lại sau thời gian không hoạt động; chờ giao diện báo lỗi/hoàn tất rồi thử gửi lại một lần.

## D. Phạm vi hiện tại

Đã làm Giai đoạn 0 và nền tảng Giai đoạn 1: drawer, lựa chọn EN/ZH/JP, prompt riêng, JWT validation, CORS, quota, streaming, lịch sử Neon và usage log. Chưa tích hợp ngữ cảnh bài học/Flashcard/Speaking/Writing/Reading (đó là Giai đoạn 2), chưa tạo Learner Snapshot (Giai đoạn 3).

Đây là bộ khung tích hợp cần triển khai trên tài khoản Render/Neon/OpenAI của chủ dự án. Chưa thể xác nhận chat hoạt động trên domain thật trước khi bạn hoàn tất các bước cấu hình môi trường và deploy.
