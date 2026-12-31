# LanguagePark — Render Ready

LanguagePark là nền tảng tự học nhiều ngôn ngữ, hiện có ba khu vực:

- `index.html`: trang giới thiệu chung LanguagePark (3 ngôn ngữ) và English Path — tiếng Anh, IELTS.
- `zh.html`: HSK Path — tiếng Trung.
- `jp.html`: Japanese Path — tiếng Nhật nhập môn, định hướng JLPT N5.

## Trang giới thiệu

Trang đầu `index.html` giới thiệu tổng quan LanguagePark và ba lộ trình English Path, HSK Path, Japanese Path. Từ các thẻ lộ trình, người học có thể mở trực tiếp trang tiếng Trung (`zh.html`) và tiếng Nhật (`jp.html`), hoặc đăng ký để bắt đầu English Path.

## Nhận diện thương hiệu

- Tên ứng dụng: **LanguagePark**.
- Khẩu hiệu: **Một nền tảng · Ba ngôn ngữ**.
- Biểu tượng cây ngôn ngữ vector: `assets/brand/logo-icon.svg`.
- Logo ngang đầy đủ: `assets/brand/logo-full.svg` (nền sáng) và `assets/brand/logo-full-light.svg` (nền tối).
- Bản PNG độ phân giải cao: `assets/brand/logo-icon-2k.png`, `assets/brand/logo-full-2k.png`.
- App icon / favicon: `assets/brand/app-icon.svg`, `assets/icons/icon.svg` và các PNG 192/512 px.
- Bảng màu thương hiệu: `assets/brand/brand-colors.css`.
- Ảnh xem trước khi chia sẻ liên kết (Open Graph): `assets/icons/languagepark-share-v2.jpg` (JPG 1200 × 630); bản PNG gốc được giữ lại.
- Thông tin tiêu đề, mô tả, canonical URL, Open Graph và Twitter Card được khai báo riêng trên cả ba trang; cả ba dùng ảnh chia sẻ JPG có tên phiên bản mới để tránh cache ảnh cũ.

## Cấu trúc

- `assets/css/`: CSS dùng chung và CSS riêng từng ngôn ngữ.
- `assets/js/shared/`: Neon client, chuyển khóa học, đồng bộ giao diện và Study Hub.
- `assets/js/en/`: các module English Path.
- `assets/js/zh/`: các module HSK Path.
- `assets/js/jp/`: dữ liệu và điều khiển Japanese Path.
- `docs/archive/`: bản HTML cũ để tham khảo, không được trang hiện tại tải.

## Deploy lên Render

Dùng Static Site, đặt Publish Directory là thư mục gốc của dự án (thư mục có `index.html`, `zh.html`, `jp.html` và `assets/`). Không đặt Publish Directory thành `assets`.

## Kiểm tra nhanh

Mở bằng máy chủ tĩnh/Live Server hoặc deploy HTTPS. Không nên mở trực tiếp bằng `file://` vì đăng nhập, Service Worker và một số API của trình duyệt cần origin an toàn.

## Lưu ý kỹ thuật

- Tên hiển thị đã được đổi sang LanguagePark. Các tên khóa học English Path, HSK Path và Japanese Path vẫn được giữ để phân biệt nội dung từng ngôn ngữ.
- Các khóa `localStorage`, định danh dữ liệu sao lưu và cấu hình Neon được giữ nguyên để tránh làm mất dữ liệu hoặc phá vỡ tương thích với các bản trước.
- `neon-client.js` vẫn dùng cấu hình endpoint backend có sẵn trong dự án; gói này không thay đổi thông tin kết nối backend.
- Service Worker chuyển sang cache `languagepark-pwa-16-contextual-ai` và dọn các cache cũ có tiền tố `ieltspath-` khi kích hoạt phiên bản mới.
- Khi đổi tên miền Render sau này, cập nhật `canonical`, `og:url`, `og:image`, `og:image:secure_url` và `twitter:image` trên `index.html`, `zh.html` và `jp.html` cho khớp tên miền mới. Nếu thay ảnh chia sẻ, nên đổi tên file ảnh để tránh nền tảng tiếp tục dùng bản cache cũ.

## Các khu vực học

### English Path

Giữ nguyên lộ trình IELTS, bài nghe, flashcard, speaking, reading/writing, dữ liệu và tiến độ hiện có.

### HSK Path

Giữ nguyên các khu vực Pinyin, từ vựng, luyện nói, ngữ pháp, Hán tự và tiến độ HSK.

### Japanese Path

Trang tiếng Nhật có điều hướng 6 khu vực: Lộ trình, Kana, Từ vựng, Ngữ pháp, Luyện tập và Tiến độ. Nội dung là bộ học nhập môn định hướng JLPT N5, không phải giáo trình hoặc ngân hàng đề thi chính thức.

Tiến độ tiếng Nhật lưu riêng trong `localStorage` bằng khóa `jp_path_progress_v1`, có thể xuất/nhập JSON; chưa tự đồng bộ lên Neon trong bản này.


## LanguagePark AI Learning Assistant

- Trợ giảng AI theo ngữ cảnh xuất hiện cạnh câu trả lời sai; không có chatbot hỏi tự do hoặc nút AI nổi cố định: `assets/css/ai-tutor.css`, `assets/js/shared/ai-client.js`, `assets/js/shared/ai-tutor.js`.
- Backend Node.js/Express nằm trong `ai-service/`, triển khai thành Render Web Service riêng.
- Bảng `ai_messages` và `ai_usage_daily` đã được tạo. Trước khi chạy Backend phiên bản này, chạy thêm `ai-service/sql/002_ai_tutor_system_limits.sql` trong Neon SQL Editor.
- Hướng dẫn Render, Neon và OpenAI API: `ai-service/README.md`.
- Frontend mặc định gọi `https://languagepark-ai-tutor.onrender.com`; nếu đổi tên Render service, cập nhật `API_BASE` trong `assets/js/shared/ai-client.js`.
- Không đưa `OPENAI_API_KEY`, `DATABASE_URL` hoặc `.env` lên GitHub.
