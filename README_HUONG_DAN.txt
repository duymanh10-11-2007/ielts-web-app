HƯỚNG DẪN CẬP NHẬT NỀN 6 TAB SẠCH CHO HSK PATH (IELTS_Path_3_Render_Ready)
============================================================================

Gói này đã được căn chỉnh đúng cấu trúc thư mục thật trên máy bạn:
- Dùng ./styles.css ở thư mục gốc (không gọi assets/css/styles.css)
- Bỏ gọi assets/js/neon-config.js (vì thư mục của bạn không có file này)
- Giữ nguyên theme-sync.js, neon-client.js, course-switcher.js, study-hub.js

CÁC FILE CẦN CHÉP ĐÈ:
1. zh.html                          -> ./zh.html
2. assets/js/zh/zh-data.js          -> ./assets/js/zh/zh-data.js
3. assets/js/zh/zh-app.js           -> ./assets/js/zh/zh-app.js
4. assets/js/zh/zh-enhancer.js      -> ./assets/js/zh/zh-enhancer.js
5. assets/js/zh/zh-pinyin-chart.js  -> ./assets/js/zh/zh-pinyin-chart.js

GIỮ NGUYÊN (không động vào):
- assets/js/zh/zh-speech.js
- ./styles.css, ./index.html, ./sw.js, ./manifest.webmanifest
- Toàn bộ file IELTS trong assets/js/

NỘI DUNG ĐÃ GỘP TRONG NỀN 6 TAB NÀY:
- 6 tab: Lộ trình | Nghe & Pinyin | Từ vựng | Speaking | Đọc & Viết | Dữ liệu
- 17 bài học (HSK 1: 5 bài, HSK 2–4: mỗi cấp 4 bài)
- 100 thẻ Flashcard SRS (HSK 1: 40 thẻ, HSK 2–4: mỗi cấp 20 thẻ)
- 22 bộ thủ phổ biến + Ô Điền tự cách tập viết + Modal thứ tự nét (Hanzi Writer)
- 4 bài đọc hiểu + 12 bài ghép câu + Góc viết câu tự do
- Tone Quiz (luyện nghe thanh điệu)
- Bảng ghép âm Pinyin tương tác 411 âm tiết (zh-pinyin-chart.js)
- 80 câu shadowing (HSK 1–4, mỗi cấp 20 câu) kèm lọc cấp độ có sẵn trong zh-app.js

SAU KHI CHÉP ĐÈ:
1. Commit & Push qua GitHub Desktop -> chờ Render deploy lại.
2. Nhấn Ctrl + F5 trên trình duyệt để xóa cache cũ.
3. Kiểm tra đủ 6 tab -> vào "Nghe & Pinyin" xem bảng 411 âm tiết -> vào "Speaking" xem 80 câu mẫu.
