/* AutoStudy AI — Tổng quan (dashboard). Every number comes from the user's own data. */
(function () {
  "use strict";
  var AS = window.AS;
  var chart = null, el = {};

  function $(sel) { return el.root.querySelector(sel); }
  function d() { return AS.data; }

  function stats() {
    var tasks = d().tasks, today = AS.today(), todayISO = AS.toISODate(today);
    var ws = AS.startOfWeek(today), we = AS.addDays(ws, 6);
    var done = tasks.filter(function (t) { return t.done; }).length;
    var overdue = tasks.filter(function (t) { return AS.taskState(t) === "overdue"; }).length;
    var weekTasks = tasks.filter(function (t) { var x = AS.parseDate(t.due); return x && x >= ws && x <= we; });
    var weekDone = weekTasks.filter(function (t) { return t.done; }).length;
    var sessions = d().pomodoro.sessions.filter(function (s) { return s && s.type === "focus"; });
    var focusAll = sessions.reduce(function (s, x) { return s + (Number(x.minutes) || 0); }, 0);
    var focusWeek = sessions.reduce(function (s, x) {
      var t = new Date(x.endedAt); return (!isNaN(t) && t >= ws) ? s + (Number(x.minutes) || 0) : s;
    }, 0);
    var todayBlocks = d().schedule.filter(function (b) { return b.date === todayISO; })
      .map(function (b) { return { b: b, t: tasks.filter(function (t) { return t.id === b.taskId; })[0] }; })
      .filter(function (x) { return x.t; })
      .sort(function (a, b) { return a.b.start.localeCompare(b.b.start); });
    var upcoming = tasks.filter(function (t) { return !t.done && t.due; })
      .sort(function (a, b) { return String(a.due).localeCompare(String(b.due)); }).slice(0, 5);
    // completions per day, last 7 days (oldest first)
    var days = [];
    for (var i = 6; i >= 0; i--) {
      var day = AS.addDays(today, -i), iso = AS.toISODate(day);
      days.push({
        iso: iso,
        label: AS.DAY_SHORT[AS.weekday(day)] + " " + AS.pad(day.getDate()) + "/" + AS.pad(day.getMonth() + 1),
        done: tasks.filter(function (t) { return t.done && t.completedAt && AS.toISODate(new Date(t.completedAt)) === iso; }).length
      });
    }
    return {
      total: tasks.length, done: done, open: tasks.length - done, overdue: overdue,
      weekTotal: weekTasks.length, weekDone: weekDone,
      focusAll: focusAll, focusWeek: focusWeek, sessions: sessions.length,
      todayBlocks: todayBlocks, upcoming: upcoming, days: days
    };
  }

  /* rule-based method suggestions — labelled as rules, not AI */
  function suggestions(s) {
    var out = [];
    var tasks = d().tasks;
    var soon = tasks.filter(function (t) { return !t.done && t.due && AS.diffDays(AS.today(), t.due) >= 0 && AS.diffDays(AS.today(), t.due) <= 3; });
    var hasFree = [0, 1, 2, 3, 4, 5, 6].some(function (i) { return d().availability[i].length; });
    var dueReviews = AS.spaced ? AS.spaced.dueCount() : 0;
    if (dueReviews) out.push({ icon: "repeat", title: dueReviews + " nội dung đến hạn ôn tập", text: "Ôn đúng hạn giúp nhớ lâu hơn ôn dồn. Mỗi mục chỉ cần vài phút tự kiểm tra.", href: "#spaced-repetition", cta: "Mở lịch ôn" });
    if (!s.total) out.push({ icon: "calendar-plus", title: "Bắt đầu bằng một kế hoạch nhỏ", text: "Nhập 2–3 nhiệm vụ của tuần này và giờ rảnh của bạn. Công cụ lập lịch sẽ xếp chúng vào khung giờ trống.", href: "#ke-hoach", cta: "Mở Kế hoạch học tập" });
    else if (!hasFree) out.push({ icon: "clock", title: "Thêm giờ rảnh", text: "Bạn đã có nhiệm vụ nhưng chưa nhập giờ rảnh, nên chưa thể xếp lịch tự động.", href: "#ke-hoach", cta: "Nhập giờ rảnh" });
    if (s.overdue) out.push({ icon: "bot", title: s.overdue + " nhiệm vụ quá hạn: điều chỉnh kế hoạch", text: "Dùng “Lập kế hoạch cùng Gia sư AI” để nhờ chia lại nội dung và xếp lịch bù hợp lý.", href: "#ke-hoach", cta: "Lập kế hoạch cùng Gia sư AI" });
    if (soon.length) out.push({ icon: "layers", title: "Sắp đến hạn: tự kiểm tra bằng Active Recall", text: soon.length + " nhiệm vụ đến hạn trong 3 ngày tới. Thay vì đọc lại, hãy tự trả lời câu hỏi rồi mới xem tài liệu.", href: "#active-recall", cta: "Active Recall" });
    if (s.open && !s.sessions) out.push({ icon: "timer", title: "Học tập trung từng phiên 25 phút", text: "Chọn một nhiệm vụ đang mở và học một phiên Pomodoro. Thời gian tập trung sẽ hiện trên bảng này.", href: "#pomodoro", cta: "Pomodoro" });
    if (s.done >= 3) out.push({ icon: "repeat", title: "Đừng để kiến thức vừa học bị quên", text: "Bạn đã xong " + s.done + " nhiệm vụ. Đưa chúng vào lịch ôn ngắt quãng (ngày 2, 4, 8, 15, 31 sau khi học).", href: "#spaced-repetition", cta: "Spaced Repetition" });
    return out.slice(0, 3);
  }

  function gaugeSVG(ratio, valueText, unit) {
    var START = 150, SWEEP = 240;
    function p(r, deg) { var a = deg * Math.PI / 180; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]; }
    var s = p(80, START), e = p(80, START + SWEEP), arc = "M" + s[0] + " " + s[1] + " A80 80 0 1 1 " + e[0] + " " + e[1];
    var ticks = "";
    for (var i = 0; i <= 10; i++) {
      var deg = START + SWEEP * i / 10, maj = i % 5 === 0, a1 = p(maj ? 60 : 64, deg), a2 = p(70, deg);
      ticks += '<line class="dg-tick' + (maj ? " major" : "") + '" x1="' + a1[0] + '" y1="' + a1[1] + '" x2="' + a2[0] + '" y2="' + a2[1] + '" stroke-width="' + (maj ? 2 : 1.5) + '"/>';
    }
    var r = Math.max(0, Math.min(1, ratio || 0));
    return '<svg viewBox="0 0 200 172" aria-hidden="true">' +
      '<path class="dg-track" d="' + arc + '" fill="none" stroke-width="10" stroke-linecap="round"/>' +
      '<path class="dg-val" d="' + arc + '" fill="none" stroke-width="10" stroke-linecap="round" pathLength="100" stroke-dasharray="' + (r * 100) + ' 100"' + (r > 0 ? "" : ' opacity="0"') + "/>" +
      ticks +
      '<line class="dg-needle" x1="100" y1="100" x2="158" y2="100" stroke-width="3" stroke-linecap="round" style="transform:rotate(' + (START + SWEEP * r) + 'deg)"/>' +
      '<circle class="dg-hub" cx="100" cy="100" r="6" stroke-width="2"/>' +
      '<text class="dg-num" x="100" y="144" text-anchor="middle">' + valueText + "</text>" +
      '<text class="dg-unit" x="100" y="162" text-anchor="middle">' + unit + "</text></svg>";
  }

  function render(container) {
    var s = stats(), cfg = window.AUTOSTUDY_CONFIG || {}, gpt = AS.gptUrl();
    var weekRatio = s.weekTotal ? s.weekDone / s.weekTotal : 0;
    var fuelLit = s.weekTotal ? Math.round(weekRatio * 10) : 0;
    var sug = suggestions(s);
    var hasData = s.total || s.sessions;

    container.innerHTML =
      '<div class="page dash">' +
      '<section class="dash-hero" aria-labelledby="dash-title">' +
      '<div class="dash-hero-text">' +
      '<p class="eyebrow">Đại học Bà Rịa – Vũng Tàu · Môn Công nghệ số</p>' +
      '<h1 class="page-title" id="dash-title" tabindex="-1">Tổng quan học tập</h1>' +
      '<p class="dash-slogan">Khởi động tri thức – Tăng tốc học tập – Làm chủ tương lai</p>' +
      '<div class="btn-row">' +
      '<a class="btn btn--primary" href="#ke-hoach"><i data-lucide="play"></i>Bắt đầu học tập</a>' +
      (gpt ? '<a class="btn btn--accent" href="' + AS.esc(gpt) + '" target="_blank" rel="noopener"><i data-lucide="bot"></i>Trò chuyện với Gia sư AI</a>'
        : '<a class="btn btn--secondary btn--on-dark" href="index.html#gia-su-ai"><i data-lucide="bot"></i>Gia sư AI (chưa cấu hình)</a>') +
      "</div></div>" +
      '<div class="dash-gauge" role="img" aria-label="Tiến độ tuần: ' + s.weekDone + " trên " + s.weekTotal + ' nhiệm vụ có hạn trong tuần đã xong">' +
      gaugeSVG(weekRatio, Math.round(weekRatio * 100), "% TUẦN NÀY") +
      '<div class="fuel" aria-hidden="true">' + Array.apply(null, Array(10)).map(function (_, i) {
        return "<i" + (i < fuelLit ? ' class="' + (fuelLit <= 2 ? "low" : "on") + '"' : "") + "></i>";
      }).join("") + "</div>" +
      '<p class="dash-gauge-cap">' + (s.weekTotal ? s.weekDone + "/" + s.weekTotal + " nhiệm vụ có hạn trong tuần" : "Tuần này chưa có nhiệm vụ có hạn") + "</p>" +
      "</div></section>" +

      (hasData ? "" : '<p class="notice notice--info"><i data-lucide="info"></i><span>Chưa có dữ liệu. Các con số trên trang này đến từ những gì bạn nhập và làm trên website, không có số mẫu. Bắt đầu bằng cách thêm nhiệm vụ ở trang <a href="#ke-hoach">Kế hoạch học tập</a>.</span></p>') +

      '<ul class="stat-row" aria-label="Chỉ số học tập">' +
      stat("list-todo", "Tổng nhiệm vụ", s.total, "") +
      stat("circle-check", "Đã hoàn thành", s.done, s.total ? Math.round(s.done / s.total * 100) + "% tổng số" : "") +
      stat("circle-dashed", "Chưa hoàn thành", s.open, s.overdue ? '<span class="txt-danger">' + s.overdue + " quá hạn</span>" : "") +
      stat("timer", "Thời gian tập trung", AS.fmtMinutes(s.focusAll), s.sessions ? s.sessions + " phiên · tuần này " + AS.fmtMinutes(s.focusWeek) : "Từ đồng hồ Pomodoro") +
      "</ul>" +

      '<div class="dash-grid">' +
      '<section class="panel" aria-labelledby="dash-today">' +
      '<div class="panel-head"><h2 id="dash-today">Lịch học hôm nay</h2><span class="panel-count">' + AS.fmtDate(AS.today(), true) + "</span></div>" +
      (s.todayBlocks.length ? '<ul class="blk-list">' + s.todayBlocks.map(function (x) {
        return '<li class="blk prio-edge--' + x.t.priority + (x.t.done ? " is-done" : "") + '"><span class="blk-time mono">' + x.b.start + "–" + x.b.end + '</span><span class="blk-title">' + AS.esc(x.t.title) + '</span><span class="blk-meta">' + AS.esc(x.t.subject) + " · " + AS.esc(x.t.method) + "</span></li>";
      }).join("") + "</ul>"
        : '<p class="empty-line">Hôm nay chưa có khối học nào. Lịch được tạo bằng nút “Tự sắp xếp lịch” ở trang Kế hoạch.</p>') +
      '<a class="btn btn--quiet" href="#ke-hoach">Xem toàn bộ lịch <i data-lucide="arrow-right"></i></a>' +
      "</section>" +

      '<section class="panel" aria-labelledby="dash-due">' +
      '<div class="panel-head"><h2 id="dash-due">Nhiệm vụ sắp đến hạn</h2></div>' +
      (s.upcoming.length ? '<ul class="due-list">' + s.upcoming.map(function (t) {
        var n = AS.diffDays(AS.today(), t.due), st = AS.taskState(t);
        var when = n < 0 ? "Quá hạn " + -n + " ngày" : n === 0 ? "Hôm nay" : n === 1 ? "Ngày mai" : "Còn " + n + " ngày";
        return '<li><span class="prio prio--' + t.priority + '">' + AS.PRIORITY[t.priority].label + "</span>" +
          '<span class="due-main"><span class="due-title">' + AS.esc(t.title) + '</span><span class="due-sub">' + AS.esc(t.subject) + " · " + AS.fmtDate(t.due) + "</span></span>" +
          '<span class="due-when due-' + st + '">' + (st === "overdue" ? '<i data-lucide="alert-triangle"></i>' : "") + when + "</span></li>";
      }).join("") + "</ul>" : '<p class="empty-line">Không có nhiệm vụ nào đang mở.</p>') +
      "</section>" +

      '<section class="panel panel--chart" aria-labelledby="dash-chart">' +
      '<div class="panel-head"><div><h2 id="dash-chart">Nhiệm vụ hoàn thành 7 ngày qua</h2><p class="panel-sub">Tính theo ngày bạn đánh dấu hoàn thành.</p></div>' +
      '<button class="btn btn--quiet" type="button" id="dash-table-btn" aria-expanded="false" aria-controls="dash-table">Xem dạng bảng</button></div>' +
      '<div class="chart-box"><canvas id="dash-canvas" role="img" aria-label="Biểu đồ cột: số nhiệm vụ hoàn thành mỗi ngày trong 7 ngày qua. ' +
      s.days.map(function (x) { return x.label + ": " + x.done; }).join("; ") + '"></canvas>' +
      (s.days.some(function (x) { return x.done; }) ? "" : '<p class="chart-empty">Chưa có nhiệm vụ nào được hoàn thành trong 7 ngày qua.</p>') + "</div>" +
      '<table class="data-table" id="dash-table" hidden><caption class="sr-only">Nhiệm vụ hoàn thành theo ngày</caption><thead><tr><th scope="col">Ngày</th><th scope="col">Hoàn thành</th></tr></thead><tbody>' +
      s.days.map(function (x) { return "<tr><td>" + x.label + '</td><td class="mono">' + x.done + "</td></tr>"; }).join("") +
      "</tbody></table>" +
      "</section>" +

      '<section class="panel" aria-labelledby="dash-sug">' +
      '<div class="panel-head"><h2 id="dash-sug">Gợi ý phương pháp</h2><span class="badge badge--rule"><i data-lucide="cog"></i>Quy tắc</span></div>' +
      '<p class="panel-sub">Gợi ý dựa trên quy tắc từ dữ liệu của bạn, không phải AI.</p>' +
      (sug.length ? '<ul class="sug-list">' + sug.map(function (g) {
        return '<li><i data-lucide="' + g.icon + '"></i><div><p class="sug-title">' + AS.esc(g.title) + "</p><p>" + AS.esc(g.text) + "</p>" +
          // link only to pages that work; for unbuilt ones the advice still stands on its own
          (AS.modules[g.href.slice(1)] ? '<a href="' + g.href + '">' + AS.esc(g.cta) + "</a>" : "") + "</div></li>";
      }).join("") + "</ul>" : '<p class="empty-line">Mọi thứ đang đúng tiến độ. Tiếp tục theo lịch đã xếp.</p>') +
      "</section>" +
      "</div>" +

      '<section class="panel data-panel" aria-labelledby="dash-data">' +
      '<div class="panel-head"><h2 id="dash-data">Dữ liệu và sao lưu</h2></div>' +
      '<p class="panel-sub">Dữ liệu lưu bằng LocalStorage trên trình duyệt này. Nó <strong>không tự đồng bộ</strong> giữa máy tính và điện thoại, và sẽ mất nếu bạn xóa dữ liệu trình duyệt. Hãy xuất tệp sao lưu định kỳ.</p>' +
      '<div class="btn-row">' +
      '<button class="btn btn--secondary" type="button" id="dash-export"><i data-lucide="download"></i>Xuất dữ liệu (.json)</button>' +
      '<label class="btn btn--secondary file-btn"><i data-lucide="upload"></i>Nhập dữ liệu<input type="file" id="dash-import" accept="application/json,.json" class="sr-only"></label>' +
      '<button class="btn btn--quiet txt-danger" type="button" id="dash-reset"><i data-lucide="trash-2"></i>Xóa toàn bộ dữ liệu</button>' +
      "</div></section>" +
      "</div>";

    el.root = container;
    $("#dash-table-btn").addEventListener("click", function (e) {
      var t = $("#dash-table"), open = t.hidden;
      t.hidden = !open; e.target.setAttribute("aria-expanded", String(open));
      e.target.textContent = open ? "Ẩn bảng" : "Xem dạng bảng";
    });
    $("#dash-export").addEventListener("click", function () { AS.exportJSON(); AS.toast("Đã xuất tệp sao lưu.", "ok"); });
    $("#dash-import").addEventListener("change", onImport);
    $("#dash-reset").addEventListener("click", function () {
      AS.confirm({ title: "Xóa toàn bộ dữ liệu?", message: "Tất cả nhiệm vụ, giờ rảnh, lịch học và lịch sử trên trình duyệt này sẽ bị xóa. Không thể hoàn tác. Hãy xuất tệp sao lưu trước nếu cần.", ok: "Xóa toàn bộ", danger: true })
        .then(function (yes) { if (!yes) return; AS.resetAll(); AS.toast("Đã xóa toàn bộ dữ liệu."); AS.rerender(); });
    });
    drawChart(s.days);
  }

  function stat(icon, label, value, sub) {
    return '<li class="stat"><span class="stat-icon"><i data-lucide="' + icon + '"></i></span>' +
      '<span class="stat-label">' + label + '</span><span class="stat-value mono">' + value + "</span>" +
      '<span class="stat-sub">' + (sub || "&nbsp;") + "</span></li>";
  }

  function onImport(e) {
    var file = e.target.files[0];
    if (!file) return;
    AS.confirm({ title: "Nhập dữ liệu từ tệp?", message: "Dữ liệu hiện có trên trình duyệt này sẽ được thay bằng nội dung của “" + file.name + "”.", ok: "Nhập và thay thế" })
      .then(function (yes) {
        if (!yes) { e.target.value = ""; return; }
        AS.importJSON(file).then(function (data) {
          AS.toast("Đã nhập " + data.tasks.length + " nhiệm vụ từ tệp sao lưu.", "ok");
          AS.rerender();
        }, function (err) { AS.toast(err.message || "Không nhập được tệp.", "error"); e.target.value = ""; });
      });
  }

  function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

  function drawChart(days) {
    var canvas = $("#dash-canvas");
    if (!window.Chart) {
      canvas.replaceWith(Object.assign(document.createElement("p"), { className: "chart-empty", textContent: "Không tải được thư viện biểu đồ. Xem số liệu bằng nút “Xem dạng bảng”." }));
      return;
    }
    if (chart) chart.destroy();
    var text = cssVar("--text-muted"), grid = cssVar("--border"), blue = cssVar("--primary");
    var max = Math.max.apply(null, days.map(function (x) { return x.done; }));
    chart = new window.Chart(canvas, {
      type: "bar",
      data: {
        labels: days.map(function (x) { return x.label; }),
        datasets: [{ label: "Nhiệm vụ hoàn thành", data: days.map(function (x) { return x.done; }), backgroundColor: blue, hoverBackgroundColor: cssVar("--primary-hover"), borderRadius: 4, borderSkipped: "start", maxBarThickness: 36 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        animation: matchMedia("(prefers-reduced-motion: reduce)").matches ? false : { duration: 400 },
        plugins: {
          legend: { display: false },
          tooltip: { displayColors: false, callbacks: { label: function (c) { return c.parsed.y + " nhiệm vụ"; } } }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: text, font: { family: "Be Vietnam Pro", size: 12 }, maxRotation: 0, autoSkip: true, autoSkipPadding: 8 }, border: { color: grid } },
          y: { beginAtZero: true, suggestedMax: Math.max(4, max + 1), ticks: { precision: 0, color: text, font: { family: "JetBrains Mono", size: 11 } }, grid: { color: grid, drawTicks: false }, border: { display: false } }
        }
      }
    });
  }

  function onTheme() { if (el.root && el.root.isConnected && $("#dash-canvas")) drawChart(stats().days); }
  window.addEventListener("autostudy:theme", onTheme);

  AS.gaugeSVG = gaugeSVG; // shared with other pages that show a dial on a dark panel
  AS.modules["tong-quan"] = {
    title: "Tổng quan",
    render: render,
    destroy: function () { if (chart) { chart.destroy(); chart = null; } }
  };
})();
