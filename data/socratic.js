/*
 * AutoStudy AI — chuỗi câu hỏi Socratic.
 * Mỗi chuỗi: một câu hỏi lớn, 4 câu hỏi gợi mở (kèm gợi ý ẩn), và "ý chính tham khảo"
 * chỉ hiện SAU KHI sinh viên tự viết kết luận. Không có chấm điểm, không có câu trả lời của AI.
 * Nội dung do nhóm thực hiện biên soạn; cần đối chiếu với giáo trình khi có.
 */
window.AUTOSTUDY_SOCRATIC_TOPICS = [
  { id: "cns", label: "Công nghệ số", icon: "cpu" },
  { id: "ai", label: "Trí tuệ nhân tạo", icon: "brain" },
  { id: "tg", label: "Quản lý thời gian", icon: "timer" },
  { id: "oto", label: "Kiến thức ô tô", icon: "car" },
  { id: "hoc", label: "Giải quyết vấn đề học tập", icon: "puzzle" }
];

window.AUTOSTUDY_SOCRATIC = [
  /* ---------- Công nghệ số ---------- */
  { id: "cns-a", topic: "cns", question: "Vì sao chỉ lưu bài tập trên một chiếc máy tính cá nhân là có rủi ro?",
    steps: [
      { q: "Trong một học kỳ, điều gì có thể xảy ra với chiếc máy tính đó?", hint: "Nghĩ tới phần cứng, phần mềm và cả những sự cố ngoài ý muốn." },
      { q: "Nếu chuyện đó xảy ra đúng một ngày trước hạn nộp, bạn sẽ mất những gì?", hint: "Không chỉ là tệp: còn thời gian, điểm số, công sức của cả nhóm." },
      { q: "Có những cách nào để có thêm bản sao? Mỗi cách có ưu và nhược điểm gì?", hint: "So sánh USB, ổ cứng ngoài, lưu trữ đám mây, gửi tệp cho chính mình." },
      { q: "Làm sao để việc sao lưu tự diễn ra mà bạn không cần nhớ?", hint: "Có cách nào để mọi thay đổi được lưu ở nơi khác ngay khi bạn làm?" }
    ],
    keyPoints: [
      "Máy có thể hỏng ổ cứng, nhiễm mã độc, bị mất hoặc phải cài lại hệ điều hành.",
      "Quy tắc 3-2-1: 3 bản, trên 2 loại phương tiện, 1 bản ở nơi khác.",
      "Làm việc trực tiếp trên dịch vụ đám mây hoặc bật đồng bộ thư mục giúp sao lưu tự động.",
      "Đặt tên tệp có ngày và phiên bản để quay lại bản trước khi cần."
    ] },
  { id: "cns-b", topic: "cns", question: "Làm sao biết một tin nhắn “bạn trúng học bổng” là thật hay lừa đảo?",
    steps: [
      { q: "Ai là người gửi? Bạn kiểm tra danh tính người gửi bằng cách nào?", hint: "Xem kỹ địa chỉ email, tên miền, số điện thoại." },
      { q: "Tin nhắn yêu cầu bạn làm gì, và vì sao nó lại hối thúc bạn làm ngay?", hint: "Áp lực thời gian ảnh hưởng thế nào tới việc suy nghĩ kỹ?" },
      { q: "Một tổ chức chính đáng có cần mã OTP hay mật khẩu của bạn không? Vì sao?", hint: "Mã OTP được gửi cho bạn để làm gì?" },
      { q: "Bạn sẽ kiểm chứng thông tin này qua kênh nào khác?", hint: "Kênh nào bạn tự tìm đến, chứ không phải đường link có sẵn trong tin nhắn?" }
    ],
    keyPoints: [
      "Dấu hiệu lừa đảo: người gửi lạ, hối thúc, phần thưởng hấp dẫn bất ngờ, yêu cầu OTP/mật khẩu.",
      "OTP dùng để xác nhận chính bạn; không tổ chức chính đáng nào cần bạn gửi lại OTP.",
      "Kiểm chứng qua website chính thức hoặc phòng ban của trường mà bạn tự tìm, không qua link trong tin nhắn.",
      "Nếu lỡ cung cấp thông tin: đổi mật khẩu ngay, bật xác thực hai yếu tố, báo cho đơn vị liên quan."
    ] },

  /* ---------- Trí tuệ nhân tạo ---------- */
  { id: "ai-a", topic: "ai", question: "Vì sao không nên tin ngay một câu trả lời của chatbot AI?",
    steps: [
      { q: "Chatbot tạo câu trả lời bằng cách tra cứu sự thật hay bằng cách dự đoán chữ tiếp theo?", hint: "Mô hình ngôn ngữ lớn được huấn luyện để làm gì với văn bản?" },
      { q: "Nếu nó dự đoán, điều gì khiến một câu trả lời nghe rất tự tin mà vẫn sai?", hint: "Câu văn trôi chảy có đồng nghĩa với thông tin đúng không?" },
      { q: "Với một thông số kỹ thuật, ví dụ áp suất lốp khuyến nghị của một mẫu xe, bạn sẽ kiểm chứng ở đâu?", hint: "Ai là người công bố thông số đó một cách chính thức?" },
      { q: "Vậy dùng AI khi nào thì hữu ích và an toàn?", hint: "Phân biệt việc nhờ AI giải thích, gợi ý với việc lấy AI làm nguồn số liệu." }
    ],
    keyPoints: [
      "Mô hình ngôn ngữ sinh văn bản bằng cách dự đoán phần chữ tiếp theo, không tra một kho sự thật.",
      "AI có thể “ảo giác”: bịa thông tin hoặc nguồn tham khảo mà vẫn nghe hợp lý.",
      "Thông số kỹ thuật cần lấy từ nguồn chính thức: sách hướng dẫn sử dụng xe, nhãn thông số trên xe, tài liệu nhà sản xuất.",
      "AI hữu ích để giải thích, gợi ý ý tưởng, tạo câu hỏi ôn tập; thông tin quan trọng luôn phải kiểm chứng."
    ] },
  { id: "ai-b", topic: "ai", question: "Một hệ thống nhận diện biển báo trên ô tô “học” như thế nào?",
    steps: [
      { q: "Để nhận ra biển “Cấm đỗ xe”, một người cần những gì?", hint: "Bạn đã nhận ra biển báo này nhờ đâu?" },
      { q: "Vậy máy cần loại dữ liệu nào, và dữ liệu đó phải được chuẩn bị ra sao?", hint: "Ảnh thôi đã đủ chưa, hay cần thêm thông tin gì đi kèm mỗi ảnh?" },
      { q: "Nếu dữ liệu chỉ toàn ảnh chụp ban ngày trời nắng, điều gì xảy ra khi trời mưa hoặc ban đêm?", hint: "Máy chỉ giỏi những gì nó đã được thấy." },
      { q: "Vì sao người lái vẫn phải chịu trách nhiệm dù xe có hệ thống hỗ trợ?", hint: "Hệ thống có thể sai trong những tình huống nào?" }
    ],
    keyPoints: [
      "Đây là học có giám sát: mô hình học từ rất nhiều ảnh đã được gán nhãn đúng.",
      "Dữ liệu càng đa dạng (thời tiết, ánh sáng, góc chụp, biển bị che) thì mô hình càng ổn định.",
      "Trong điều kiện chưa gặp khi huấn luyện, mô hình dễ nhận sai.",
      "Hệ thống hỗ trợ người lái (ADAS) chỉ hỗ trợ; người lái vẫn phải quan sát và chịu trách nhiệm."
    ] },

  /* ---------- Quản lý thời gian ---------- */
  { id: "tg-a", topic: "tg", question: "Vì sao sinh viên cần lập kế hoạch học tập?",
    steps: [
      { q: "Điều gì xảy ra khi bạn không xác định thời hạn hoàn thành?", hint: "Nhớ lại một việc không có hạn: nó thường được làm lúc nào?" },
      { q: "Làm thế nào để biết nhiệm vụ nào cần ưu tiên?", hint: "Thử xếp việc theo hai tiêu chí: quan trọng và khẩn cấp." },
      { q: "Bạn có thể chia một nhiệm vụ lớn thành những phần nhỏ như thế nào?", hint: "Phần nhỏ nhất bạn có thể bắt đầu ngay trong 25 phút là gì?" },
      { q: "Khi kế hoạch bị trễ, bạn sẽ điều chỉnh thế nào thay vì bỏ cuộc?", hint: "Kế hoạch là bản cam kết cứng nhắc hay công cụ để điều chỉnh?" }
    ],
    keyPoints: [
      "Không có thời hạn, việc dễ bị trì hoãn và dồn lại sát ngày nộp.",
      "Ma trận Eisenhower giúp phân loại: làm ngay, lên lịch, giao bớt, loại bỏ.",
      "Chia nhỏ nhiệm vụ giúp dễ bắt đầu, dễ ước lượng thời gian và theo dõi tiến độ.",
      "Xem lại kế hoạch mỗi tuần; khi trễ thì tìm nguyên nhân và sắp xếp lại thay vì bỏ cả kế hoạch."
    ] },
  { id: "tg-b", topic: "tg", question: "Vì sao mình hay để bài tập đến sát hạn mới làm?",
    steps: [
      { q: "Lần gần nhất bạn trì hoãn, bạn đã làm gì thay vào đó? Cảm giác lúc ấy thế nào?", hint: "Việc thay thế đó dễ hơn hay vui hơn bài tập ở điểm nào?" },
      { q: "Nhiệm vụ đó có điểm bắt đầu rõ ràng không, hay quá lớn và mơ hồ?", hint: "Nếu phải làm ngay bây giờ, bạn có biết thao tác đầu tiên là gì không?" },
      { q: "Nếu chỉ cam kết làm 25 phút, bước đầu tiên nhỏ nhất bạn có thể làm là gì?", hint: "Mở tệp, đọc đề, viết dàn ý ba dòng… chọn một việc thật nhỏ." },
      { q: "Môi trường xung quanh có thể thay đổi gì để bắt đầu dễ hơn?", hint: "Điện thoại ở đâu? Bạn ngồi học ở đâu, lúc mấy giờ?" }
    ],
    keyPoints: [
      "Trì hoãn thường đến từ việc né cảm giác khó chịu, không phải do lười.",
      "Nhiệm vụ mơ hồ khó bắt đầu; xác định bước đầu tiên thật cụ thể.",
      "Cam kết một phiên Pomodoro 25 phút giúp vượt qua lúc bắt đầu.",
      "Giảm xao nhãng (cất điện thoại, chỗ học cố định) và tự đặt hạn riêng sớm hơn hạn nộp."
    ] },

  /* ---------- Kiến thức ô tô ---------- */
  { id: "oto-a", topic: "oto", question: "Vì sao ô tô cần hệ thống ABS khi phanh gấp?",
    steps: [
      { q: "Khi bánh xe bị bó cứng và trượt trên mặt đường, người lái còn đánh lái được không? Vì sao?", hint: "Bánh đang trượt có còn “bám” để đổi hướng xe không?" },
      { q: "Độ bám giữa lốp và mặt đường khi lốp còn lăn so với khi lốp trượt khác nhau thế nào?", hint: "Nhớ lại ma sát nghỉ và ma sát trượt trong vật lý." },
      { q: "Để ngăn bánh bị khóa, hệ thống cần biết thông tin gì? Thông tin đó lấy từ đâu?", hint: "Làm sao biết một bánh đang chậm lại bất thường so với các bánh khác?" },
      { q: "Khi phát hiện một bánh sắp khóa, hệ thống có thể làm gì với áp suất phanh ở bánh đó?", hint: "Hệ thống không “nhả phanh hẳn” mà điều chỉnh liên tục." }
    ],
    keyPoints: [
      "Bánh bị khóa trượt trên mặt đường làm mất khả năng đánh lái.",
      "Lốp còn lăn bám đường tốt hơn lốp đang trượt.",
      "ABS dùng cảm biến tốc độ từng bánh xe để phát hiện bánh sắp bị khóa.",
      "Bộ điều khiển ABS giảm, giữ rồi tăng lại áp suất phanh ở bánh đó nhiều lần mỗi giây."
    ] },
  { id: "oto-b", topic: "oto", question: "Vì sao phanh tái sinh giúp xe điện tiết kiệm năng lượng?",
    steps: [
      { q: "Khi một chiếc xe thông thường phanh, động năng của xe biến thành dạng năng lượng nào?", hint: "Sờ vào đĩa phanh sau khi xuống dốc dài sẽ thấy gì?" },
      { q: "Mô-tơ điện và máy phát điện có điểm gì giống nhau?", hint: "Cả hai cùng dựa trên hiện tượng vật lý nào?" },
      { q: "Nếu mô-tơ hoạt động như máy phát khi xe giảm tốc, năng lượng thu được đi đâu?", hint: "Trên xe điện, đâu là nơi chứa năng lượng?" },
      { q: "Khi nào phanh tái sinh thu hồi được nhiều năng lượng nhất, và khi nào xe vẫn phải dùng phanh ma sát?", hint: "So sánh đi trong phố với đi đường cao tốc; nghĩ cả tới lúc pin đã đầy hoặc khi phanh gấp." }
    ],
    keyPoints: [
      "Phanh ma sát biến động năng thành nhiệt và năng lượng đó mất đi.",
      "Mô-tơ điện và máy phát cùng dựa trên cảm ứng điện từ, nên mô-tơ có thể làm máy phát.",
      "Năng lượng thu hồi được nạp lại vào pin.",
      "Thu hồi nhiều khi giảm tốc thường xuyên hoặc xuống dốc; vẫn cần phanh ma sát khi phanh gấp hoặc khi pin không nhận thêm điện (ví dụ pin đầy)."
    ] },

  /* ---------- Giải quyết vấn đề học tập ---------- */
  { id: "hoc-a", topic: "hoc", question: "Mình đọc giáo trình ba lần mà vẫn không làm được bài tập. Vấn đề nằm ở đâu?",
    steps: [
      { q: "Đọc lại giúp bạn nhận ra nội dung, hay giúp bạn tự nhớ lại và vận dụng nó?", hint: "“Thấy quen” và “tự làm được” có giống nhau không?" },
      { q: "Nếu gấp sách lại, bạn giải thích được khái niệm chính bằng lời của mình không?", hint: "Thử giải thích cho một người bạn chưa học môn này." },
      { q: "Bài tập đòi hỏi kỹ năng gì mà việc đọc chưa luyện cho bạn?", hint: "Đọc là tiếp nhận; bài tập yêu cầu bạn làm gì với kiến thức?" },
      { q: "Buổi học tiếp theo, bạn sẽ đổi cách học cụ thể như thế nào?", hint: "Chọn một phương pháp: tự kiểm tra, làm ví dụ mẫu rồi tự làm lại, giải thích kiểu Feynman." }
    ],
    keyPoints: [
      "Đọc lại tạo cảm giác quen thuộc nhưng chưa rèn khả năng tự nhớ lại và vận dụng.",
      "Không giải thích lại được bằng lời của mình là dấu hiệu chưa hiểu sâu.",
      "Bài tập cần luyện vận dụng: làm theo ví dụ mẫu, rồi tự làm bài tương tự.",
      "Kết hợp Active Recall, giải thích kiểu Feynman và hỏi giảng viên ở chỗ còn vướng."
    ] },
  { id: "hoc-b", topic: "hoc", question: "Làm bài nhóm mà có thành viên không đóng góp, nhóm nên xử lý thế nào?",
    steps: [
      { q: "Nhóm đã thống nhất rõ ai làm việc gì, hạn nào chưa? Thỏa thuận đó có được ghi lại không?", hint: "Nếu không có phân công bằng văn bản, mọi người có hiểu giống nhau không?" },
      { q: "Có thể có những lý do gì khiến bạn ấy không đóng góp? Nhóm đã hỏi trực tiếp chưa?", hint: "Thử đặt mình vào vị trí bạn ấy trước khi kết luận." },
      { q: "Cách trao đổi nào giúp giải quyết vấn đề mà không làm căng thẳng thêm?", hint: "Nói về việc cần làm và hạn, thay vì nói về con người." },
      { q: "Nếu đã trao đổi mà không thay đổi, bước tiếp theo hợp lý là gì?", hint: "Ai có trách nhiệm đánh giá bài nhóm, và họ cần thông tin gì?" }
    ],
    keyPoints: [
      "Phân công rõ ràng bằng văn bản (việc, người làm, hạn) ngay từ đầu.",
      "Hỏi trực tiếp, lắng nghe lý do trước khi kết luận.",
      "Trao đổi tập trung vào công việc; dùng công cụ chung (như Google Docs) để thấy rõ đóng góp.",
      "Nếu không cải thiện, báo giảng viên theo quy định của lớp, kèm bằng chứng phân công."
    ] }
];
