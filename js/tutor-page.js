/* AutoStudy AI — trang Gia sư AI (khi mở bằng đường dẫn #gia-su-ai) */
(function () {
  "use strict";
  var AS = window.AS, T = window.AUTOSTUDY_TUTOR;
  var STARTERS = [
    "Hãy lập kế hoạch học tập cho tôi trong tuần này.",
    "Hướng dẫn tôi quản lý thời gian học tập hiệu quả.",
    "Giúp tôi ôn tập môn Công nghệ số.",
    "Tạo câu hỏi Active Recall cho tôi.",
    "Hãy xây dựng lịch ôn tập trước kỳ thi.",
    "Giải thích kiến thức kỹ thuật ô tô dành cho sinh viên năm nhất.",
    "Đánh giá và điều chỉnh tiến độ học tập của tôi.",
    "Hãy hướng dẫn tôi học bằng phương pháp Socratic."
  ];

  function render(container) {
    var custom = !!T.gptUrl();
    container.innerHTML =
      '<div class="page tp-page">' +
      '<header class="page-head"><div><p class="eyebrow">Chức năng trọng tâm</p>' +
      '<h1 class="page-title" tabindex="-1">Gia sư AI</h1>' +
      '<p class="page-sub">Gia sư AI chạy trên ChatGPT. ChatGPT không cho nhúng vào trang web khác, nên bấm nút sẽ mở ChatGPT trong tab mới' +
      (custom ? ", đúng Custom GPT “AutoStudy AI – Gia sư học tập thông minh”." : ", kèm sẵn bộ hướng dẫn gia sư: ChatGPT nhận bộ hướng dẫn để giới thiệu 6 chức năng; bạn có thể cần bấm gửi.") + "</p></div></header>" +
      '<section class="panel tp-main" aria-labelledby="tp-h">' +
      '<div class="tp-id"><svg class="avatar" viewBox="0 0 72 72" aria-hidden="true"><rect width="72" height="72" rx="18" fill="#0B1220"/><rect x="14" y="20" width="44" height="34" rx="10" fill="#1E293B" stroke="#2563EB" stroke-width="2"/><path d="M24 40 A7 7 0 1 1 34 40" fill="none" stroke="#60A5FA" stroke-width="2.5" stroke-linecap="round"/><path d="M38 40 A7 7 0 1 1 48 40" fill="none" stroke="#60A5FA" stroke-width="2.5" stroke-linecap="round"/><path d="M29 39 L32 34" stroke="#F97316" stroke-width="2" stroke-linecap="round"/><path d="M43 39 L46 34" stroke="#F97316" stroke-width="2" stroke-linecap="round"/><path d="M30 48 H42" stroke="#94A3B8" stroke-width="2" stroke-linecap="round"/><path d="M36 20 V12" stroke="#94A3B8" stroke-width="2"/><circle cx="36" cy="11" r="3" fill="#F97316"/></svg>' +
      '<div><h2 id="tp-h">AutoStudy AI – Gia sư học tập thông minh</h2><p>' + (custom ? "Custom GPT" : "ChatGPT kèm bộ hướng dẫn AutoStudy AI") + '</p><p>Lập kế hoạch, quản lý thời gian, giải thích kiến thức, ôn tập, hỏi đáp Socratic, đánh giá tiến độ.</p></div></div>' +
      '<a class="btn btn--accent tp-go" id="tp-go"><i data-lucide="bot"></i>Trò chuyện với Gia sư AI<span class="sr-only"> (mở ChatGPT trong tab mới)</span><i data-lucide="external-link"></i></a>' +
      '<p class="hint">Cần đăng nhập ChatGPT bằng tài khoản của bạn. Gia sư chỉ đánh giá dựa trên thông tin bạn cung cấp; hãy kiểm chứng thông tin quan trọng với giáo trình.</p>' +
      "</section>" +
      '<section class="panel" aria-labelledby="tp-s-h"><div class="panel-head"><h2 id="tp-s-h">Bắt đầu nhanh</h2></div>' +
      '<p class="panel-sub">Bấm một câu để mở Gia sư AI với câu hỏi đó.</p><div class="chips tp-chips">' +
      STARTERS.map(function (s, i) { return '<a class="chip" data-starter="' + i + '">' + AS.esc(s) + '<span class="sr-only"> (mở ChatGPT trong tab mới)</span><i data-lucide="external-link"></i></a>'; }).join("") +
      "</div></section></div>";
    T.bind(container.querySelector("#tp-go"), null, AS.toast);
    Array.prototype.forEach.call(container.querySelectorAll("[data-starter]"), function (a) {
      T.bind(a, function () { return STARTERS[Number(a.getAttribute("data-starter"))]; }, AS.toast);
    });
  }

  AS.modules["gia-su-ai"] = { title: "Gia sư AI", render: render };
})();
