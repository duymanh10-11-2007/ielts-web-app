# IELTS Path 3.0 — Render-ready static site

## Cấu trúc bắt buộc

Giữ nguyên cấu trúc này trong thư mục gốc GitHub được Render xuất bản:

```text
index.html
README.md
assets/
  css/
    styles.css
  js/
    data.js
    core.js
    roadmap.js
    audio.js
    listening.js
    flashcards.js
    speaking.js
    reading-writing.js
    data-manager.js
    band-guides.js
    bootstrap.js
```

## Cấu hình Render

Tạo **Static Site** kết nối repository GitHub:

- Branch: `main` (hoặc branch bạn đang dùng)
- Root Directory: để trống nếu `index.html` nằm ở gốc repository
- Build Command: để trống
- Publish Directory: `.`

Nếu bạn giữ cả dự án trong thư mục con, ví dụ `IELTS_Path_3_Render_Ready/`, hãy đặt Root Directory thành `IELTS_Path_3_Render_Ready` (hoặc chuyển toàn bộ nội dung bên trong thư mục này ra gốc repository). Không đặt Publish Directory trỏ riêng vào `assets`.

## Cách nhận biết lỗi tải JavaScript

Nếu trang hiện nhưng các nút không hoạt động, mở DevTools (F12) → Console/Network. Các file `assets/js/*.js` phải trả về HTTP 200. Nếu thấy 404, kiểm tra chữ hoa/chữ thường và cấu trúc thư mục. Render/Linux phân biệt `Data.js` với `data.js`.

Bản này có thông báo lỗi ngay trên trang nếu trình duyệt không tải được file CSS/JavaScript.

## Lưu ý

- Đây là static site, không cần database hay Build Command.
- Tiến độ học được lưu trong LocalStorage theo từng domain/trình duyệt; không tự đồng bộ giữa laptop và điện thoại.
- Micro và SpeechRecognition phụ thuộc trình duyệt, quyền micro và HTTPS. SpeechRecognition không được hỗ trợ đồng đều.
- Nên xuất JSON sao lưu từ mục **Dữ liệu** trước khi thay đổi cấu trúc hoặc triển khai lại.
