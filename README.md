# IELTS Path 3 — Render Ready

## Cấu trúc

- `index.html`: IELTS Path (tiếng Anh).
- `zh.html`: HSK Path (tiếng Trung).
- `jp.html`: khung trang Japanese Path; gói mã nguồn ban đầu chưa có giáo trình/dữ liệu/chức năng tiếng Nhật.
- `assets/css/`: CSS dùng chung và CSS riêng từng ngôn ngữ.
- `assets/js/shared/`: Neon client, chuyển khóa học, đồng bộ giao diện và Study Hub.
- `assets/js/en/`: các module IELTS.
- `assets/js/zh/`: các module HSK.
- `assets/js/jp/`: module khởi tạo trang tiếng Nhật.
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
