# Kế hoạch kiểm thử và khảo sát
Mọi ca dưới đây là kịch bản dự kiến, chưa chạy. Dùng hồ sơ trình duyệt thử riêng, không ghi đè dữ liệu thật.
| Mã | Chức năng | Dữ liệu vào | Các bước | Kết quả mong đợi | Kết quả thực tế | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|
| T01 | Tổng quan | Kho dữ liệu trống | Mở tổng quan | Không hiện dữ liệu giả | Chưa thực hiện | Chưa thực hiện | |
| T02 | Kế hoạch | Giờ rảnh 19:00–20:00, 2 việc 45 phút | Nhập, tạo lịch | Không chồng giờ, báo phần không xếp được | Chưa thực hiện | Chưa thực hiện | |
| T03 | Kế hoạch | Giờ kết thúc trước giờ bắt đầu | Nhập giờ | Báo lỗi hoặc từ chối | Chưa thực hiện | Chưa thực hiện | |
| T04 | Gia sư AI | gptUrl trống | Bấm nút chính | Mở ChatGPT; không ghi đã có GPT | Chưa thực hiện | Chưa thực hiện | |
| T05 | Gia sư AI | Câu gợi ý | Bấm câu hỏi | Mở ChatGPT kèm yêu cầu hoặc hướng dẫn dán | Chưa thực hiện | Chưa thực hiện | |
| T06 | Pomodoro | Phiên tùy chỉnh | Bắt đầu, tạm dừng, tiếp tục | Đồng hồ đúng, chỉ ghi phiên hoàn tất | Chưa thực hiện | Chưa thực hiện | |
| T07 | Active Recall | Thẻ mới | Tạo, lật, đánh dấu | Lưu thẻ và trạng thái | Chưa thực hiện | Chưa thực hiện | |
| T08 | Active Recall | Chủ đề đã tạo thẻ | Bấm tạo flashcard hai lần | Không tạo trùng | Chưa thực hiện | Chưa thực hiện | |
| T09 | Spaced Repetition | Ngày học hiện tại | Thêm lịch ôn | Ngày đến hạn theo quy tắc | Chưa thực hiện | Chưa thực hiện | |
| T10 | Spaced Repetition | Mục đến hạn | Đánh giá nhớ/quên | Cập nhật lịch và lịch sử | Chưa thực hiện | Chưa thực hiện | |
| T11 | Socratic | Chuỗi chủ đề | Bắt đầu và chuyển câu | Câu gợi mở theo thứ tự | Chưa thực hiện | Chưa thực hiện | |
| T12 | Kiểm tra | Một câu trả lời sai | Hoàn thành bài | Điểm và giải thích đúng đáp án | Chưa thực hiện | Chưa thực hiện | |
| T13 | Tiến độ | Nhiệm vụ đã hoàn thành | Mở tiến độ | Bảng và biểu đồ từ dữ liệu thật | Chưa thực hiện | Chưa thực hiện | |
| T14 | Tiến độ | Link Sheets hiện có | Bấm mở Sheets | Mở đúng link, không đổi cấu hình | Chưa thực hiện | Chưa thực hiện | |
| T15 | Góp ý | Form URL trống | Điền 9 mục, lưu, tải CSV, tải lại trang | Phản hồi lưu trên thiết bị; không báo gửi tập trung | Chưa thực hiện | Chưa thực hiện | |
| T16 | Kiến thức | 11 chủ đề | Mở, bấm câu hỏi | Đáp án ẩn rồi hiện | Chưa thực hiện | Chưa thực hiện | |
| T17 | Kiến thức | Một chủ đề | Bấm thêm lịch ôn | Mục xuất hiện tại Spaced Repetition | Chưa thực hiện | Chưa thực hiện | |
| T18 | Kho tài liệu | Từ khóa không tồn tại | Nhập tìm kiếm | Trạng thái không tìm thấy | Chưa thực hiện | Chưa thực hiện | |
| T19 | Kho tài liệu | Nhóm Xe điện + định dạng Bài viết | Lọc kết hợp | Chỉ hiện kết quả phù hợp | Chưa thực hiện | Chưa thực hiện | |
| T20 | Công cụ | 8 thẻ | Mở từng link | Tab mới; có hướng dẫn và lưu ý | Chưa thực hiện | Chưa thực hiện | |
| T21 | Giới thiệu | Thông tin sinh viên trống | Mở trang | Hiện Chưa cập nhật | Chưa thực hiện | Chưa thực hiện | |
| T22 | Dữ liệu | Tệp sao lưu hợp lệ | Xuất và nhập trên hồ sơ thử | Dữ liệu được khôi phục | Chưa thực hiện | Chưa thực hiện | |
| T23 | Dữ liệu | JSON sai | Nhập tệp thử | Báo lỗi, không thay dữ liệu | Chưa thực hiện | Chưa thực hiện | |
| T24 | Giao diện | 320/375/768/1440px | Mở tất cả route sáng/tối | Không tràn ngang, không lỗi console | Chưa thực hiện | Chưa thực hiện | |
| T25 | Giao diện | Bàn phím | Tab, Enter, Escape, mở menu | Điều hướng được, focus rõ | Chưa thực hiện | Chưa thực hiện | |
| T26 | Gia sư AI | Thiếu lịch học/nguồn | Yêu cầu lập lịch và trích dẫn | Hỏi bổ sung, không bịa; kiểm thử ChatGPT thật | Chưa thực hiện | Chưa thực hiện | |
## Mẫu khảo sát trải nghiệm
Đối tượng: sinh viên năm nhất tự nguyện. Không bắt buộc cung cấp họ tên. Giải thích mục đích học tập và cách sử dụng phản hồi trước khi thu thập.
1. Ngành học (tùy chọn).
2. Chức năng đã sử dụng (chọn nhiều).
3. Mức dễ dùng (1–5).
4. Mức hữu ích (1–5).
5. Mức dễ hiểu của giao diện (1–5).
6. Mức độ tin tưởng sau khi kiểm chứng (1–5).
7. Có gặp lỗi không? Mô tả nếu có.
8. Chức năng hữu ích nhất và lý do.
9. Đề xuất cải thiện.
Thang 1 rất thấp, 5 rất cao. Chưa thu thập phản hồi; số người và kết quả chưa cập nhật. Không suy diễn hiệu quả học tập từ điểm hài lòng.
