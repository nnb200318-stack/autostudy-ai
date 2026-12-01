# AutoStudy AI

**Khởi động tri thức – Tăng tốc học tập – Làm chủ tương lai**

Website hỗ trợ sinh viên năm nhất lập kế hoạch và tự học hiệu quả, thuộc đề tài *Xây dựng trợ lý AI hỗ trợ lập kế hoạch học tập cho sinh viên năm nhất*, môn Công nghệ số, ngành Công nghệ kỹ thuật ô tô, Đại học Bà Rịa – Vũng Tàu.

> Đây là sản phẩm học tập của sinh viên, không phải hệ thống chính thức của nhà trường.

## Chức năng

| Trang | Trạng thái | Ghi chú |
|---|---|---|
| Trang giới thiệu (`index.html`) | Hoạt động | |
| Tổng quan | Hoạt động | Chỉ số, lịch hôm nay, biểu đồ, sao lưu dữ liệu |
| Kế hoạch học tập | Hoạt động | Lập lịch tự động **dựa trên quy tắc, không phải AI**; xuất CSV, in PDF |
| Pomodoro | Hoạt động | 25/5/15 phút, tùy chỉnh, gắn với nhiệm vụ |
| Active Recall | Hoạt động | 26 flashcard mẫu, câu hỏi nhanh |
| Spaced Repetition | Hoạt động | Lịch ôn ngày 2, 4, 8, 15, 31 (quy tắc) |
| Socratic | Hoạt động | 10 chuỗi câu hỏi gợi mở |
| Kiểm tra kiến thức | Hoạt động | 35 câu luyện tập, không phải đề thi chính thức |
| Tiến độ học tập | Hoạt động | Bảng 11 cột, 6 biểu đồ, kết nối Google Sheets |
| Gia sư AI | Hoạt động | Mở ChatGPT trong tab mới, kèm sẵn bộ hướng dẫn gia sư |
| Góp ý | Biểu mẫu trực tiếp | Lưu LocalStorage, xem/xóa phản hồi, tải CSV; không tự gửi cho nhóm. Google Forms tùy chọn. |
| Kiến thức môn học | Đã bổ sung mã nguồn | 11 chủ đề đề xuất, 33 câu hỏi; tạo thẻ và lịch ôn |
| Kho tài liệu | Đã bổ sung mã nguồn | 14 nguồn, 8 nhóm, lọc và tìm kiếm |
| Công cụ nghiên cứu | Đã bổ sung mã nguồn | 8 công cụ, hướng dẫn 3 bước |
| Giới thiệu đề tài | Đã bổ sung mã nguồn | Phạm vi, giới hạn, thông tin sinh viên |

Gia sư AI chạy trên ChatGPT. ChatGPT không cho nhúng vào trang web khác, nên các nút Gia sư AI mở ChatGPT trong tab mới với bộ hướng dẫn gia sư điền sẵn qua đường dẫn (`https://chatgpt.com/?q=…`, xem [`js/tutor.js`](js/tutor.js)). Khi Custom GPT được xuất bản, điền `gptUrl` để mở thẳng GPT đó. Website không giả lập câu trả lời của AI và không chứa API Key.

## Dữ liệu

- Dữ liệu cá nhân lưu bằng **LocalStorage trên trình duyệt đang dùng**. Không tự đồng bộ giữa các thiết bị; xóa dữ liệu trình duyệt sẽ mất.
- Sao lưu và khôi phục ở trang Tổng quan (tệp `.json`).
- Website không có đăng nhập riêng và không tự gửi dữ liệu học tập. Dịch vụ ngoài hoạt động theo chính sách riêng.

## Cấu hình

Các đường dẫn cấu hình sản phẩm và công cụ nghiên cứu nằm trong [`js/config.js`](js/config.js):

| Khóa | Ý nghĩa | Hiện tại |
|---|---|---|
| `gptUrl` | Đường dẫn Custom GPT đã xuất bản | Chưa có |
| `feedbackFormUrl` | Google Form góp ý | Chưa có |
| `progressSheetUrl` | Google Sheets theo dõi tiến độ | Đã có |
| `student` | Họ tên, MSSV, lớp, giảng viên hướng dẫn | Chưa điền |

Để trống một khóa thì website hiện “Chưa cấu hình” thay vì tạo liên kết giả.

## Cấu trúc thư mục

```
index.html          Trang giới thiệu
app.html            Ứng dụng (điều hướng theo #route)
css/                tokens.css (màu, chữ), style.css, app.css và CSS từng trang
js/                 config.js, store.js (dữ liệu), app.js (điều hướng) và JS từng trang
data/               flashcards.js, questions.js, socratic.js, lessons.js, resources.js
 docs/              Bộ tài liệu bàn giao (Markdown)
templates/          mau-tien-do-hoc-tap.csv
tools/              tao-form-gop-y.gs (Apps Script tạo biểu mẫu góp ý + bảng câu trả lời)
assets/icons/       logo.svg
DESIGN.md           Hệ thống thiết kế: màu, chữ, khoảng cách, thành phần
```

Dữ liệu mẫu để ở dạng `.js` (không phải `.json`) để website vẫn chạy khi mở trực tiếp tệp `index.html` trên máy, không cần máy chủ.

## Chạy trên máy

Mở `index.html` bằng trình duyệt, hoặc chạy máy chủ tĩnh:

```
python -m http.server 5173
```

rồi vào `http://localhost:5173`.

## Thư viện bên ngoài

- [Lucide](https://lucide.dev) 0.454.0 (giấy phép ISC), tải từ unpkg
- [Chart.js](https://www.chartjs.org) 4.4.1 (giấy phép MIT), tải từ cdnjs
- Font Be Vietnam Pro và JetBrains Mono (SIL Open Font License), từ Google Fonts

Hình minh họa ô tô, đồng hồ và logo được vẽ riêng cho đề tài.

## Cập nhật website

Sau khi đẩy lên nhánh `main`, kiểm tra trạng thái triển khai GitHub Pages và mở trang thật. Khi sửa CSS hoặc JS, tăng số `?v=` trong `index.html` và `app.html` để trình duyệt của người xem tải bản mới thay vì bản đã lưu tạm.

## Bàn giao và kiểm thử

Xem [tài liệu bàn giao](docs/), [26 ca kiểm thử](docs/06-kiem-thu.md) và [hướng dẫn triển khai](docs/08-trien-khai.md). Chưa có kết quả kiểm thử trình duyệt hoặc khảo sát sinh viên. Nguồn học liệu được mở kiểm tra ngày 01/12/2026; mã HTTP cụ thể chưa được xác nhận. Chưa có đề cương chính thức, Custom GPT, Google Form hay thông tin sinh viên. Các liên kết học liệu nằm trong data/resources.js; liên kết công cụ ở js/config.js. Ảnh chia sẻ SVG dùng tên trường, không dùng logo; một số nền tảng có thể yêu cầu PNG.

### Góp ý trực tiếp

Trang `app.html#gop-y` có 9 mục góp ý, không yêu cầu đăng nhập. Lưu vào `autostudy.v1` trên trình duyệt hiện tại; người dùng có thể tải CSV và gửi cho nhóm thực hiện. Không có máy chủ thu thập tập trung. Không thay đổi `progressSheetUrl`. Không dùng phản hồi mẫu làm số liệu khảo sát.
