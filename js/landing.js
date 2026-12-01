/* AutoStudy AI — landing page behaviour */
(function () {
  "use strict";

  var CFG = window.AUTOSTUDY_CONFIG || {};
  var MODULES = CFG.modules || {};
  var DATA_KEY = "autostudy.v1"; // shared with the app pages
  var root = document.documentElement;

  /* ---------- helpers ---------- */
  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function store(key, val) {
    try {
      if (val === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, val);
    } catch (e) { return null; }
  }
  function isRealUrl(u) { return typeof u === "string" && /^https?:\/\/\S+$/i.test(u.trim()); }
  function isPath(u) { return typeof u === "string" && u.trim() !== ""; }
  function icons() { if (window.lucide) window.lucide.createIcons(); }

  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2800);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? resolve() : reject(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }

  /* ---------- theme ---------- */
  function currentTheme() {
    var set = root.getAttribute("data-theme");
    if (set) return set;
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function updateThemeLabel() {
    var next = currentTheme() === "dark" ? "sáng" : "tối";
    $("#theme-btn").setAttribute("aria-label", "Chuyển sang chế độ " + next);
  }
  $("#theme-btn").addEventListener("click", function () {
    var next = currentTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    store("autostudy.theme", next);
    updateThemeLabel();
  });
  updateThemeLabel();

  /* ---------- mobile nav ---------- */
  var menuBtn = $("#menu-btn"), navLinks = $("#nav-links");
  function setMenu(open) {
    navLinks.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
    menuBtn.innerHTML = '<i data-lucide="' + (open ? "x" : "menu") + '"></i>';
    icons();
  }
  menuBtn.addEventListener("click", function () { setMenu(menuBtn.getAttribute("aria-expanded") !== "true"); });
  navLinks.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") { setMenu(false); menuBtn.focus(); }
  });

  /* active section in nav */
  var navMap = {};
  $all("a", navLinks).forEach(function (a) { navMap[a.getAttribute("href").slice(1)] = a; });
  if ("IntersectionObserver" in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        if (!navMap[id]) return;
        Object.keys(navMap).forEach(function (k) { navMap[k].removeAttribute("aria-current"); });
        navMap[id].setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(navMap).forEach(function (id) { var s = document.getElementById(id); if (s) secObs.observe(s); });
  }

  /* ---------- config-driven links and status ---------- */
  var MODULE_NAMES = [
    ["dashboard", "Bảng tổng quan, sao lưu dữ liệu"],
    ["planner", "Kế hoạch học tập"],
    ["pomodoro", "Pomodoro"],
    ["recall", "Active Recall"],
    ["spaced", "Spaced Repetition"],
    ["socratic", "Socratic"],
    ["quiz", "Kiểm tra kiến thức"],
    ["progress", "Tiến độ học tập"],
    ["tutor", "Gia sư trên ChatGPT"],
    ["lessons", "Kiến thức môn học"],
    ["resources", "Kho tài liệu"],
    ["research", "Công cụ nghiên cứu"],
    ["about", "Giới thiệu đề tài"],
    ["feedback", "Góp ý trực tiếp (lưu trên thiết bị)"]
  ];
  function badge(kind, text, icon) {
    return '<span class="badge badge--' + kind + '"><i data-lucide="' + icon + '"></i>' + text + "</span>";
  }
  var READY = function () { return badge("ok", "Sẵn sàng", "check"); };
  var WIP = function () { return badge("wip", "Đang xây dựng", "hammer"); };

  // module cards
  $all("[data-module]").forEach(function (card) {
    var key = card.getAttribute("data-module");
    var ready = isPath(MODULES[key]);
    $(".module-status", card).innerHTML = ready ? READY() : WIP();
    var link = $("[data-open]", card);
    if (link && ready) { link.href = MODULES[key]; link.hidden = false; }
  });

  // module status list
  $("#module-status-list").innerHTML = MODULE_NAMES.map(function (m) {
    return "<li>" + m[1] + (isPath(MODULES[m[0]]) ? READY() : WIP()) + "</li>";
  }).join("");

  // config status list
  var CONFIG_ITEMS = [
    ["gptUrl", "Đường dẫn Custom GPT"],
    ["feedbackFormUrl", "Google Form (tùy chọn)"],
    ["progressSheetUrl", "Google Sheets tiến độ"]
  ];
  $("#config-status-list").innerHTML = CONFIG_ITEMS.map(function (c) {
    return "<li>" + c[1] + (isRealUrl(CFG[c[0]]) ? badge("ok", "Đã cấu hình", "check") : badge("warn", "Chưa cấu hình", "circle-alert")) + "</li>";
  }).join("");

  // start-learning CTAs
  var startUrl = MODULES.dashboard || MODULES.planner;
  if (isPath(startUrl)) {
    ["#cta-start", "#cta-start-2"].forEach(function (sel) {
      var a = $(sel);
      a.href = startUrl;
      $("span", a).textContent = "Bắt đầu học tập";
    });
  }

  // Every "Gia sư AI" button opens ChatGPT in a new tab: the published Custom GPT if configured,
  // otherwise ChatGPT with the tutor instructions pre-filled (see js/tutor.js).
  var TUTOR = window.AUTOSTUDY_TUTOR;
  var gptReady = isRealUrl(CFG.gptUrl);
  $all("[data-gpt-link]").forEach(function (a) {
    TUTOR.bind(a, null, toast);
    a.setAttribute("aria-label", "Trò chuyện với Gia sư AI (mở ChatGPT trong tab mới)");
  });
  var note = $("#gpt-config-note");
  note.hidden = false;
  note.querySelector("span").textContent = "Mở ChatGPT trong tab mới, cần đăng nhập tài khoản ChatGPT của bạn.";
  var kind = $("#tutor-kind"); if (kind && gptReady) kind.textContent = "Custom GPT AutoStudy AI";

  // student info
  var student = CFG.student || {};
  $all("[data-student]").forEach(function (dd) {
    var v = student[dd.getAttribute("data-student")];
    if (Array.isArray(v) && v.length) {
      dd.textContent = "";
      v.forEach(function (m) {
        var line = document.createElement("div");
        line.textContent = m.name + " – " + m.id;
        dd.appendChild(line);
      });
    } else if (typeof v === "string" && v.trim()) { dd.textContent = v.trim(); }
    else { dd.innerHTML = '<span class="empty">Chưa cập nhật</span>'; }
  });

  /* ---------- copy prompts ---------- */
  var PLAN_PROMPT = [
    "Bạn là AutoStudy AI – Gia sư học tập thông minh. Hãy giúp tôi lập kế hoạch học tập cho tuần này.",
    "- Các môn đang học: [điền]",
    "- Thời khóa biểu trên lớp: [điền]",
    "- Thời gian rảnh mỗi ngày: [điền]",
    "- Mục tiêu học tập: [điền]",
    "- Hạn nộp bài và lịch thi: [điền]",
    "- Môn tôi thấy khó nhất: [điền]",
    "- Khó khăn đang gặp: [điền]",
    "Trình bày dưới dạng bảng gồm: thời gian, môn học, nội dung cần học, phương pháp áp dụng, mức độ ưu tiên, kết quả cần đạt.",
    "Không xếp trùng giờ trên lớp và không vượt quá thời gian rảnh tôi đã nêu. Nếu thiếu thông tin, hãy hỏi lại tôi trước khi lập kế hoạch."
  ].join("\n");

  $("#copy-plan-prompt").addEventListener("click", function () {
    copyText(PLAN_PROMPT).then(function () {
      toast("Đã sao chép prompt lập kế hoạch. Dán vào Gia sư AI và điền phần [điền].");
    }, function () { toast("Trình duyệt chặn sao chép. Hãy thử lại hoặc dùng trình duyệt khác."); });
  });

  // each suggested question opens the tutor with that question already asked
  $all("#starters .chip").forEach(function (chip) {
    var text = chip.textContent.trim();
    chip.setAttribute("aria-label", "Hỏi Gia sư AI: " + text + " (mở ChatGPT trong tab mới)");
    chip.addEventListener("click", function () {
      var l = TUTOR.link(text);
      window.open(l.url, "_blank", "noopener");
      if (!l.fits) {
        TUTOR.copy(l.prompt).then(function () { toast("Đã mở Gia sư AI và sao chép câu hỏi. Dán (Ctrl+V) vào khung chat."); });
      }
    });
  });

  /* ---------- flashcard demo ---------- */
  var card = $("#demo-card");
  card.addEventListener("click", function () {
    var flipped = card.getAttribute("aria-pressed") === "true";
    card.setAttribute("aria-pressed", String(!flipped));
    $(".face.front", card).setAttribute("aria-hidden", String(!flipped));
    $(".face.back", card).setAttribute("aria-hidden", String(flipped));
    card.setAttribute("aria-label", flipped ? "Thẻ mẫu. Bấm để lật xem đáp án" : "Đang xem đáp án. Bấm để lật lại");
  });

  /* ---------- gauges from the user's real data ---------- */
  var NS = "http://www.w3.org/2000/svg";
  var START = 150, SWEEP = 240; // degrees, SVG coordinates (0° = right, clockwise)
  function polar(r, deg) { var a = deg * Math.PI / 180; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]; }
  function el(name, attrs) { var n = document.createElementNS(NS, name); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }

  function buildGauge(host) {
    var max = Number(host.getAttribute("data-max"));
    var svg = el("svg", { viewBox: "0 0 200 175", "aria-hidden": "true" });
    var s = polar(80, START), e = polar(80, START + SWEEP);
    var arc = "M" + s[0] + " " + s[1] + " A80 80 0 1 1 " + e[0] + " " + e[1];
    svg.appendChild(el("path", { d: arc, "class": "g-track", fill: "none", "stroke-width": "10", "stroke-linecap": "round" }));
    var val = el("path", { d: arc, "class": "g-value", fill: "none", "stroke-width": "10", "stroke-linecap": "round", pathLength: "100", "stroke-dasharray": "0 100" });
    svg.appendChild(val);
    for (var i = 0; i <= 10; i++) {
      var deg = START + SWEEP * i / 10, major = i % 5 === 0;
      var p1 = polar(major ? 60 : 64, deg), p2 = polar(70, deg);
      svg.appendChild(el("line", { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], "class": "g-tick" + (major ? " major" : ""), "stroke-width": major ? 2 : 1.5 }));
    }
    var needle = el("line", { x1: 100, y1: 100, x2: 160, y2: 100, "class": "g-needle", "stroke-width": "3", "stroke-linecap": "round" });
    needle.style.transform = "rotate(" + START + "deg)";
    svg.appendChild(needle);
    svg.appendChild(el("circle", { cx: 100, cy: 100, r: 6, "class": "g-hub", "stroke-width": "2" }));
    var num = el("text", { x: 100, y: 145, "text-anchor": "middle", "class": "g-num" }); num.textContent = "0";
    var unit = el("text", { x: 100, y: 163, "text-anchor": "middle", "class": "g-unit" }); unit.textContent = host.getAttribute("data-unit");
    svg.appendChild(num); svg.appendChild(unit);
    host.appendChild(svg);
    var label = document.createElement("p"); label.className = "gauge-label"; label.textContent = host.getAttribute("data-label");
    host.appendChild(label);
    return function set(v) {
      var ratio = Math.max(0, Math.min(1, max ? v / max : 0));
      val.setAttribute("stroke-dasharray", (ratio * 100) + " 100");
      val.style.opacity = ratio > 0 ? "1" : "0"; // a 0-length round-capped dash would still draw dots
      needle.style.transform = "rotate(" + (START + SWEEP * ratio) + "deg)";
      num.textContent = String(Math.round(v));
    };
  }

  function startOfWeek(d) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var day = (x.getDay() + 6) % 7; // Monday = 0
    x.setDate(x.getDate() - day);
    return x;
  }
  function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }

  function readData() {
    var raw = store(DATA_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }

  var setProgress = buildGauge($("#gauge-progress"));
  var setFocus = buildGauge($("#gauge-focus"));
  var data = readData();
  var tasks = (data && Array.isArray(data.tasks)) ? data.tasks : [];
  var sessions = (data && data.pomodoro && Array.isArray(data.pomodoro.sessions)) ? data.pomodoro.sessions : [];
  var now = new Date(), weekStart = startOfWeek(now);

  var done = tasks.filter(function (t) { return t && t.done; }).length;
  var total = tasks.length;
  var pct = total ? done / total * 100 : 0;
  var focusMin = sessions.reduce(function (sum, s) {
    var d = new Date(s && s.endedAt);
    return (!isNaN(d) && d >= weekStart && s.type === "focus") ? sum + (Number(s.minutes) || 0) : sum;
  }, 0);

  if (total || sessions.length) {
    $("#data-dot").classList.add("on");
    $("#data-state").textContent = "Dữ liệu của bạn";
  }
  $("#fuel-text").textContent = done + " / " + total;
  var lit = total ? Math.round(done / total * 10) : 0;
  $all("#fuel i").forEach(function (seg, i) {
    if (i < lit) seg.classList.add(lit <= 2 ? "low" : "on");
  });

  function localDate(s) { // "YYYY-MM-DD" as a local date, never UTC
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ""));
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(NaN);
  }
  var todayTasks = tasks.filter(function (t) {
    if (!t || t.done || !t.due) return false;
    var d = localDate(t.due); return !isNaN(d) && sameDay(d, now);
  }).slice(0, 3);
  if (todayTasks.length) {
    var ul = $("#today-list"); ul.innerHTML = "";
    todayTasks.forEach(function (t) {
      var li = document.createElement("li");
      var title = document.createElement("span"); title.textContent = String(t.title || "Nhiệm vụ");
      var subj = document.createElement("span"); subj.textContent = String(t.subject || ""); subj.style.color = "#94A3B8";
      li.appendChild(title); li.appendChild(subj); ul.appendChild(li);
    });
  }

  // animate once the cluster is drawn
  // (timer, not requestAnimationFrame: rAF never fires in a background tab, which would leave the gauges at 0)
  setTimeout(function () { setProgress(pct); setFocus(focusMin); }, 120);

  /* ---------- reveal on scroll ---------- */
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var reveals = $all(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (r) { r.classList.add("in"); });
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); ro.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (r) { ro.observe(r); });
    // anything focused by keyboard must be visible
    document.addEventListener("focusin", function (e) { var r = e.target.closest(".reveal"); if (r) r.classList.add("in"); });
  }

  icons();
})();
