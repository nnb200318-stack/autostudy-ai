# AutoStudy AI

Đại học Bà Rịa – Vũng Tàu · Công nghệ số · Công nghệ kỹ thuật ô tô.

Đề tài: Xây dựng trợ lý AI hỗ trợ lập kế hoạch học tập cho sinh viên năm nhất. Đây là sản phẩm học tập, không phải hệ thống chính thức của trường.

## Kiến trúc và luồng dữ liệu
```mermaid
flowchart TD
 U[Sinh viên] --> W[Website GitHub Pages]
 U --> P[ChatGPT Project - dự kiến]
 U --> G[Custom GPT - chưa tạo]
 W --> L[(LocalStorage autostudy.v1)]
 L --> B[Tệp sao lưu JSON]
 W --> T[ChatGPT kèm prompt]
 W -. đường dẫn khi có .-> G
 P -. tải lên thủ công .-> K[Tài liệu mẫu]
 G -. Knowledge tải thủ công .-> K
 W --> S[Google Sheets - mở liên kết]
 W -. khi kết nối .-> F[Google Forms]
 F -. lưu phản hồi .-> FS[Sheet phản hồi]
```
Website: index.html giới thiệu; app.html tải module theo hash; config.js chứa liên kết; store.js giữ dữ liệu; data chứa học liệu; CSS dùng tokens. Các đường nét đứt là luồng dự kiến hoặc thủ công, không phải tích hợp đồng bộ. Khi chuyển nội dung sang ChatGPT, người dùng tự chọn dữ liệu, tránh thông tin nhạy cảm.
