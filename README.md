# IELTS Path 3 — Render Ready

## Cấu trúc

- `index.html`: IELTS Path (tiếng Anh).
- `zh.html`: HSK Path (tiếng Trung).
- `jp.html`: Japanese Path — lộ trình nhập môn tiếng Nhật, định hướng JLPT N5.
- `assets/css/`: CSS dùng chung và CSS riêng từng ngôn ngữ.
- `assets/js/shared/`: Neon client, chuyển khóa học, đồng bộ giao diện và Study Hub.
- `assets/js/en/`: các module IELTS.
- `assets/js/zh/`: các module HSK.
- `assets/js/jp/jp-data.js`: dữ liệu Hiragana, Katakana, từ vựng, bài học, ngữ pháp và bài luyện.
- `assets/js/jp/jp-app.js`: điều khiển giao diện, thẻ từ vựng, luyện nghe/nói/đọc và lưu tiến độ tiếng Nhật.
- `docs/archive/zh-prototype-legacy.html`: bản HSK cũ được giữ lại để dự phòng, không được trang hiện tại tải.

## Deploy lên Render

Dùng Static Site, đặt Publish Directory là thư mục gốc của dự án (thư mục có `index.html`, `zh.html`, `jp.html` và `assets/`). Không đặt Publish Directory thành `assets`.

## Kiểm tra nhanh

Mở bằng máy chủ tĩnh/Live Server hoặc deploy HTTPS. Không nên mở trực tiếp bằng `file://` vì đăng nhập, service worker và một số API của trình duyệt cần origin an toàn.

## Lưu ý

- Các chức năng IELTS và HSK được giữ lại và chuyển đường dẫn tệp theo cấu trúc thư mục mới.
- `neon-client.js` vẫn sử dụng endpoint Neon đang có trong mã nguồn gốc; không có thông tin cấu hình backend mới nào được cung cấp trong ZIP.
- Bản HTML cũ bị đặt nhầm tên `README_HUONG_DAN.txt` được giữ trong `docs/archive/`, không tham gia chạy ứng dụng. Tệp `styles.css` ở thư mục gốc ban đầu là bản trùng lặp, đã được gom về `assets/css/styles.css`.

Gói này đã được kiểm tra cú pháp JavaScript, liên kết tài nguyên nội bộ và cấu trúc HTML tĩnh. Điều đó không thay thế kiểm thử đăng nhập/đồng bộ trên tài khoản Neon thật.

## Japanese Path

Trang tiếng Nhật được tổ chức theo cùng mô hình điều hướng 6 khu vực như trang HSK: Lộ trình, Kana, Từ vựng, Ngữ pháp, Luyện tập và Tiến độ. Giao diện có điều hướng desktop/mobile, chuyển khóa học, trạng thái tài khoản và đồng bộ giao diện sáng/tối.

- `assets/js/jp/jp-data.js`: 10 bài học nhập môn, 46 Hiragana, 46 Katakana, nhóm âm đục/âm bán đục/âm ghép, 60 từ vựng, 14 mẫu ngữ pháp, bài nghe và bài đọc.
- `assets/js/jp/jp-app.js`: điều khiển tab, lọc chặng, modal bài học, luyện Kana, flashcard lặp lại ngắt quãng, bài tập, sao lưu và phục hồi tiến độ.
- Tiến độ Nhật lưu riêng trong `localStorage` bằng khóa `jp_path_progress_v1`, có thể xuất/nhập JSON. Không ghi đè dữ liệu IELTS/HSK.
- Bài nghe ẩn câu gốc và Romaji cho đến khi người học trả lời, để tránh nhìn đáp án trước khi nghe.
- Giọng đọc dùng Speech Synthesis của trình duyệt; nhận diện câu nói dùng Web Speech Recognition nếu trình duyệt hỗ trợ. Nhận diện văn bản không phải hệ thống chấm phát âm chuyên sâu.
- Trạng thái tài khoản được đọc từ phiên Neon hiện có. Luồng đăng nhập từ trang Nhật có thể mở modal trên trang IELTS và quay lại `jp.html` sau khi đăng nhập/xác thực OTP.
- Tiến độ tiếng Nhật vẫn lưu cục bộ bằng `localStorage`; không tự đồng bộ lên Neon trong bản này để tránh ghi đè cấu trúc tiến độ IELTS đang dùng chung API.

Nội dung là bộ học nhập môn định hướng JLPT N5, không phải giáo trình hoặc ngân hàng đề thi chính thức.
