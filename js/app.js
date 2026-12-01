/* AutoStudy AI — app shell: navigation, routing, theme, placeholders */
(function () {
  "use strict";
  var AS = window.AS;
  var root = document.documentElement;

  var ROUTES = [
    { id: "tong-quan", label: "Tổng quan", icon: "layout-dashboard" },
    { id: "kien-thuc", label: "Kiến thức môn học", icon: "book-open" },
    { id: "ke-hoach", label: "Kế hoạch học tập", icon: "calendar-days" },
    { id: "gia-su-ai", label: "Gia sư AI", icon: "bot", external: true },
    { id: "pomodoro", label: "Pomodoro", icon: "timer" },
    { id: "active-recall", label: "Active Recall", icon: "layers" },
    { id: "spaced-repetition", label: "Spaced Repetition", icon: "repeat" },
    { id: "socratic", label: "Socratic", icon: "message-circle-question" },
    { id: "kho-tai-lieu", label: "Kho tài liệu", icon: "library" },
    { id: "cong-cu", label: "Công cụ nghiên cứu", icon: "search-check", landing: "index.html#cong-cu" },
    { id: "kiem-tra", label: "Kiểm tra kiến thức", icon: "clipboard-check" },
    { id: "tien-do", label: "Tiến độ học tập", icon: "gauge" },
    { id: "gop-y", label: "Góp ý", icon: "message-square-heart" },
    { id: "gioi-thieu", label: "Giới thiệu đề tài", icon: "info", landing: "index.html#de-tai" }
  ];

  var PLACEHOLDER_TEXT = {
    "kien-thuc": "11 chủ đề đề xuất về công nghệ số, AI và công nghệ ô tô, mỗi chủ đề có nội dung trọng tâm, ví dụ, câu hỏi ôn tập và tài liệu tham khảo.",
    "gia-su-ai": "Ảnh đại diện, lời chào, câu hỏi gợi ý và nút mở Custom GPT thật trên ChatGPT.",
    "pomodoro": "Đồng hồ 25/5/15 phút có thể tùy chỉnh, lưu số phiên và tổng thời gian tập trung vào bảng tổng quan.",
    "active-recall": "Flashcard hai mặt: tạo, sửa, xóa, phân loại theo môn, đánh dấu đã nhớ / chưa nhớ, kèm câu hỏi trắc nghiệm.",
    "spaced-repetition": "Lịch ôn 1 – 2 – 4 – 8 – 15 – 31 ngày, tự giãn hoặc rút ngắn theo mức nhớ; xem mục đến hạn, quá hạn, đã xong.",
    "socratic": "Chuỗi câu hỏi gợi mở theo chủ đề và nút mở Gia sư AI với prompt Socratic có sẵn.",
    "kho-tai-lieu": "Tài liệu có nguồn và đường dẫn thật, tìm kiếm và lọc theo chủ đề.",
    "cong-cu": "Thẻ ChatGPT, ChatPDF, SciSpace, Perplexity, Google Scholar, Drive, Calendar, Sheets kèm hướng dẫn sử dụng.",
    "kiem-tra": "Trắc nghiệm luyện tập theo 5 chủ đề, chấm điểm tự động, giải thích đáp án, lưu lịch sử.",
    "tien-do": "Bảng tiến độ 11 cột, biểu đồ theo tuần, theo môn, Pomodoro, kết quả kiểm tra và mức nhớ flashcard.",
    "gop-y": "Biểu mẫu góp ý kết nối Google Forms. Website sẽ không báo đã gửi khi chưa có kết nối thật.",
    "gioi-thieu": "Thông tin đề tài, mục tiêu, quy trình xây dựng, hạn chế và hướng phát triển."
  };

  function icons() { if (window.lucide) window.lucide.createIcons(); }

  /* ---------- nav ---------- */
  var nav = document.getElementById("sb-nav");
  nav.innerHTML = ROUTES.map(function (r, i) {
    if (r.external) {
      // opens ChatGPT straight away in a new tab, with the tutor instructions pre-filled
      return '<li><a data-tutor title="' + AS.esc(r.label) + ' (mở ChatGPT trong tab mới)" aria-label="' + AS.esc(r.label) + ', mở ChatGPT trong tab mới">' +
        '<i data-lucide="' + r.icon + '"></i><span class="sb-label">' + AS.esc(r.label) + '</span>' +
        '<span class="sb-ext sb-label" aria-hidden="true"><i data-lucide="external-link"></i></span></a></li>';
    }
    var ready = !!AS.modules[r.id];
    return '<li><a href="#' + r.id + '" data-route="' + r.id + '" title="' + AS.esc(r.label) + '">' +
      '<i data-lucide="' + r.icon + '"></i><span class="sb-label">' + AS.esc(r.label) + "</span>" +
      (ready ? "" : '<span class="sb-soon sb-label" aria-label="đang xây dựng">Sắp có</span>') +
      "</a></li>";
  }).join("");

  Array.prototype.forEach.call(nav.querySelectorAll("[data-tutor]"), function (a) {
    window.AUTOSTUDY_TUTOR.bind(a, null, AS.toast);
  });

  /* ---------- sidebar (mobile drawer + desktop collapse) ---------- */
  var sidebar = document.getElementById("sidebar");
  var overlay = document.getElementById("sb-overlay");
  var menuToggle = document.getElementById("menu-toggle");
  var mq = window.matchMedia("(max-width: 959px)");

  function openDrawer(open) {
    sidebar.classList.toggle("is-open", open);
    overlay.hidden = !open;
    menuToggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("no-scroll", open);
    document.querySelector(".main-col").inert = open; // keep Tab inside the open drawer
    if (open) { var a = sidebar.querySelector('[aria-current="page"]') || sidebar.querySelector("a"); a.focus(); }
  }
  menuToggle.addEventListener("click", function () { openDrawer(true); });
  document.getElementById("sb-close").addEventListener("click", function () { openDrawer(false); menuToggle.focus(); });
  overlay.addEventListener("click", function () { openDrawer(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && sidebar.classList.contains("is-open")) { openDrawer(false); menuToggle.focus(); }
  });
  nav.addEventListener("click", function (e) { if (e.target.closest("a") && mq.matches) openDrawer(false); });
  mq.addEventListener("change", function () { if (!mq.matches) openDrawer(false); });

  var collapseBtn = document.getElementById("sb-collapse");
  function setCollapsed(c) {
    root.classList.toggle("sb-collapsed", c);
    collapseBtn.setAttribute("aria-pressed", String(c));
    collapseBtn.setAttribute("aria-label", c ? "Mở rộng menu" : "Thu gọn menu");
    collapseBtn.querySelector("svg, i").outerHTML = '<i data-lucide="' + (c ? "panel-left-open" : "panel-left-close") + '"></i>';
    icons();
    try { localStorage.setItem("autostudy.sidebar", c ? "collapsed" : "open"); } catch (e) {}
  }
  collapseBtn.addEventListener("click", function () { setCollapsed(!root.classList.contains("sb-collapsed")); });

  /* ---------- theme ---------- */
  function currentTheme() {
    return root.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  }
  var themeBtn = document.getElementById("theme-btn");
  function themeLabel() { themeBtn.setAttribute("aria-label", "Chuyển sang chế độ " + (currentTheme() === "dark" ? "sáng" : "tối")); }
  themeBtn.addEventListener("click", function () {
    var next = currentTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("autostudy.theme", next); } catch (e) {}
    themeLabel();
    window.dispatchEvent(new CustomEvent("autostudy:theme"));
  });
  themeLabel();

  /* ---------- storage indicator ---------- */
  function storageState() {
    var el = document.getElementById("save-state");
    if (!AS.storageOk()) {
      el.classList.add("is-error");
      el.querySelector("span").textContent = "Không lưu được";
      el.title = "Trình duyệt đang chặn LocalStorage. Dữ liệu sẽ mất khi tải lại trang.";
    }
  }

  /* ---------- router ---------- */
  var view = document.getElementById("view");
  var current = null;

  function placeholder(route) {
    return '<div class="page">' +
      '<header class="page-head"><div><p class="eyebrow">' + AS.esc(route.label) + '</p>' +
      '<h1 class="page-title" tabindex="-1">' + AS.esc(route.label) + "</h1></div></header>" +
      '<section class="panel empty-panel">' +
      '<span class="badge badge--wip"><i data-lucide="hammer"></i>Đang xây dựng</span>' +
      "<h2>Trang này chưa hoạt động</h2>" +
      "<p>" + AS.esc(PLACEHOLDER_TEXT[route.id] || "") + "</p>" +
      "<p>Trang được đánh dấu rõ là đang xây dựng thay vì hiện giao diện không dùng được.</p>" +
      '<div class="btn-row">' +
      '<a class="btn btn--primary" href="#ke-hoach"><i data-lucide="calendar-days"></i>Mở Kế hoạch học tập</a>' +
      (route.landing ? '<a class="btn btn--secondary" href="' + route.landing + '">Xem phần này trên trang giới thiệu</a>' : "") +
      "</div></section></div>";
  }

  function render() {
    var id = (location.hash || "").replace(/^#/, "").split("?")[0] || "tong-quan";
    var route = ROUTES.filter(function (r) { return r.id === id; })[0];
    if (!route) { location.replace("#tong-quan"); return; }

    if (current && current.destroy) { try { current.destroy(); } catch (e) { console.error(e); } }
    current = AS.modules[id] || null;

    if (current) {
      view.innerHTML = "";
      current.render(view);
    } else {
      view.innerHTML = placeholder(route);
    }
    document.title = route.label + " – AutoStudy AI";
    document.getElementById("topbar-title").textContent = route.label;
    Array.prototype.forEach.call(nav.querySelectorAll("a"), function (a) {
      if (a.getAttribute("data-route") === id) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    icons();
    window.scrollTo(0, 0);
    var h = view.querySelector(".page-title");
    if (h && renderedOnce) h.focus({ preventScroll: true });
    renderedOnce = true;
  }
  var renderedOnce = false;

  window.addEventListener("hashchange", render);
  AS.refreshIcons = icons;
  AS.rerender = render;
  AS.ROUTES = ROUTES;

  storageState();
  setCollapsed(root.classList.contains("sb-collapsed"));
  render();
})();
