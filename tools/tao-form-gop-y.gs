/**
 * AutoStudy AI — tạo biểu mẫu Google Forms góp ý + bảng Google Sheets nhận câu trả lời.
 *
 * Cách dùng (chỉ chạy một lần):
 *  1. Mở https://script.google.com và bấm "Dự án mới".
 *  2. Xóa mã mẫu, dán toàn bộ tệp này vào, bấm biểu tượng Lưu.
 *  3. Ở thanh trên, chọn hàm "taoFormGopY" rồi bấm "Chạy".
 *  4. Cấp quyền cho chính tài khoản của bạn (script tạo Form và Sheets trong Drive của bạn).
 *  5. Mở "Nhật ký thực thi": sao chép dòng "LINK ĐIỀN FORM" và dán vào feedbackFormUrl trong js/config.js.
 *
 * Script không gửi dữ liệu đi đâu ngoài tài khoản Google của bạn.
 */
function taoFormGopY() {
  var form = FormApp.create('AutoStudy AI – Góp ý và đánh giá');
  form.setDescription(
    'Cảm ơn bạn đã dùng thử AutoStudy AI, sản phẩm học tập của sinh viên môn Công nghệ số ' +
    '(ngành Công nghệ kỹ thuật ô tô, Đại học Bà Rịa – Vũng Tàu). Góp ý của bạn giúp nhóm cải thiện website. ' +
    'Biểu mẫu không thu thập email; họ tên không bắt buộc.'
  );
  form.setCollectEmail(false);
  form.setConfirmationMessage('Đã ghi nhận góp ý của bạn. Cảm ơn bạn đã giúp AutoStudy AI tốt hơn!');
  form.setShowLinkToRespondAgain(true);

  form.addTextItem()
    .setTitle('Họ tên hoặc tên hiển thị')
    .setHelpText('Không bắt buộc.')
    .setRequired(false);

  form.addMultipleChoiceItem()
    .setTitle('Ngành học')
    .setChoiceValues(['Công nghệ kỹ thuật ô tô'])
    .showOtherOption(true)
    .setRequired(true);

  form.addCheckboxItem()
    .setTitle('Bạn đã sử dụng những chức năng nào?')
    .setChoiceValues([
      'Tổng quan', 'Kế hoạch học tập', 'Gia sư AI', 'Pomodoro', 'Active Recall',
      'Spaced Repetition', 'Socratic', 'Kiểm tra kiến thức', 'Tiến độ học tập',
      'Kiến thức môn học', 'Kho tài liệu', 'Công cụ nghiên cứu'
    ])
    .setRequired(true);

  form.addScaleItem()
    .setTitle('Mức độ dễ sử dụng')
    .setBounds(1, 5)
    .setLabels('Rất khó dùng', 'Rất dễ dùng')
    .setRequired(true);

  form.addScaleItem()
    .setTitle('Mức độ hữu ích cho việc học')
    .setBounds(1, 5)
    .setLabels('Không hữu ích', 'Rất hữu ích')
    .setRequired(true);

  form.addScaleItem()
    .setTitle('Đánh giá giao diện')
    .setBounds(1, 5)
    .setLabels('Chưa đẹp, khó nhìn', 'Đẹp, rõ ràng')
    .setRequired(true);

  // Câu hỏi xếp hạng bằng sao; nếu tài khoản chưa hỗ trợ thì dùng thang 1–5.
  var rating;
  try {
    rating = form.addRatingItem()
      .setTitle('Đánh giá chung (1 đến 5 sao)')
      .setRatingScaleLevel(5)
      .setRatingIcon(FormApp.RatingIconType.STAR);
  } catch (e) {
    rating = form.addScaleItem()
      .setTitle('Đánh giá chung (1 đến 5 sao)')
      .setBounds(1, 5)
      .setLabels('1 sao', '5 sao');
  }
  rating.setRequired(true);

  form.addParagraphTextItem()
    .setTitle('Nội dung góp ý')
    .setHelpText('Điều bạn thích, điều chưa ổn, lỗi bạn gặp phải…')
    .setRequired(true);

  form.addParagraphTextItem()
    .setTitle('Đề xuất cải thiện')
    .setHelpText('Không bắt buộc.')
    .setRequired(false);

  // Lưu câu trả lời vào một bảng Google Sheets mới.
  var sheet = SpreadsheetApp.create('AutoStudy AI – Góp ý (câu trả lời)');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());

  // Biểu mẫu tạo bằng script có thể ở trạng thái chưa xuất bản; xuất bản để mọi người điền được.
  try { form.setPublished(true); } catch (e) { /* tài khoản cũ: biểu mẫu đã xuất bản sẵn */ }
  try { form.setAcceptingResponses(true); } catch (e) {}

  Logger.log('LINK ĐIỀN FORM (dán vào feedbackFormUrl): ' + form.getPublishedUrl());
  Logger.log('Link chỉnh sửa form: ' + form.getEditUrl());
  Logger.log('Bảng câu trả lời: ' + sheet.getUrl());
}
