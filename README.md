# IELTS Path 3.0 — mã nguồn tách file

## Mở ứng dụng
1. Giải nén toàn bộ thư mục.
2. Giữ nguyên cấu trúc thư mục `assets`.
3. Mở `index.html` bằng Chrome hoặc Edge.
4. Cần kết nối Internet để tải Tailwind CSS CDN và Google Fonts; phần CSS tùy chỉnh vẫn nằm trong `assets/css/styles.css`.

## Cấu trúc mã nguồn

```text
IELTS_Path_3_Separated/
├── index.html
├── README.md
└── assets/
    ├── css/
    │   └── styles.css
    └── js/
        ├── data.js              # Dữ liệu bài học, flashcard, đề và state mặc định
        ├── core.js              # Hàm tiện ích, lưu trữ, giao diện chung và điều hướng
        ├── roadmap.js           # Lộ trình và modal bài học
        ├── audio.js             # Speech API, shadowing và IPA
        ├── listening.js         # Bài luyện Listening
        ├── flashcards.js        # Flashcard và SRS
        ├── speaking.js          # Phòng Speaking và đồng hồ
        ├── reading-writing.js   # Reading, Writing và mini-lab
        ├── data-manager.js      # Sao lưu, nhập/xuất, quản lý dữ liệu
        ├── band-guides.js       # Hướng dẫn phân tầng band và bộ lọc
        └── bootstrap.js         # Khởi tạo ứng dụng
```

## Quy tắc khi chỉnh sửa
- Sửa nội dung học tập mặc định trong `assets/js/data.js`.
- Sửa giao diện/màu/kích thước trong `assets/css/styles.css` hoặc class Tailwind trong `index.html`.
- Sửa chức năng theo kỹ năng trong file JS tương ứng.
- Không đổi tên ID HTML nếu chưa cập nhật các chỗ `getElementById(...)` trong JS.
- Không đổi thứ tự các thẻ `<script defer>` cuối `index.html`; các file dùng chung biến/hàm toàn cục và cần được nạp theo thứ tự hiện tại.
- Trước khi chia sẻ bản mới, chạy `node --check` với các file JS.

## Lưu dữ liệu
Tiến độ hiện lưu trong LocalStorage của trình duyệt, không đồng bộ giữa các máy. Hãy xuất file JSON trong mục Dữ liệu trước khi thay đổi lớn hoặc chuyển máy.

## Lưu ý kỹ thuật
Đây vẫn là ứng dụng static HTML/CSS/JavaScript, chưa có backend. Những tính năng microphone/SpeechRecognition phụ thuộc trình duyệt, quyền micro và môi trường bảo mật (HTTPS hoặc localhost).
