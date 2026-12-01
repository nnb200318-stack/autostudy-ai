/*
 * AutoStudy AI — bộ flashcard mẫu.
 * Nội dung kiến thức nền tảng, viết lại bằng lời của nhóm thực hiện; không trích từ giáo trình chính thức.
 * Khi có đề cương / giáo trình môn học, hãy đối chiếu và chỉnh sửa cho khớp.
 * Lưu ở dạng .js (không phải .json) để trang vẫn chạy khi mở trực tiếp bằng file:// (không cần máy chủ).
 */
window.AUTOSTUDY_SAMPLE_CARDS = [
  /* ---------- Công nghệ số ---------- */
  { subject: "Công nghệ số", front: "Số hóa (digitization) khác chuyển đổi số (digital transformation) như thế nào?",
    back: "Số hóa là chuyển thông tin từ dạng giấy/analog sang dạng số, ví dụ scan tài liệu thành PDF. Chuyển đổi số là thay đổi cả cách làm việc, học tập, vận hành dựa trên công nghệ số và dữ liệu." },
  { subject: "Công nghệ số", front: "Điện toán đám mây là gì? Cho một ví dụ sinh viên hay dùng.",
    back: "Là dùng tài nguyên máy tính (lưu trữ, xử lý, phần mềm) qua Internet theo nhu cầu thay vì chỉ trên máy cá nhân. Ví dụ: lưu bài tập trên Google Drive, làm việc nhóm trên Google Docs." },
  { subject: "Công nghệ số", front: "Quy tắc sao lưu 3-2-1 là gì?",
    back: "Giữ 3 bản dữ liệu, trên 2 loại phương tiện lưu trữ khác nhau, trong đó 1 bản để ở nơi khác (ví dụ trên đám mây)." },
  { subject: "Công nghệ số", front: "Xác thực hai yếu tố (2FA) bảo vệ tài khoản như thế nào?",
    back: "Ngoài mật khẩu, khi đăng nhập còn cần một yếu tố thứ hai như mã từ ứng dụng xác thực hoặc khóa bảo mật. Kẻ gian biết mật khẩu vẫn chưa vào được tài khoản." },
  { subject: "Công nghệ số", front: "Lừa đảo phishing là gì? Nêu 3 dấu hiệu nhận biết.",
    back: "Giả mạo tổ chức hoặc người quen để lấy mật khẩu, mã OTP, thông tin cá nhân. Dấu hiệu: đường link hoặc địa chỉ gửi lạ, hối thúc phải làm gấp, đòi cung cấp OTP/mật khẩu." },
  { subject: "Công nghệ số", front: "Đặt tên tệp học tập thế nào để dễ tìm lại?",
    back: "Dùng một quy tắc thống nhất, ví dụ Môn_NộiDung_NămThángNgày_PhiênBản: CNS_BaiTap1_20261201_v2.docx. Ngày viết dạng năm-tháng-ngày giúp tệp tự sắp xếp đúng thứ tự." },
  { subject: "Công nghệ số", front: "Giấy phép Creative Commons CC BY cho phép gì?",
    back: "Được sao chép, chia sẻ, chỉnh sửa (kể cả mục đích thương mại) với điều kiện ghi công tác giả và nêu rõ giấy phép." },
  { subject: "Công nghệ số", front: "Dùng AI khi làm bài tập thế nào để không vi phạm liêm chính học thuật?",
    back: "Làm theo quy định của giảng viên; không nộp nội dung AI viết như bài của mình; ghi rõ phần nào có hỗ trợ của AI; tự kiểm chứng thông tin và nguồn trích dẫn." },

  /* ---------- Trí tuệ nhân tạo ---------- */
  { subject: "Trí tuệ nhân tạo", front: "Trí tuệ nhân tạo (AI) là gì?",
    back: "Lĩnh vực xây dựng hệ thống máy tính làm được những việc thường cần trí thông minh của con người: nhận dạng hình ảnh, hiểu ngôn ngữ, dự đoán, ra quyết định." },
  { subject: "Trí tuệ nhân tạo", front: "Học máy (machine learning) khác lập trình truyền thống ở điểm nào?",
    back: "Lập trình truyền thống: con người viết sẵn quy tắc. Học máy: hệ thống tự rút ra quy luật từ dữ liệu ví dụ, rồi dùng quy luật đó cho dữ liệu mới." },
  { subject: "Trí tuệ nhân tạo", front: "Học có giám sát (supervised learning) là gì? Ví dụ trong ô tô?",
    back: "Học từ dữ liệu đã gán nhãn (đầu vào kèm đáp án đúng). Ví dụ: hàng nghìn ảnh biển báo kèm tên biển báo để mô hình học nhận dạng biển báo." },
  { subject: "Trí tuệ nhân tạo", front: "AI tạo sinh (Generative AI) là gì?",
    back: "AI tạo ra nội dung mới như văn bản, hình ảnh, âm thanh, mã lập trình, dựa trên các mẫu học được từ lượng dữ liệu rất lớn. Ví dụ: ChatGPT." },
  { subject: "Trí tuệ nhân tạo", front: "Mô hình ngôn ngữ lớn (LLM) tạo ra câu trả lời bằng cách nào?",
    back: "Dự đoán lần lượt từng phần chữ (token) tiếp theo phù hợp nhất với ngữ cảnh, dựa trên những gì đã học. Vì vậy câu trả lời có thể trôi chảy nhưng vẫn sai." },
  { subject: "Trí tuệ nhân tạo", front: "“Ảo giác” (hallucination) của AI là gì? Cách phòng tránh?",
    back: "Khi AI đưa ra thông tin nghe hợp lý nhưng sai hoặc bịa, kể cả nguồn tham khảo không tồn tại. Phòng tránh: yêu cầu nguồn, mở nguồn ra kiểm tra, đối chiếu với giáo trình." },
  { subject: "Trí tuệ nhân tạo", front: "Một prompt tốt thường gồm những thành phần nào?",
    back: "Vai trò (AI đóng vai gì), bối cảnh, nhiệm vụ cụ thể, định dạng kết quả mong muốn, giới hạn/ràng buộc và ví dụ nếu có." },
  { subject: "Trí tuệ nhân tạo", front: "Những thông tin nào không nên nhập vào chatbot AI công cộng?",
    back: "Mật khẩu, mã OTP, số CCCD, thông tin cá nhân nhạy cảm của mình hoặc người khác, tài liệu nội bộ chưa được phép chia sẻ." },

  /* ---------- Kỹ thuật ô tô cơ bản ---------- */
  { subject: "Kỹ thuật ô tô cơ bản", front: "Động cơ đốt trong 4 kỳ gồm những kỳ nào, theo thứ tự?",
    back: "Nạp – Nén – Nổ (sinh công) – Xả. Trục khuỷu quay 2 vòng cho một chu trình." },
  { subject: "Kỹ thuật ô tô cơ bản", front: "Tỷ số nén của động cơ là gì?",
    back: "Tỷ số giữa thể tích toàn phần của xi lanh (piston ở điểm chết dưới) và thể tích buồng cháy (piston ở điểm chết trên)." },
  { subject: "Kỹ thuật ô tô cơ bản", front: "Hệ thống chống bó cứng phanh ABS làm gì?",
    back: "Dựa vào cảm biến tốc độ bánh xe, ABS điều chỉnh áp suất phanh ở bánh sắp bị khóa khi phanh gấp, giúp xe vẫn đánh lái được." },
  { subject: "Kỹ thuật ô tô cơ bản", front: "ECU trên ô tô là gì?",
    back: "Bộ điều khiển điện tử: nhận tín hiệu từ cảm biến, xử lý theo chương trình, rồi điều khiển cơ cấu chấp hành như kim phun, bô bin đánh lửa." },
  { subject: "Kỹ thuật ô tô cơ bản", front: "Cổng chẩn đoán OBD-II dùng để làm gì?",
    back: "Kết nối máy chẩn đoán để đọc mã lỗi (DTC) và dữ liệu cảm biến do hệ thống điều khiển trên xe ghi nhận." },
  { subject: "Kỹ thuật ô tô cơ bản", front: "CAN bus trên ô tô là gì?",
    back: "Mạng truyền thông cho phép nhiều ECU trao đổi dữ liệu với nhau qua một đường truyền chung (thường là hai dây CAN-High và CAN-Low)." },
  { subject: "Kỹ thuật ô tô cơ bản", front: "Cảm biến oxy (cảm biến lambda) đo gì và để làm gì?",
    back: "Đo lượng oxy trong khí xả. ECU dùng tín hiệu này để điều chỉnh tỷ lệ hòa khí (không khí – nhiên liệu) cho phù hợp." },
  { subject: "Kỹ thuật ô tô cơ bản", front: "Xe điện thuần (BEV) khác xe hybrid (HEV) thế nào?",
    back: "BEV chỉ dùng mô-tơ điện và pin, sạc từ nguồn điện bên ngoài. HEV kết hợp động cơ đốt trong với mô-tơ điện; pin được nạp trong lúc xe vận hành, không cắm sạc." },
  { subject: "Kỹ thuật ô tô cơ bản", front: "Phanh tái sinh (regenerative braking) hoạt động thế nào?",
    back: "Khi giảm tốc, mô-tơ điện chuyển sang làm máy phát, biến động năng của xe thành điện năng để nạp lại cho pin." },
  { subject: "Kỹ thuật ô tô cơ bản", front: "ADAS là gì? Kể 3 ví dụ.",
    back: "Hệ thống hỗ trợ người lái nâng cao, dùng camera, radar và các cảm biến khác. Ví dụ: phanh khẩn cấp tự động (AEB), cảnh báo chệch làn đường, kiểm soát hành trình thích ứng (ACC)." }
];
