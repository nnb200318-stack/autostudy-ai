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

  // Đường dẫn tới từng trang chức năng. Để trống = trang đang xây dựng.
  modules: {
    dashboard: "app.html#tong-quan",
    planner: "app.html#ke-hoach",
    tutor: "",
    pomodoro: "app.html#pomodoro",
    recall: "app.html#active-recall",
    spaced: "app.html#spaced-repetition",
    socratic: "app.html#socratic",
    quiz: "app.html#kiem-tra",
    progress: "app.html#tien-do"
  },

  // Thông tin sinh viên thực hiện — điền khi có
  student: {
    name: "",
    id: "",
    className: "",
    advisor: ""
  }
};
