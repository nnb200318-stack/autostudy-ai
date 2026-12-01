# Triển khai và cấu hình
## GitHub Pages
Giữ nhánh main, thư mục gốc, .nojekyll. Settings → Pages → Deploy from a branch (nếu chưa cấu hình). Mỗi lần sửa CSS/JS tăng ?v= trong index.html và app.html; commit rõ ràng. Xem workflow Pages, mở URL thật sau triển khai. Không tuyên bố thành công chỉ vì push thành công.
## Cấu hình
js/config.js: student để trống nếu chưa có; gptUrl và feedbackFormUrl chỉ dùng URL thật đã kiểm tra. Không đặt API Key. Giữ nguyên progressSheetUrl.
## Google Sheets
Mở liên kết hiện tại từ Tiến độ, kiểm tra quyền truy cập; nhập hoặc tải CSV theo chức năng có sẵn. Không tự động đồng bộ LocalStorage.
## Google Forms
Mở Apps Script trong tài khoản chủ sở hữu, tạo dự án, dán tools/tao-form-gop-y.gs, lưu, chọn taoFormGopY, chạy và cấp quyền. Đọc nhật ký thực thi, lấy LINK ĐIỀN FORM (không dùng URL chỉnh sửa), kiểm tra người dùng thử có thể mở. Điền feedbackFormUrl. Kiểm tra câu trả lời thực sự lưu vào Sheet của Form. Chưa thực hiện.
## Kiểm tra
Dùng hồ sơ thử; thử tất cả route, sáng/tối, 320/375/768/1440, Tab/Enter/Escape, console và network; kiểm tra sao lưu trước khi thay đổi dữ liệu.
