/*
 * AutoStudy AI — Góp ý.
 * Nhúng biểu mẫu Google Forms thật (feedbackFormUrl trong js/config.js); câu trả lời lưu vào Google Sheets
 * của biểu mẫu. Khi chưa có đường dẫn, trang không hiện biểu mẫu giả và không báo "đã gửi".
 */
(function () {
  "use strict";
  var AS = window.AS;
  var QUESTIONS = [
    ["Họ tên hoặc tên hiển thị", "Không bắt buộc"],
    ["Ngành học", "Chọn hoặc nhập"],
    ["Chức năng đã sử dụng", "Chọn nhiều"],
    ["Mức độ dễ sử dụng", "Thang 1–5"],
    ["Mức độ hữu ích", "Thang 1–5"],
    ["Đánh giá giao diện", "Thang 1–5"],
    ["Đánh giá chung", "1 đến 5 sao"],
    ["Nội dung góp ý", "Đoạn văn"],
    ["Đề xuất cải thiện", "Không bắt buộc"]
  ];

  function formUrl() {
    var u = (window.AUTOSTUDY_CONFIG || {}).feedbackFormUrl;
    return typeof u === "string" && /^https:\/\/docs\.google\.com\/forms\/\S+$/.test(u.trim()) ? u.trim() : "";
  }
  function embedUrl(u) {
    var clean = u.replace(/[?#].*$/, "").replace(/\/edit$/, "/viewform");
    return clean + "?embedded=true";
  }

  function render(container) {
    var url = formUrl();
    container.innerHTML =
      '<div class="page fb-page">' +
      '<header class="page-head"><div><p class="eyebrow">Đánh giá sản phẩm</p>' +
      '<h1 class="page-title" tabindex="-1">Góp ý</h1>' +
      '<p class="page-sub">Góp ý của bạn giúp nhóm thực hiện cải thiện AutoStudy AI. Biểu mẫu không thu thập email, họ tên không bắt buộc.</p></div>' +
      (url ? '<div class="page-actions"><a class="btn btn--secondary" href="' + AS.esc(url.replace(/[?#].*$/, "")) + '" target="_blank" rel="noopener"><i data-lucide="external-link"></i>Mở biểu mẫu trong tab mới<span class="sr-only"> (tab mới)</span></a></div>' : "") +
      "</header>" +
      (url ? embedded(url) : notConnected()) +
      "</div>";
    if (url) {
      var frame = container.querySelector("iframe");
      frame.addEventListener("load", function () { var l = container.querySelector(".fb-loading"); if (l) l.remove(); });
    }
  }

  function embedded(url) {
    return '<section class="panel fb-frame-wrap" aria-labelledby="fb-h"><h2 id="fb-h" class="sr-only">Biểu mẫu góp ý</h2>' +
      '<p class="fb-loading">Đang tải biểu mẫu Google Forms…</p>' +
      '<iframe class="fb-frame" src="' + AS.esc(embedUrl(url)) + '" title="Biểu mẫu góp ý AutoStudy AI (Google Forms)" loading="lazy">Đang tải…</iframe>' +
      '<p class="hint fb-note">Biểu mẫu do Google Forms cung cấp; câu trả lời được lưu vào Google Sheets của nhóm thực hiện. Nếu biểu mẫu không hiện, hãy bấm “Mở biểu mẫu trong tab mới”.</p></section>';
  }

  function notConnected() {
    return '<section class="panel" aria-labelledby="fb-nc-h"><div class="panel-head"><h2 id="fb-nc-h">Biểu mẫu chưa được kết nối</h2>' +
      '<span class="badge badge--warn"><i data-lucide="circle-alert"></i>Chưa cấu hình</span></div>' +
      '<p class="panel-sub">Website chưa có đường dẫn Google Forms nên chưa nhận góp ý. Trang này không hiện biểu mẫu giả và không báo “đã gửi” khi chưa có nơi lưu thật.</p>' +
      '<h3 class="fb-sub">Biểu mẫu sẽ gồm 9 câu hỏi</h3><ol class="fb-qs">' +
      QUESTIONS.map(function (q) { return "<li><span>" + q[0] + "</span><small>" + q[1] + "</small></li>"; }).join("") + "</ol>" +
      '<details class="rules fb-guide"><summary>Cách tạo biểu mẫu (dành cho nhóm thực hiện)</summary><ol>' +
      "<li>Mở <b>script.google.com</b>, bấm <b>Dự án mới</b>.</li>" +
      "<li>Xóa mã mẫu, dán toàn bộ tệp <code>tools/tao-form-gop-y.gs</code> trong mã nguồn website, bấm <b>Lưu</b>.</li>" +
      "<li>Chọn hàm <b>taoFormGopY</b>, bấm <b>Chạy</b>, cấp quyền cho tài khoản của bạn.</li>" +
      "<li>Mở <b>Nhật ký thực thi</b>, sao chép dòng <b>LINK ĐIỀN FORM</b>.</li>" +
      "<li>Dán vào <code>feedbackFormUrl</code> trong <code>js/config.js</code>. Biểu mẫu sẽ hiện ngay trên trang này.</li>" +
      "</ol></details></section>";
  }

  AS.modules["gop-y"] = { title: "Góp ý", render: render };
})();
