/*
 * AutoStudy AI — Tiến độ học tập.
 * Gom dữ liệu thật từ Kế hoạch (nhiệm vụ), Pomodoro (thời gian tập trung), Active Recall (thẻ),
 * Kiểm tra kiến thức (điểm) và các buổi tự học sinh viên tự ghi. Không có số liệu mẫu.
 */
(function () {
  "use strict";
  var AS = window.AS;
  var METHODS = ["Pomodoro", "Active Recall", "Spaced Repetition", "Socratic", "Đọc và ghi chú", "Làm bài tập", "Thực hành", "Ôn tập tổng hợp"];
  var LOG_STATUS = { done: "Đã xong", doing: "Đang làm", todo: "Chưa xong" };
  var COLUMNS = ["STT", "Ngày", "Môn học", "Nội dung học tập", "Mục tiêu", "Thời gian dự kiến (phút)", "Thời gian thực tế (phút)", "Phương pháp học tập", "Trạng thái", "Tiến độ (%)", "Ghi chú"];
  var CHART_KEYS = ["week", "status", "subject", "pomo", "quiz", "cards"];
  var el = null, charts = [], editing = null;
  var f = { period: "all", subject: "", status: "" };

  function $(s) { return el.querySelector(s); }
  function logs() { if (!Array.isArray(AS.data.progressLog)) AS.data.progressLog = []; return AS.data.progressLog; }
  function focusSessions() { return AS.data.pomodoro.sessions.filter(function (s) { return s && s.type === "focus"; }); }
  function pomoMinutes(taskId) { return focusSessions().reduce(function (a, s) { return s.taskId === taskId ? a + (Number(s.minutes) || 0) : a; }, 0); }

  /* ---------- rows: tasks (automatic) + study sessions logged by hand ---------- */
  function rows() {
    var out = [];
    AS.data.tasks.forEach(function (t) {
      var actual = pomoMinutes(t.id) + (Number(t.extraMinutes) || 0);
      var st = AS.taskState(t);
      var pct = t.done ? 100 : t.estimate ? Math.min(95, Math.round(actual / t.estimate * 100)) : 0; // never 100 until marked done
      out.push({ kind: "task", id: t.id, date: t.due, subject: t.subject, content: t.title, goal: t.goal || "", planned: Number(t.estimate) || 0, actual: actual,
        method: t.method, status: st === "done" ? "Đã xong" : st === "overdue" ? "Quá hạn" : actual > 0 ? "Đang làm" : "Chưa xong",
        statusKey: st === "done" ? "done" : st === "overdue" ? "overdue" : actual > 0 ? "doing" : "todo",
        progress: pct, note: t.notes || "" });
    });
    logs().forEach(function (l) {
      out.push({ kind: "log", id: l.id, date: l.date, subject: l.subject, content: l.content, goal: l.goal || "", planned: Number(l.planned) || 0, actual: Number(l.actual) || 0,
        method: l.method, status: LOG_STATUS[l.status] || "", statusKey: l.status, progress: l.status === "done" ? 100 : Number(l.progress) || 0, note: l.note || "" });
    });
    return out.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
  }
  function filtered() {
    var today = AS.today(), ws = AS.startOfWeek(today), we = AS.addDays(ws, 6);
    var ms = new Date(today.getFullYear(), today.getMonth(), 1), me = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return rows().filter(function (r) {
      var d = AS.parseDate(r.date);
      if (f.period === "week" && !(d >= ws && d <= we)) return false;
      if (f.period === "month" && !(d >= ms && d <= me)) return false;
      if (f.subject && r.subject !== f.subject) return false;
      if (f.status && r.statusKey !== f.status) return false;
      return true;
    });
  }
  function subjects() {
    var s = {}; rows().forEach(function (r) { if (r.subject) s[r.subject] = true; });
    return Object.keys(s).sort(function (a, b) { return a.localeCompare(b, "vi"); });
  }

  /* =====================================================================
     Layout
     ===================================================================== */
  function render(container) {
    el = container; editing = null;
    var sheet = (window.AUTOSTUDY_CONFIG || {}).progressSheetUrl;
    var sheetOk = typeof sheet === "string" && /^https:\/\/docs\.google\.com\/spreadsheets\//.test(sheet.trim());
    container.innerHTML =
      '<div class="page pg-page">' +
      '<header class="page-head"><div><p class="eyebrow">Theo dõi</p>' +
      '<h1 class="page-title" tabindex="-1">Tiến độ học tập</h1>' +
      '<p class="page-sub">Tự động tổng hợp từ nhiệm vụ trong Kế hoạch, phiên Pomodoro, flashcard và bài kiểm tra; cộng thêm các buổi tự học bạn ghi lại. Mọi con số đều từ dữ liệu của bạn.</p></div>' +
      '<div class="page-actions">' +
      (sheetOk ? '<a class="btn btn--primary" href="' + AS.esc(sheet.trim()) + '" target="_blank" rel="noopener"><i data-lucide="sheet"></i>Mở bảng Google Sheets<span class="sr-only"> (tab mới)</span></a>' : "") +
      '<button class="btn btn--secondary" type="button" id="pg-csv"><i data-lucide="file-spreadsheet"></i>Xuất bảng tiến độ CSV</button></div></header>' +

      '<ul class="pg-tiles" id="pg-tiles" aria-label="Tóm tắt"></ul>' +

      '<section class="panel" aria-labelledby="pg-table-h"><div class="panel-head"><h2 id="pg-table-h">Bảng tiến độ</h2><span class="panel-count" id="pg-count"></span></div>' +
      '<div class="toolbar">' +
      '<div class="field field--inline"><label for="pg-period">Thời gian</label><select id="pg-period"><option value="all">Tất cả</option><option value="week">Tuần này</option><option value="month">Tháng này</option></select></div>' +
      '<div class="field field--inline"><label for="pg-subject">Môn</label><select id="pg-subject"></select></div>' +
      '<div class="field field--inline"><label for="pg-status">Trạng thái</label><select id="pg-status"><option value="">Tất cả</option><option value="todo">Chưa xong</option><option value="doing">Đang làm</option><option value="overdue">Quá hạn</option><option value="done">Đã xong</option></select></div>' +
      "</div>" +
      '<div class="table-wrap" tabindex="0" role="region" aria-labelledby="pg-table-h"><table class="data-table pg-table"><caption class="sr-only">Bảng tiến độ học tập</caption><thead><tr>' +
      COLUMNS.map(function (c) { return '<th scope="col">' + c.replace(" (phút)", "").replace(" (%)", "") + "</th>"; }).join("") +
      '<th scope="col"><span class="sr-only">Thao tác</span></th></tr></thead><tbody id="pg-body"></tbody></table></div>' +
      '<p class="hint pg-hint">Dòng nhiệm vụ lấy từ trang <a href="#ke-hoach">Kế hoạch học tập</a>; thời gian thực tế = phút Pomodoro gắn với nhiệm vụ + phút bạn ghi thêm. Tiến độ của nhiệm vụ chỉ đạt 100% khi bạn đánh dấu hoàn thành.</p>' +
      "</section>" +

      '<div class="pg-two">' +
      '<section class="panel" aria-labelledby="pg-log-h"><div class="panel-head"><h2 id="pg-log-h">Ghi nhận buổi tự học</h2></div>' +
      '<p class="panel-sub">Cho những buổi học không có trong Kế hoạch: đọc thêm tài liệu, học nhóm, xem video bài giảng…</p>' +
      '<form id="pg-form" novalidate><div class="form-grid">' +
      fld("pg-date", "Ngày", '<input id="pg-date" type="date">', true) +
      fld("pg-subj", "Môn học", '<input id="pg-subj" list="pg-subjects" maxlength="80" autocomplete="off"><datalist id="pg-subjects"></datalist>', true) +
      fld("pg-content", "Nội dung học tập", '<input id="pg-content" maxlength="140" autocomplete="off" placeholder="VD: Đọc tài liệu về cảm biến lambda">', true, "full") +
      fld("pg-goal", "Mục tiêu", '<input id="pg-goal" maxlength="160" autocomplete="off">', false, "full") +
      fld("pg-planned", "Thời gian dự kiến (phút)", '<input id="pg-planned" type="number" inputmode="numeric" min="0" max="600" step="5">') +
      fld("pg-actual", "Thời gian thực tế (phút)", '<input id="pg-actual" type="number" inputmode="numeric" min="1" max="600" step="5">', true) +
      fld("pg-method", "Phương pháp", '<select id="pg-method">' + METHODS.map(function (m) { return "<option>" + m + "</option>"; }).join("") + "</select>") +
      fld("pg-st", "Trạng thái", '<select id="pg-st"><option value="done">Đã xong</option><option value="doing">Đang làm</option><option value="todo">Chưa xong</option></select>') +
      fld("pg-progress", "Tiến độ (%)", '<input id="pg-progress" type="number" inputmode="numeric" min="0" max="100" step="5" value="100">') +
      fld("pg-note", "Ghi chú", '<input id="pg-note" maxlength="200" autocomplete="off">') +
      '</div><div class="form-actions"><button class="btn btn--primary" type="submit" id="pg-save"><i data-lucide="plus"></i><span>Ghi nhận</span></button>' +
      '<button class="btn btn--secondary" type="button" id="pg-cancel" hidden>Hủy sửa</button></div></form></section>' +

      '<section class="panel" aria-labelledby="pg-sheet-h"><div class="panel-head"><h2 id="pg-sheet-h">Google Sheets</h2>' +
      (sheetOk ? '<span class="badge badge--ok"><i data-lucide="check"></i>Đã cấu hình</span>' : '<span class="badge badge--warn"><i data-lucide="circle-alert"></i>Chưa cấu hình</span>') + "</div>" +
      sheetGuide(sheetOk) + "</section></div>" +

      '<h2 class="pg-section-title" id="pg-charts-h">Biểu đồ</h2>' +
      '<div class="pg-charts" aria-labelledby="pg-charts-h">' +
      chartPanel("week", "Tiến độ theo tuần", "Tỷ lệ nhiệm vụ đến hạn trong tuần đã hoàn thành, 8 tuần gần nhất.") +
      chartPanel("status", "Tỷ lệ nhiệm vụ hoàn thành", "Trạng thái của tất cả nhiệm vụ trong Kế hoạch.") +
      chartPanel("subject", "Thời gian học theo môn", "Phút học thực tế: Pomodoro + thời gian ghi thêm + buổi tự học.") +
      chartPanel("pomo", "Số phiên Pomodoro", "Số phiên tập trung hoàn thành mỗi ngày, 14 ngày gần nhất.") +
      chartPanel("quiz", "Kết quả kiểm tra kiến thức", "Điểm /10 của 10 lần kiểm tra gần nhất (không tính lượt làm lại câu sai).") +
      chartPanel("cards", "Mức độ ghi nhớ flashcard", "Số thẻ đã nhớ, chưa nhớ, chưa ôn theo từng môn.") +
      "</div></div>";

    $("#pg-date").value = AS.toISODate(AS.today()); $("#pg-date").max = AS.toISODate(AS.today());
    $("#pg-period").value = f.period; $("#pg-status").value = f.status;
    ["pg-period", "pg-subject", "pg-status"].forEach(function (id) {
      $("#" + id).addEventListener("change", function (e) { f[id.slice(3)] = e.target.value; paintTable(); });
    });
    $("#pg-body").addEventListener("click", onTableClick);
    $("#pg-form").addEventListener("submit", onSave);
    $("#pg-cancel").addEventListener("click", cancelEdit);
    $("#pg-st").addEventListener("change", function (e) { if (e.target.value === "done") $("#pg-progress").value = 100; });
    $("#pg-csv").addEventListener("click", function () { exportCSV(false); });
    $("#pg-template").addEventListener("click", function () { exportCSV(true); });
    $("#pg-mine").addEventListener("click", function () { exportCSV(false); });
    paintAll();
  }

  function fld(id, label, control, req, cls) {
    return '<div class="field' + (cls ? " field--" + cls : "") + '"><label for="' + id + '">' + label + (req ? ' <span class="req" aria-hidden="true">*</span>' : "") + "</label>" + control +
      '<p class="field-error" id="' + id + '-err" hidden></p></div>';
  }
  function chartPanel(key, title, sub) {
    return '<section class="panel pg-chart" aria-labelledby="pg-c-' + key + '"><div class="panel-head"><div><h3 id="pg-c-' + key + '">' + title + '</h3><p class="panel-sub">' + sub + "</p></div></div>" +
      '<div class="chart-box" id="pg-box-' + key + '"></div></section>';
  }

  function sheetGuide(ok) {
    return (ok ? "<p>Bảng Google Sheets của bạn đã được gắn vào nút <strong>Mở bảng Google Sheets</strong> ở đầu trang. Để cập nhật, xuất CSV rồi nhập lại theo các bước dưới.</p>"
      : "<p>Website chưa có đường dẫn bảng tính. Bạn có thể tự tạo bảng từ mẫu CSV có cùng 11 cột với bảng tiến độ:</p>") +
      '<div class="btn-row pg-sheet-btns"><button class="btn btn--secondary btn--sm" type="button" id="pg-template"><i data-lucide="download"></i>Tải mẫu trống (CSV)</button>' +
      '<button class="btn btn--secondary btn--sm" type="button" id="pg-mine"><i data-lucide="file-spreadsheet"></i>Tải dữ liệu của tôi (CSV)</button>' +
      '<a class="btn btn--quiet" href="https://sheets.google.com/" target="_blank" rel="noopener">Mở Google Sheets<span class="sr-only"> (tab mới)</span> <i data-lucide="external-link"></i></a></div>' +
      '<details class="rules pg-guide"><summary>Cách tạo bảng và lấy đường dẫn chia sẻ</summary><ol>' +
      "<li>Tải mẫu trống hoặc dữ liệu của bạn ở trên (tệp .csv, đọc đúng tiếng Việt).</li>" +
      "<li>Mở Google Sheets, tạo bảng tính trống, chọn <b>Tệp → Nhập → Tải lên</b>, chọn tệp CSV, chọn <b>Thay thế bảng tính</b>.</li>" +
      "<li>Cột Trạng thái: chọn cột, <b>Dữ liệu → Xác thực dữ liệu</b> → danh sách thả xuống: Chưa xong, Đang làm, Đã xong, Quá hạn.</li>" +
      '<li>Cột Tiến độ có thể tự tính: ô J2 nhập <code>=IF(F2&gt;0; MIN(100; ROUND(G2/F2*100)); "")</code> rồi kéo xuống.</li>' +
      '<li>Ô tổng hợp gợi ý: tổng phút học <code>=SUM(G2:G)</code>; tỷ lệ hoàn thành <code>=COUNTIF(I2:I;"Đã xong")/COUNTA(I2:I)</code>. Bảng tính dùng định dạng Việt Nam ngăn các đối số bằng dấu chấm phẩy; nếu bảng của bạn để định dạng tiếng Anh, đổi “;” thành “,”.</li>' +
      "<li>Bấm <b>Chia sẻ</b> → Quyền truy cập chung: <b>Bất kỳ ai có đường liên kết</b>, vai trò <b>Người xem</b> → <b>Sao chép đường liên kết</b>.</li>" +
      "<li>Dán đường liên kết vào <code>progressSheetUrl</code> trong <code>js/config.js</code>. Nút “Mở bảng Google Sheets” sẽ xuất hiện ở đầu trang này.</li>" +
      "</ol><p class=\"hint\">Lưu ý: bảng tính không tự đồng bộ với website. Mỗi lần muốn cập nhật, hãy xuất CSV và nhập lại. Không chia sẻ quyền chỉnh sửa công khai.</p></details>";
  }

  function paintAll() { paintTiles(); paintSubjects(); paintTable(); paintCharts(); AS.refreshIcons(); }

  /* ---------- tiles ---------- */
  function paintTiles() {
    var all = rows(), tasks = AS.data.tasks;
    var mins = all.reduce(function (a, r) { return a + r.actual; }, 0) + focusSessions().filter(function (s) { return !s.taskId; }).reduce(function (a, s) { return a + (Number(s.minutes) || 0); }, 0);
    var done = tasks.filter(function (t) { return t.done; }).length;
    var quiz = (AS.data.quizHistory || []).filter(function (h) { return h.mode !== "wrong"; });
    var lastQ = quiz.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 5);
    var avg = lastQ.length ? lastQ.reduce(function (a, h) { return a + h.correct / h.total * 10; }, 0) / lastQ.length : null;
    var cards = AS.data.flashcards, known = cards.filter(function (c) { return c.status === "known"; }).length;
    $("#pg-tiles").innerHTML =
      tile("Thời gian học thực tế", AS.fmtMinutes(mins), "Tất cả nguồn") +
      tile("Nhiệm vụ hoàn thành", tasks.length ? Math.round(done / tasks.length * 100) + "%" : "–", tasks.length ? done + "/" + tasks.length + " nhiệm vụ" : "Chưa có nhiệm vụ") +
      tile("Phiên Pomodoro", focusSessions().length, "Phiên tập trung đã hoàn thành") +
      tile("Điểm kiểm tra TB", avg === null ? "–" : String(Math.round(avg * 10) / 10).replace(".", ","), lastQ.length ? lastQ.length + " lần gần nhất" : "Chưa làm bài") +
      tile("Thẻ đã nhớ", cards.length ? Math.round(known / cards.length * 100) + "%" : "–", cards.length ? known + "/" + cards.length + " thẻ" : "Chưa có flashcard");
  }
  function tile(label, v, sub) { return '<li class="rc-tile"><span>' + label + '</span><b class="mono">' + v + "</b><small>" + sub + "</small></li>"; }

  function paintSubjects() {
    var sel = $("#pg-subject"), cur = f.subject;
    var list = subjects();
    if (cur && list.indexOf(cur) === -1) f.subject = cur = "";
    sel.innerHTML = '<option value="">Tất cả</option>' + list.map(function (s) { return '<option value="' + AS.esc(s) + '"' + (s === cur ? " selected" : "") + ">" + AS.esc(s) + "</option>"; }).join("");
    var dl = {}; list.forEach(function (s) { dl[s] = 1; }); dl["Công nghệ số"] = 1;
    $("#pg-subjects").innerHTML = Object.keys(dl).map(function (s) { return '<option value="' + AS.esc(s) + '">'; }).join("");
  }

  /* ---------- table ---------- */
  function paintTable() {
    var list = filtered(), body = $("#pg-body");
    $("#pg-count").textContent = list.length ? list.length + " dòng · " + AS.fmtMinutes(list.reduce(function (a, r) { return a + r.actual; }, 0)) + " thực tế" : "";
    if (!rows().length) {
      body.innerHTML = '<tr><td colspan="12" class="pg-empty">Chưa có dữ liệu. Thêm nhiệm vụ ở <a href="#ke-hoach">Kế hoạch học tập</a> hoặc ghi nhận một buổi tự học bên dưới.</td></tr>';
      return;
    }
    if (!list.length) { body.innerHTML = '<tr><td colspan="12" class="pg-empty">Không có dòng nào khớp bộ lọc.</td></tr>'; return; }
    body.innerHTML = list.map(function (r, i) {
      var lit = Math.round(r.progress / 10);
      return '<tr class="pg-' + r.kind + '">' +
        '<td class="mono">' + (i + 1) + "</td>" +
        '<td class="mono">' + AS.fmtDate(r.date) + "</td>" +
        "<td>" + AS.esc(r.subject) + "</td>" +
        '<td><span class="pg-content">' + AS.esc(r.content) + '</span><small class="pg-src">' + (r.kind === "task" ? "Nhiệm vụ" : "Buổi tự học") + "</small></td>" +
        "<td>" + AS.esc(r.goal) + "</td>" +
        '<td class="mono">' + (r.planned || "–") + "</td>" +
        '<td class="mono">' + r.actual + "</td>" +
        "<td>" + AS.esc(r.method) + "</td>" +
        '<td><span class="badge ' + ({ done: "badge--ok", overdue: "badge--danger", doing: "badge--warn", todo: "badge--wip" }[r.statusKey] || "badge--wip") + '">' + AS.esc(r.status) + "</span></td>" +
        '<td><span class="pg-prog"><span class="fuel fuel--inline" aria-hidden="true">' + Array.apply(null, Array(10)).map(function (_, k) { return "<i" + (k < lit ? ' class="on"' : "") + "></i>"; }).join("") +
        '</span><span class="mono">' + r.progress + "%</span></span></td>" +
        "<td>" + AS.esc(r.note) + "</td>" +
        '<td class="pg-act">' + (r.kind === "task"
          ? '<button class="btn btn--quiet" type="button" data-add-min="' + r.id + '" aria-label="Ghi thêm thời gian cho: ' + AS.esc(r.content) + '"><i data-lucide="clock-plus"></i>Thêm phút</button>'
          : '<button class="icon-btn" type="button" data-edit-log="' + r.id + '" aria-label="Sửa: ' + AS.esc(r.content) + '"><i data-lucide="pencil"></i></button>' +
            '<button class="icon-btn icon-btn--danger" type="button" data-del-log="' + r.id + '" aria-label="Xóa: ' + AS.esc(r.content) + '"><i data-lucide="trash-2"></i></button>') +
        "</td></tr>";
    }).join("");
    AS.refreshIcons();
  }

  function onTableClick(e) {
    var b;
    if ((b = e.target.closest("[data-add-min]"))) return addMinutes(b.getAttribute("data-add-min"));
    if ((b = e.target.closest("[data-edit-log]"))) return startEdit(b.getAttribute("data-edit-log"));
    if ((b = e.target.closest("[data-del-log]"))) {
      var id = b.getAttribute("data-del-log"), l = logs().filter(function (x) { return x.id === id; })[0];
      AS.confirm({ title: "Xóa buổi tự học?", message: "“" + l.content + "” (" + l.actual + " phút) sẽ bị xóa khỏi bảng tiến độ. Không thể hoàn tác.", ok: "Xóa", danger: true }).then(function (yes) {
        if (!yes) { var bb = $('[data-del-log="' + id + '"]'); if (bb) bb.focus(); return; }
        AS.data.progressLog = logs().filter(function (x) { return x.id !== id; });
        if (editing === id) cancelEdit();
        AS.save(); AS.toast("Đã xóa buổi tự học."); paintAll(); $("#pg-table-h").setAttribute("tabindex", "-1"); $("#pg-table-h").focus();
      });
    }
  }

  function addMinutes(taskId) {
    var t = AS.data.tasks.filter(function (x) { return x.id === taskId; })[0]; if (!t) return;
    var dlg = document.createElement("dialog");
    dlg.className = "dialog";
    dlg.innerHTML = '<form method="dialog" novalidate><h2>Ghi thêm thời gian học</h2><p>' + AS.esc(t.title) + " · đã ghi thêm " + (Number(t.extraMinutes) || 0) + " phút, Pomodoro " + pomoMinutes(t.id) + " phút.</p>" +
      '<div class="field pg-min-field"><label for="pg-min-in">Số phút học thêm (không dùng Pomodoro)</label><input id="pg-min-in" type="number" inputmode="numeric" min="1" max="600" step="5" value="30">' +
      '<p class="field-error" id="pg-min-err" hidden></p></div>' +
      '<div class="dialog-actions"><button class="btn btn--secondary" value="cancel" formnovalidate>Hủy</button><button class="btn btn--primary" value="ok" id="pg-min-ok">Ghi thêm</button></div></form>';
    document.body.appendChild(dlg);
    var input = dlg.querySelector("#pg-min-in");
    dlg.querySelector("#pg-min-ok").addEventListener("click", function (e) {
      var v = Number(input.value);
      if (!Number.isInteger(v) || v < 1 || v > 600) {
        e.preventDefault(); var er = dlg.querySelector("#pg-min-err"); er.textContent = "Nhập số phút nguyên từ 1 đến 600."; er.hidden = false; input.setAttribute("aria-invalid", "true"); input.focus();
      }
    });
    dlg.addEventListener("close", function () {
      if (dlg.returnValue === "ok") {
        t.extraMinutes = (Number(t.extraMinutes) || 0) + Number(input.value);
        AS.save(); AS.toast("Đã ghi thêm " + input.value + " phút cho “" + t.title + "”.", "ok"); if (el) paintAll();
      }
      dlg.remove();
      if (el) { var b = $('[data-add-min="' + taskId + '"]'); if (b) b.focus(); }
    });
    dlg.showModal(); input.select();
  }

  /* ---------- manual log form ---------- */
  function setErr(id, msg) {
    var inp = $("#" + id), err = $("#" + id + "-err");
    err.textContent = msg || ""; err.hidden = !msg;
    if (msg) { inp.setAttribute("aria-invalid", "true"); inp.setAttribute("aria-describedby", id + "-err"); } else { inp.removeAttribute("aria-invalid"); inp.removeAttribute("aria-describedby"); }
    return !msg;
  }
  function intIn(v, lo, hi) { var n = Number(v); return v !== "" && Number.isInteger(n) && n >= lo && n <= hi; }

  function onSave(e) {
    e.preventDefault();
    var v = { date: $("#pg-date").value, subject: $("#pg-subj").value.trim(), content: $("#pg-content").value.trim(), goal: $("#pg-goal").value.trim(),
      planned: $("#pg-planned").value, actual: $("#pg-actual").value, method: $("#pg-method").value, status: $("#pg-st").value, progress: $("#pg-progress").value, note: $("#pg-note").value.trim() };
    var d = AS.parseDate(v.date), ok = true;
    ok = setErr("pg-date", !d ? "Chọn ngày." : d > AS.today() ? "Không ghi nhận buổi học ở tương lai." : "") && ok;
    ok = setErr("pg-subj", v.subject ? "" : "Nhập môn học.") && ok;
    ok = setErr("pg-content", v.content ? "" : "Nhập nội dung đã học.") && ok;
    ok = setErr("pg-planned", v.planned === "" || intIn(v.planned, 0, 600) ? "" : "Từ 0 đến 600 phút.") && ok;
    ok = setErr("pg-actual", intIn(v.actual, 1, 600) ? "" : "Nhập số phút thực tế từ 1 đến 600.") && ok;
    ok = setErr("pg-progress", intIn(v.progress, 0, 100) ? "" : "Từ 0 đến 100.") && ok;
    if (ok && v.status === "done" && Number(v.progress) !== 100) ok = setErr("pg-progress", "Trạng thái “Đã xong” thì tiến độ là 100%.");
    if (!ok) { el.querySelector('#pg-form [aria-invalid="true"]').focus(); return; }
    v.planned = Number(v.planned) || 0; v.actual = Number(v.actual); v.progress = Number(v.progress);
    if (editing) {
      var l = logs().filter(function (x) { return x.id === editing; })[0];
      Object.assign(l, v, { updatedAt: new Date().toISOString() });
      AS.save(); AS.toast("Đã lưu thay đổi.", "ok");
      var id = editing; cancelEdit(); paintAll();
      var b = $('[data-edit-log="' + id + '"]'); if (b) b.focus();
      return;
    }
    logs().push(Object.assign({ id: AS.uid("l"), createdAt: new Date().toISOString() }, v));
    AS.save(); AS.toast("Đã ghi nhận " + v.actual + " phút học “" + v.content + "”.", "ok");
    ["pg-content", "pg-goal", "pg-planned", "pg-actual", "pg-note"].forEach(function (i) { $("#" + i).value = ""; });
    paintAll(); $("#pg-content").focus();
  }
  function startEdit(id) {
    var l = logs().filter(function (x) { return x.id === id; })[0]; if (!l) return;
    editing = id;
    $("#pg-date").value = l.date; $("#pg-subj").value = l.subject; $("#pg-content").value = l.content; $("#pg-goal").value = l.goal || "";
    $("#pg-planned").value = l.planned || ""; $("#pg-actual").value = l.actual; $("#pg-method").value = l.method; $("#pg-st").value = l.status;
    $("#pg-progress").value = l.progress; $("#pg-note").value = l.note || "";
    $("#pg-log-h").textContent = "Sửa buổi tự học"; $("#pg-save span").textContent = "Lưu thay đổi"; $("#pg-cancel").hidden = false;
    $("#pg-form").scrollIntoView({ behavior: "smooth", block: "center" }); $("#pg-content").focus({ preventScroll: true });
  }
  function cancelEdit() {
    editing = null; $("#pg-form").reset(); $("#pg-date").value = AS.toISODate(AS.today()); $("#pg-progress").value = 100;
    ["pg-date", "pg-subj", "pg-content", "pg-planned", "pg-actual", "pg-progress"].forEach(function (i) { setErr(i, ""); });
    $("#pg-log-h").textContent = "Ghi nhận buổi tự học"; $("#pg-save span").textContent = "Ghi nhận"; $("#pg-cancel").hidden = true;
  }

  /* ---------- CSV ---------- */
  function exportCSV(blank) {
    var out = [COLUMNS];
    if (blank) out.push(["1", "01/12/2026", "(Ví dụ – xóa dòng này) Công nghệ số", "Đọc chương AI tạo sinh", "Giải thích được AI tạo sinh", "50", "45", "Pomodoro", "Đã xong", "100", ""]);
    else {
      var list = rows();
      if (!list.length) { AS.toast("Chưa có dữ liệu tiến độ để xuất. Bạn có thể tải mẫu trống.", "error"); return; }
      list.forEach(function (r, i) { out.push([i + 1, AS.fmtDate(r.date), r.subject, r.content, r.goal, r.planned || "", r.actual, r.method, r.status, r.progress, r.note]); });
    }
    AS.download(blank ? "mau-tien-do-hoc-tap.csv" : "autostudy-tien-do-" + AS.toISODate(new Date()) + ".csv", AS.toCSV(out), "text/csv;charset=utf-8");
    AS.toast(blank ? "Đã tải mẫu bảng tiến độ 11 cột." : "Đã xuất " + (out.length - 1) + " dòng tiến độ ra CSV.", "ok");
  }

  /* =====================================================================
     Charts — one hue for single series; status colours only for status
     ===================================================================== */
  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  function destroyCharts() { charts.forEach(function (c) { c.destroy(); }); charts = []; }
  function empty(key, msg) { $("#pg-box-" + key).innerHTML = '<p class="chart-empty pg-empty-chart">' + msg + "</p>"; }
  function base(extra) {
    var text = cssVar("--text-muted"), grid = cssVar("--border");
    return Object.assign({
      responsive: true, maintainAspectRatio: false,
      animation: matchMedia("(prefers-reduced-motion: reduce)").matches ? false : { duration: 300 },
      plugins: { legend: { display: false }, tooltip: { displayColors: false } },
      scales: {
        x: { grid: { display: false }, ticks: { color: text, maxRotation: 0, autoSkip: true, font: { family: "Be Vietnam Pro", size: 11 } }, border: { color: grid } },
        y: { beginAtZero: true, ticks: { color: text, precision: 0, font: { family: "JetBrains Mono", size: 11 } }, grid: { color: grid }, border: { display: false } }
      }
    }, extra || {});
  }
  // horizontal bar axes: category labels on the left, aligned to the left edge so they are never clipped
  function hScales(stacked, unit) {
    return {
      x: { stacked: !!stacked, beginAtZero: true, ticks: { color: cssVar("--text-muted"), precision: 0, font: { family: "JetBrains Mono", size: 11 } }, grid: { color: cssVar("--border") }, border: { display: false },
        title: unit ? { display: true, text: unit, color: cssVar("--text-muted") } : { display: false } },
      y: { stacked: !!stacked, grid: { display: false }, ticks: { color: cssVar("--text"), crossAlign: "far", font: { family: "Be Vietnam Pro", size: 12 } }, border: { color: cssVar("--border") } }
    };
  }
  function make(key, cfg, summary) {
    var box = $("#pg-box-" + key);
    box.innerHTML = '<canvas role="img"></canvas>';
    var cv = box.querySelector("canvas");
    cv.setAttribute("aria-label", summary);
    charts.push(new window.Chart(cv, cfg));
  }

  function paintCharts() {
    destroyCharts();
    CHART_KEYS.forEach(function (k) { $("#pg-box-" + k).style.height = ""; });
    if (!window.Chart) { CHART_KEYS.forEach(function (k) { empty(k, "Không tải được thư viện biểu đồ. Số liệu vẫn có trong bảng tiến độ."); }); return; }
    var blue = cssVar("--primary"), ok = cssVar("--success"), bad = cssVar("--danger"), muted = cssVar("--text-muted"), surf = cssVar("--surface"), txt = cssVar("--text");
    var tasks = AS.data.tasks, today = AS.today();

    // 1. weekly completion rate
    var weeks = [];
    for (var w = 7; w >= 0; w--) {
      var ws = AS.addDays(AS.startOfWeek(today), -7 * w), we = AS.addDays(ws, 6);
      var due = tasks.filter(function (t) { var d = AS.parseDate(t.due); return d && d >= ws && d <= we; });
      weeks.push({ label: AS.pad(ws.getDate()) + "/" + AS.pad(ws.getMonth() + 1), n: due.length, done: due.filter(function (t) { return t.done; }).length });
    }
    if (!weeks.some(function (x) { return x.n; })) empty("week", "Chưa có nhiệm vụ nào có hạn trong 8 tuần gần nhất.");
    else {
      var wb = base();
      wb.plugins.tooltip.callbacks = { title: function (c) { return "Tuần từ " + c[0].label; }, label: function (c) { var x = weeks[c.dataIndex]; return x.done + "/" + x.n + " nhiệm vụ (" + c.parsed.y + "%)"; } };
      wb.scales.y.max = 100; wb.scales.y.ticks.callback = function (v) { return v + "%"; };
      make("week", { type: "bar", data: { labels: weeks.map(function (x) { return x.label; }), datasets: [{ data: weeks.map(function (x) { return x.n ? Math.round(x.done / x.n * 100) : null; }), backgroundColor: blue, borderRadius: 4, borderSkipped: "start", maxBarThickness: 32 }] }, options: wb },
        "Tỷ lệ hoàn thành theo tuần: " + weeks.map(function (x) { return x.label + " " + (x.n ? x.done + "/" + x.n : "không có nhiệm vụ"); }).join("; "));
    }

    // 2. task status
    var c = { done: 0, todo: 0, overdue: 0 };
    tasks.forEach(function (t) { c[AS.taskState(t)]++; });
    if (!tasks.length) empty("status", "Chưa có nhiệm vụ nào trong Kế hoạch học tập.");
    else make("status", { type: "doughnut", data: { labels: ["Đã xong", "Chưa xong", "Quá hạn"], datasets: [{ data: [c.done, c.todo, c.overdue], backgroundColor: [ok, muted, bad], borderColor: surf, borderWidth: 2 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: "62%", animation: base().animation,
        plugins: { legend: { position: innerWidth < 600 ? "bottom" : "right", labels: { color: txt, boxWidth: 12, boxHeight: 12, font: { family: "Be Vietnam Pro", size: 12 },
          generateLabels: function (ch) { var d = ch.data; return d.labels.map(function (l, i) { return { text: l + ": " + d.datasets[0].data[i], fillStyle: d.datasets[0].backgroundColor[i], strokeStyle: d.datasets[0].backgroundColor[i], fontColor: txt, index: i }; }); } } },
          tooltip: { callbacks: { label: function (x) { return x.label + ": " + x.parsed + " (" + Math.round(x.parsed / tasks.length * 100) + "%)"; } } } } } },
      "Trạng thái nhiệm vụ: đã xong " + c.done + ", chưa xong " + c.todo + ", quá hạn " + c.overdue);

    // 3. minutes per subject
    var bySubj = {};
    function add(s, m) { if (!m) return; s = s || "Không gắn môn"; bySubj[s] = (bySubj[s] || 0) + m; }
    focusSessions().forEach(function (s) { add(s.subject, Number(s.minutes) || 0); });
    tasks.forEach(function (t) { add(t.subject, Number(t.extraMinutes) || 0); });
    logs().forEach(function (l) { add(l.subject, Number(l.actual) || 0); });
    var subjKeys = Object.keys(bySubj).sort(function (a, b) { return bySubj[b] - bySubj[a]; });
    if (!subjKeys.length) empty("subject", "Chưa có thời gian học nào được ghi lại.");
    else {
      $("#pg-box-subject").style.height = Math.max(200, subjKeys.length * 40 + 60) + "px";
      var sb = base({ indexAxis: "y", scales: hScales(false, "phút") });
      sb.plugins.tooltip.callbacks = { label: function (x) { return AS.fmtMinutes(x.parsed.x); } };
      make("subject", { type: "bar", data: { labels: subjKeys, datasets: [{ data: subjKeys.map(function (k) { return bySubj[k]; }), backgroundColor: blue, borderRadius: 4, borderSkipped: "start", maxBarThickness: 24 }] }, options: sb },
        "Thời gian học theo môn: " + subjKeys.map(function (k) { return k + " " + bySubj[k] + " phút"; }).join("; "));
    }

    // 4. pomodoro per day
    var days = [];
    for (var i = 13; i >= 0; i--) {
      var dd = AS.addDays(today, -i), iso = AS.toISODate(dd);
      days.push({ label: AS.pad(dd.getDate()) + "/" + AS.pad(dd.getMonth() + 1), n: focusSessions().filter(function (s) { return AS.toISODate(new Date(s.endedAt)) === iso; }).length });
    }
    if (!days.some(function (x) { return x.n; })) empty("pomo", "Chưa có phiên Pomodoro nào trong 14 ngày gần nhất.");
    else {
      var pb = base();
      pb.plugins.tooltip.callbacks = { label: function (x) { return x.parsed.y + " phiên"; } };
      pb.scales.x.ticks.maxTicksLimit = 7;
      make("pomo", { type: "bar", data: { labels: days.map(function (x) { return x.label; }), datasets: [{ data: days.map(function (x) { return x.n; }), backgroundColor: blue, borderRadius: 4, borderSkipped: "start", maxBarThickness: 22 }] }, options: pb },
        "Số phiên Pomodoro mỗi ngày: " + days.filter(function (x) { return x.n; }).map(function (x) { return x.label + " " + x.n; }).join("; "));
    }

    // 5. quiz scores
    var qh = (AS.data.quizHistory || []).filter(function (h) { return h.mode !== "wrong"; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).slice(-10);
    if (!qh.length) empty("quiz", 'Chưa làm bài kiểm tra nào. <a href="#kiem-tra">Làm bài kiểm tra</a>');
    else {
      var qb = base();
      qb.plugins.tooltip.callbacks = { label: function (x) { var h = qh[x.dataIndex]; return String(x.parsed.y).replace(".", ",") + "/10 (đúng " + h.correct + "/" + h.total + ")"; } };
      qb.scales.y.max = 10; qb.scales.y.ticks.stepSize = 2;
      make("quiz", { type: "line", data: { labels: qh.map(function (h) { var d = new Date(h.date); return AS.pad(d.getDate()) + "/" + AS.pad(d.getMonth() + 1); }),
        datasets: [{ data: qh.map(function (h) { return Math.round(h.correct / h.total * 100) / 10; }), borderColor: blue, backgroundColor: blue, borderWidth: 2, pointRadius: 4, tension: 0 }] }, options: qb },
        "Điểm kiểm tra: " + qh.map(function (h) { return String(Math.round(h.correct / h.total * 100) / 10).replace(".", ","); }).join(", "));
    }

    // 6. flashcard memory by subject (status colours, legend + tooltip labels)
    var cs = {};
    AS.data.flashcards.forEach(function (cd) { var s = cs[cd.subject] = cs[cd.subject] || { known: 0, unknown: 0, "new": 0 }; s[cd.status] = (s[cd.status] || 0) + 1; });
    var ck = Object.keys(cs).sort(function (a, b) { return a.localeCompare(b, "vi"); });
    if (!ck.length) empty("cards", 'Chưa có flashcard. <a href="#active-recall">Tạo thẻ ở Active Recall</a>');
    else {
      $("#pg-box-cards").style.height = Math.max(200, ck.length * 44 + 80) + "px";
      var cb = base({ indexAxis: "y", scales: hScales(true) });
      cb.plugins.legend = { display: true, position: "top", align: "start", labels: { color: txt, boxWidth: 12, boxHeight: 12, font: { family: "Be Vietnam Pro", size: 12 } } };
      cb.plugins.tooltip = { mode: "index", intersect: false };
      make("cards", { type: "bar", data: { labels: ck, datasets: [
          { label: "Đã nhớ", data: ck.map(function (k) { return cs[k].known; }), backgroundColor: ok, borderColor: surf, borderWidth: { right: 2 } },
          { label: "Chưa nhớ", data: ck.map(function (k) { return cs[k].unknown; }), backgroundColor: bad, borderColor: surf, borderWidth: { right: 2 } },
          { label: "Chưa ôn", data: ck.map(function (k) { return cs[k]["new"]; }), backgroundColor: cssVar("--border"), borderColor: surf, borderWidth: { right: 2 } }] }, options: cb },
        "Flashcard theo môn: " + ck.map(function (k) { return k + ": đã nhớ " + cs[k].known + ", chưa nhớ " + cs[k].unknown + ", chưa ôn " + cs[k]["new"]; }).join("; "));
    }
  }

  window.addEventListener("autostudy:theme", function () { if (el && el.isConnected && $("#pg-box-week")) paintCharts(); });

  AS.modules["tien-do"] = { title: "Tiến độ học tập", render: render, destroy: function () { destroyCharts(); el = null; } };
})();
