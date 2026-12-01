/*
 * AutoStudy AI — cấu hình tập trung.
 * Chỉ sửa tệp này khi có đường dẫn thật. Để trống ("") nếu chưa có:
 * website sẽ hiện "Chưa cấu hình" thay vì tạo liên kết giả.
 * KHÔNG đặt API Key hay mật khẩu vào đây — tệp này công khai trên GitHub Pages.
 */
window.AUTOSTUDY_CONFIG = {
  // Đường dẫn Custom GPT đã xuất bản, dạng https://chatgpt.com/g/g-xxxxxxxx-autostudy-ai
  gptUrl: "",

  // Google Form góp ý (đường dẫn chia sẻ) và Google Sheets theo dõi tiến độ
  feedbackFormUrl: "",
  progressSheetUrl: "https://docs.google.com/spreadsheets/d/1x0zDZ9yPDxfY1HaamJbRpcgKrsl1H4mTkiuY0F3l-XA/edit",

  // Liên kết công cụ nghiên cứu đã mở kiểm tra 01/12/2026.
  researchTools: {
    "ChatGPT": "https://chatgpt.com/",
    "ChatPDF": "https://www.chatpdf.com/",
    "SciSpace": "https://scispace.com/",
    "Perplexity": "https://www.perplexity.ai/",
    "Google Scholar": "https://scholar.google.com/",
    "Google Drive": "https://drive.google.com/",
    "Google Calendar": "https://workspace.google.com/products/calendar/",
    "Google Sheets": "https://workspace.google.com/products/sheets/"
  },

  // Đường dẫn tới từng trang chức năng. Để trống = trang đang xây dựng.
  modules: {
    dashboard: "app.html#tong-quan",
    planner: "app.html#ke-hoach",
    tutor: "app.html#gia-su-ai",
    lessons: "app.html#kien-thuc",
    resources: "app.html#kho-tai-lieu",
    research: "app.html#cong-cu",
    about: "app.html#gioi-thieu",
    feedback: "app.html#gop-y",
    pomodoro: "app.html#pomodoro",
    recall: "app.html#active-recall",
    spaced: "app.html#spaced-repetition",
    socratic: "app.html#socratic",
    quiz: "app.html#kiem-tra",
    progress: "app.html#tien-do"
  },

  // Thông tin sinh viên thực hiện — điền khi có
  student: {
    name: "Trần Phước Sang; Phan Xuân Tài; Nguyễn Thiện Nhân",
    id: "26030445; 26030371; 26030030",
    members: [
      { name: "Trần Phước Sang", id: "26030445" },
      { name: "Phan Xuân Tài", id: "26030371" },
      { name: "Nguyễn Thiện Nhân", id: "26030030" }
    ],
    major: "Công nghệ kỹ thuật ô tô",
    className: "DH26CO",
    advisor: "Nguyễn Thị Hà"
  }
};
