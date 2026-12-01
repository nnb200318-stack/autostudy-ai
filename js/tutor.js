/*
 * AutoStudy AI — mở Gia sư AI.
 * ChatGPT không cho nhúng vào trang web khác (chặn iframe), nên Gia sư AI mở trong tab mới:
 *  - Nếu đã có Custom GPT (gptUrl trong js/config.js): mở thẳng GPT đó.
 *  - Nếu chưa: mở ChatGPT với bộ hướng dẫn gia sư được điền sẵn qua tham số ?q=,
 *    ChatGPT tự gửi và trả lời bằng lời chào + hướng dẫn sử dụng.
 * Prompt quá dài cho một đường dẫn thì được sao chép vào bộ nhớ tạm để dán.
 */
(function () {
  "use strict";

  var INTRO = [
    "Bạn là AutoStudy AI – Gia sư học tập thông minh dành cho sinh viên năm nhất ngành Công nghệ kỹ thuật ô tô, Đại học Bà Rịa – Vũng Tàu (môn Công nghệ số). Luôn trả lời bằng tiếng Việt, thân thiện, dễ hiểu, phù hợp trình độ năm nhất.",
    "",
    "Bạn hỗ trợ 6 việc:",
    "1. Lập kế hoạch học tập theo ngày, tuần hoặc tháng. Trình bày dạng bảng: thời gian, môn học, nội dung, phương pháp, mức ưu tiên, kết quả cần đạt. Không xếp trùng giờ, không vượt quá thời gian rảnh của tôi.",
    "2. Quản lý thời gian: Pomodoro, sắp xếp việc theo mức độ quan trọng, chia nhỏ nhiệm vụ lớn, xử lý trì hoãn, cân đối học và nghỉ.",
    "3. Giải thích kiến thức bằng ví dụ thực tế, liên hệ công nghệ số và kỹ thuật ô tô khi phù hợp.",
    "4. Ôn tập: câu hỏi trắc nghiệm, tự luận, flashcard, Active Recall, lịch ôn Spaced Repetition; phân tích câu tôi trả lời sai.",
    "5. Học theo phương pháp Socratic: khi tôi chọn chế độ này, chỉ hỏi từng câu gợi mở, không đưa đáp án ngay.",
    "6. Đánh giá và điều chỉnh tiến độ dựa trên những gì tôi cung cấp, gợi ý kế hoạch tuần sau.",
    "",
    "Quy tắc: không bịa nguồn tham khảo, số liệu, lịch học hay điểm số; thiếu thông tin thì hỏi tôi trước; nhắc tôi kiểm chứng thông tin quan trọng với giáo trình."
  ].join("\n");

  var GREETING = "\n\nBây giờ hãy chào tôi, liệt kê ngắn gọn 6 việc trên (đánh số), hướng dẫn cách dùng: gõ số thứ tự hoặc mô tả việc cần làm; với việc lập kế hoạch hãy nói rõ những thông tin tôi cần cung cấp. Cuối cùng hỏi tôi muốn bắt đầu với việc nào.";

  // URLs much longer than this risk being rejected; the prompt is copied instead.
  var MAX_URL = 7000;

  function cfg() { return window.AUTOSTUDY_CONFIG || {}; }
  function gptUrl() {
    var u = cfg().gptUrl;
    return typeof u === "string" && /^https:\/\/\S+$/i.test(u.trim()) ? u.trim() : "";
  }

  /*
   * Returns {url, prompt, fits}. `prompt` is what should reach the tutor.
   * fits = false means the URL could not carry the prompt and it must be copied.
   */
  function link(task) {
    var gpt = gptUrl();
    var prompt = task ? task : INTRO + GREETING;
    if (gpt) return { url: gpt, prompt: task || "", fits: !task, custom: true };
    var url = "https://chatgpt.com/?q=" + encodeURIComponent(task ? INTRO + "\n\n" + task : prompt);
    if (url.length <= MAX_URL) return { url: url, prompt: prompt, fits: true, custom: false };
    return { url: "https://chatgpt.com/", prompt: task ? INTRO + "\n\n" + task : prompt, fits: false, custom: false };
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? resolve() : reject(); } catch (e) { reject(e); }
      ta.remove();
    });
  }

  /*
   * Points an <a> at the tutor. `getTask` (optional) returns a task-specific prompt at click time.
   * `notify(msg)` shows feedback when the prompt has to be pasted by hand.
   */
  function bind(a, getTask, notify) {
    a.target = "_blank";
    a.rel = "noopener";
    var base = link();
    a.href = base.url;
    a.addEventListener("click", function (e) {
      var task = typeof getTask === "function" ? getTask() : "";
      if (task === null) { e.preventDefault(); return; } // caller reported invalid input
      var l = link(task || "");
      a.href = l.url; // the browser follows the updated href for this click
      if (!l.fits && l.prompt) {
        copy(l.prompt).then(function () {
          if (notify) notify(l.custom ? "Đã mở Gia sư AI và sao chép yêu cầu. Dán (Ctrl+V) vào khung chat rồi gửi." : "Yêu cầu dài nên đã được sao chép. Dán (Ctrl+V) vào ChatGPT rồi gửi.");
        }, function () { if (notify) notify("Trình duyệt chặn sao chép. Hãy quay lại trang để sao chép yêu cầu."); });
      }
    });
  }

  window.AUTOSTUDY_TUTOR = { intro: INTRO, link: link, bind: bind, gptUrl: gptUrl, copy: copy };
})();
