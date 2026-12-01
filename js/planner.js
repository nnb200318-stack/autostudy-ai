/* AutoStudy AI — Kế hoạch học tập */
(function () {
  "use strict";
  var AS = window.AS;

  var METHODS = ["Pomodoro", "Active Recall", "Spaced Repetition", "Socratic", "Đọc và ghi chú", "Làm bài tập", "Thực hành", "Ôn tập tổng hợp"];
  var state = { view: "week", cursor: null, filter: "all", search: "", sort: "due", editing: null };
  var el = {};

  function $(sel) { return el.root.querySelector(sel); }
  function d() { return AS.data; }
  function taskById(id) { return d().tasks.filter(function (t) { return t.id === id; })[0]; }
  function markChanged() { d().tasksUpdatedAt = new Date().toISOString(); }

  /* =====================================================================
     Layout
     ===================================================================== */
  function render(container) {
    state.cursor = AS.today();
    state.editing = null;
    container.innerHTML =
      '<div class="page planner">' +
      '<header class="page-head">' +
      '<div><p class="eyebrow">Lập kế hoạch</p><h1 class="page-title" tabindex="-1">Kế hoạch học tập</h1>' +
      '<p class="page-sub">Nhập nhiệm vụ và giờ rảnh, rồi để công cụ lập lịch tự động xếp vào khung giờ trống. Muốn chia nhỏ nội dung, hãy lập kế hoạch cùng Gia sư AI.</p></div>' +
      '<div class="page-actions no-print">' +
      '<button class="btn btn--accent" type="button" id="pl-ai"><i data-lucide="bot"></i>Lập kế hoạch cùng Gia sư AI</button>' +
      '<div class="btn-group" role="group" aria-label="Xuất kế hoạch">' +
      '<button class="btn btn--secondary btn--sm" type="button" id="pl-csv-tasks"><i data-lucide="file-spreadsheet"></i>Nhiệm vụ CSV</button>' +
      '<button class="btn btn--secondary btn--sm" type="button" id="pl-csv-sched"><i data-lucide="calendar-range"></i>Lịch CSV</button>' +
      '<button class="btn btn--secondary btn--sm" type="button" id="pl-print"><i data-lucide="printer"></i>In / PDF</button>' +
      "</div></div></header>" +

      '<div class="pl-top no-print">' +
      formHTML() +
      availabilityHTML() +
      "</div>" +

      '<section class="panel" aria-labelledby="pl-tasks-title">' +
      '<div class="panel-head"><h2 id="pl-tasks-title">Danh sách nhiệm vụ</h2><span class="panel-count" id="pl-count"></span></div>' +
      '<div class="toolbar no-print">' +
      '<div class="field field--search"><label for="pl-search" class="sr-only">Tìm nhiệm vụ</label>' +
      '<i data-lucide="search"></i><input type="search" id="pl-search" placeholder="Tìm theo tên, môn, mục tiêu…" autocomplete="off"></div>' +
      '<div class="field field--inline"><label for="pl-filter">Trạng thái</label><select id="pl-filter">' +
      '<option value="all">Tất cả</option><option value="todo">Chưa xong</option><option value="overdue">Quá hạn</option><option value="done">Đã xong</option></select></div>' +
      '<div class="field field--inline"><label for="pl-sort">Sắp xếp</label><select id="pl-sort">' +
      '<option value="due">Hạn gần nhất</option><option value="priority">Ưu tiên cao trước</option><option value="created">Mới thêm</option></select></div>' +
      "</div>" +
      '<ul class="task-list" id="pl-tasks"></ul>' +
      "</section>" +

      '<section class="panel" aria-labelledby="pl-sched-title">' +
      '<div class="panel-head"><div><h2 id="pl-sched-title">Lịch học</h2>' +
      '<p class="panel-sub"><span class="badge badge--rule"><i data-lucide="cog"></i>Công cụ lập lịch tự động</span> dựa trên quy tắc, không phải AI.</p></div>' +
      '<button class="btn btn--primary no-print" type="button" id="pl-auto"><i data-lucide="wand-sparkles"></i>Tự sắp xếp lịch</button></div>' +
      '<details class="rules no-print"><summary>Công cụ xếp lịch theo những quy tắc nào?</summary><ol>' +
      "<li>Chỉ xếp nhiệm vụ chưa xong, còn hạn và có thời gian dự kiến.</li>" +
      "<li>Hạn gần nhất xếp trước; cùng hạn thì ưu tiên cao trước.</li>" +
      "<li>Chỉ dùng giờ rảnh bạn đã nhập, bỏ qua phần giờ đã trôi qua của hôm nay.</li>" +
      "<li>Mỗi khối học tối đa 50 phút (khoảng hai phiên Pomodoro), nghỉ 10 phút giữa hai khối liền nhau.</li>" +
      "<li>Không xếp sau hạn, không xếp trùng giờ. Phần không xếp kịp được báo lại bên dưới.</li>" +
      "</ol></details>" +
      '<div id="pl-sched-status"></div>' +
      '<div class="cal-toolbar no-print">' +
      '<div class="seg-ctl" role="group" aria-label="Kiểu xem lịch">' +
      '<button type="button" data-view="day">Ngày</button><button type="button" data-view="week">Tuần</button><button type="button" data-view="month">Tháng</button></div>' +
      '<div class="cal-nav"><button class="icon-btn" type="button" id="pl-prev" aria-label="Trước"><i data-lucide="chevron-left"></i></button>' +
      '<button class="btn btn--secondary btn--sm" type="button" id="pl-today">Hôm nay</button>' +
      '<button class="icon-btn" type="button" id="pl-next" aria-label="Sau"><i data-lucide="chevron-right"></i></button></div>' +
      '<p class="cal-range" id="pl-range" aria-live="polite"></p>' +
      "</div>" +
      '<div id="pl-cal"></div>' +
      "</section>" +
      "</div>";

    el.root = container;
    bind();
    fillSubjects();
    renderAvailability();
    renderTasks();
    renderSchedule();
  }

  function formHTML() {
    var methods = METHODS.map(function (m) { return "<option>" + AS.esc(m) + "</option>"; }).join("");
    return '<section class="panel" aria-labelledby="pl-form-title">' +
      '<div class="panel-head"><h2 id="pl-form-title">Thêm nhiệm vụ</h2></div>' +
      '<form id="pl-form" novalidate>' +
      '<div class="form-grid">' +
      field("pl-subject", "Môn học", '<input id="pl-subject" name="subject" list="pl-subject-list" maxlength="80" autocomplete="off" placeholder="VD: Công nghệ số" required><datalist id="pl-subject-list"></datalist>', true) +
      field("pl-title", "Nhiệm vụ", '<input id="pl-title" name="title" maxlength="120" autocomplete="off" placeholder="VD: Đọc chương AI tạo sinh" required>', true) +
      field("pl-goal", "Mục tiêu / kết quả cần đạt", '<input id="pl-goal" name="goal" maxlength="200" autocomplete="off" placeholder="VD: Tự giải thích được AI tạo sinh là gì">', false, "full") +
      field("pl-due", "Hạn hoàn thành", '<input id="pl-due" name="due" type="date" required>', true) +
      field("pl-estimate", "Thời gian dự kiến (phút)", '<input id="pl-estimate" name="estimate" type="number" inputmode="numeric" min="5" max="1200" step="5" value="50" required><small class="hint" id="pl-estimate-hint"></small>', true) +
      '<fieldset class="field"><legend>Mức độ ưu tiên</legend><div class="seg-radio">' +
      '<label><input type="radio" name="priority" value="high"><span>Cao</span></label>' +
      '<label><input type="radio" name="priority" value="medium" checked><span>Vừa</span></label>' +
      '<label><input type="radio" name="priority" value="low"><span>Thấp</span></label>' +
      "</div></fieldset>" +
      field("pl-method", "Phương pháp", '<select id="pl-method" name="method">' + methods + "</select>") +
      field("pl-notes", "Ghi chú", '<textarea id="pl-notes" name="notes" rows="2" maxlength="300" placeholder="Không bắt buộc"></textarea>', false, "full") +
      "</div>" +
      '<div class="form-actions"><button class="btn btn--primary" type="submit" id="pl-submit"><i data-lucide="plus"></i><span>Thêm nhiệm vụ</span></button>' +
      '<button class="btn btn--secondary" type="button" id="pl-cancel" hidden>Hủy sửa</button></div>' +
      "</form></section>";
  }

  function field(id, label, control, required, cls) {
    return '<div class="field' + (cls ? " field--" + cls : "") + '">' +
      '<label for="' + id + '">' + label + (required ? ' <span class="req" aria-hidden="true">*</span>' : "") + "</label>" +
      control + '<p class="field-error" id="' + id + '-err" hidden></p></div>';
  }

  function availabilityHTML() {
    var days = AS.DAY_SHORT.map(function (s, i) {
      return '<label class="day-chip"><input type="checkbox" name="day" value="' + i + '"><span title="' + AS.DAY_LONG[i] + '">' + s + "</span></label>";
    }).join("");
    return '<section class="panel" aria-labelledby="pl-free-title">' +
      '<div class="panel-head"><h2 id="pl-free-title">Thời gian rảnh mỗi tuần</h2><span class="panel-count" id="pl-free-total"></span></div>' +
      '<p class="panel-sub">Khung giờ bạn thật sự có thể tự học, ngoài giờ lên lớp. Lịch chỉ được xếp vào những khung này.</p>' +
      '<form id="pl-free-form" novalidate>' +
      '<fieldset class="field"><legend>Ngày trong tuần</legend><div class="day-chips">' + days + "</div>" +
      '<p class="field-error" id="pl-days-err" hidden></p></fieldset>' +
      '<div class="time-row">' +
      '<div class="field"><label for="pl-from">Từ</label><input id="pl-from" type="time" value="19:00" step="300" required></div>' +
      '<div class="field"><label for="pl-to">Đến</label><input id="pl-to" type="time" value="21:00" step="300" required></div>' +
      '<button class="btn btn--secondary" type="submit"><i data-lucide="plus"></i>Thêm khung giờ</button>' +
      "</div>" +
      '<p class="field-error" id="pl-time-err" hidden></p>' +
      "</form>" +
      '<ul class="free-list" id="pl-free-list"></ul>' +
      "</section>";
  }

  /* =====================================================================
     Events
     ===================================================================== */
  function bind() {
    $("#pl-form").addEventListener("submit", onSubmitTask);
    $("#pl-cancel").addEventListener("click", cancelEdit);
    $("#pl-estimate").addEventListener("input", estimateHint);
    $("#pl-due").min = AS.toISODate(AS.today());
    $("#pl-due").value = AS.toISODate(AS.addDays(AS.today(), 7));
    estimateHint();

    $("#pl-free-form").addEventListener("submit", onAddFree);
    $("#pl-free-list").addEventListener("click", function (e) {
      var b = e.target.closest("[data-del-slot]"); if (!b) return;
      var parts = b.getAttribute("data-del-slot").split(":");
      var day = +parts[0], idx = +parts[1];
      var slot = d().availability[day][idx];
      d().availability[day].splice(idx, 1);
      markChanged();
      if (AS.save()) AS.toast("Đã xóa khung giờ " + AS.DAY_LONG[day] + " " + slot.start + "–" + slot.end + ".");
      renderAvailability(); renderSchedule();
      var next = $("#pl-free-list [data-del-slot]"); if (next) next.focus(); else $("#pl-from").focus();
    });

    $("#pl-search").addEventListener("input", function (e) { state.search = e.target.value; renderTasks(); });
    $("#pl-filter").addEventListener("change", function (e) { state.filter = e.target.value; renderTasks(); });
    $("#pl-sort").addEventListener("change", function (e) { state.sort = e.target.value; renderTasks(); });
    $("#pl-tasks").addEventListener("click", onTaskAction);
    $("#pl-tasks").addEventListener("change", function (e) {
      if (e.target.matches("[data-toggle]")) toggleDone(e.target.getAttribute("data-toggle"), e.target.checked);
    });

    $("#pl-auto").addEventListener("click", autoSchedule);
    Array.prototype.forEach.call(el.root.querySelectorAll("[data-view]"), function (b) {
      b.addEventListener("click", function () { state.view = b.getAttribute("data-view"); renderSchedule(); });
    });
    $("#pl-prev").addEventListener("click", function () { shift(-1); });
    $("#pl-next").addEventListener("click", function () { shift(1); });
    $("#pl-today").addEventListener("click", function () { state.cursor = AS.today(); renderSchedule(); });
    $("#pl-cal").addEventListener("click", function (e) {
      var c = e.target.closest("[data-goto-day]"); if (!c) return;
      state.cursor = AS.parseDate(c.getAttribute("data-goto-day")); state.view = "day"; renderSchedule();
      $("[data-view='day']").focus();
    });

    $("#pl-ai").addEventListener("click", openTutorDialog);
    $("#pl-csv-tasks").addEventListener("click", exportTasks);
    $("#pl-csv-sched").addEventListener("click", exportSchedule);
    $("#pl-print").addEventListener("click", function () { window.print(); });
  }

  function estimateHint() {
    var v = Number($("#pl-estimate").value);
    $("#pl-estimate-hint").textContent = v > 0 ? "≈ " + Math.ceil(v / 25) + " phiên Pomodoro 25 phút" : "";
  }

  function fillSubjects() {
    var subjects = {};
    d().tasks.forEach(function (t) { if (t.subject) subjects[t.subject] = true; });
    ["Công nghệ số"].forEach(function (s) { subjects[s] = true; });
    $("#pl-subject-list").innerHTML = Object.keys(subjects).sort().map(function (s) { return '<option value="' + AS.esc(s) + '">'; }).join("");
  }

  /* =====================================================================
     Task form
     ===================================================================== */
  function setError(id, msg) {
    var input = $("#" + id), err = $("#" + id + "-err");
    if (msg) {
      err.textContent = msg; err.hidden = false;
      if (input) { input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", id + "-err"); }
    } else {
      err.hidden = true; err.textContent = "";
      if (input) { input.removeAttribute("aria-invalid"); input.removeAttribute("aria-describedby"); }
    }
    return !msg;
  }

  function onSubmitTask(e) {
    e.preventDefault();
    var f = e.target;
    var v = {
      subject: f.elements.subject.value.trim(),
      title: f.elements.title.value.trim(),
      goal: f.elements.goal.value.trim(),
      due: f.elements.due.value,
      estimate: Number(f.elements.estimate.value),
      priority: (f.querySelector('[name="priority"]:checked') || {}).value || "medium",
      method: f.elements.method.value,
      notes: f.elements.notes.value.trim()
    };
    var editingTask = state.editing ? taskById(state.editing) : null;
    var dueDate = AS.parseDate(v.due);
    var ok = true;
    ok = setError("pl-subject", v.subject ? "" : "Nhập tên môn học.") && ok;
    ok = setError("pl-title", v.title ? "" : "Nhập tên nhiệm vụ.") && ok;
    var dueMsg = "";
    if (!dueDate) dueMsg = "Chọn hạn hoàn thành.";
    else if (dueDate < AS.today() && !(editingTask && editingTask.due === v.due)) dueMsg = "Hạn hoàn thành không được ở trong quá khứ.";
    else if (AS.diffDays(AS.today(), dueDate) > 366) dueMsg = "Hạn quá xa (hơn 1 năm). Hãy chia thành mục tiêu ngắn hơn.";
    ok = setError("pl-due", dueMsg) && ok;
    var estMsg = "";
    if (!Number.isFinite(v.estimate) || !f.elements.estimate.value) estMsg = "Nhập thời gian dự kiến bằng số phút.";
    else if (v.estimate < 5) estMsg = "Tối thiểu 5 phút.";
    else if (v.estimate > 1200) estMsg = "Tối đa 1200 phút (20 giờ). Hãy chia nhiệm vụ lớn thành nhiều nhiệm vụ nhỏ.";
    ok = setError("pl-estimate", estMsg) && ok;
    if (!ok) {
      var first = f.querySelector('[aria-invalid="true"]'); if (first) first.focus();
      AS.toast("Kiểm tra lại các ô được đánh dấu.", "error");
      return;
    }
    v.estimate = Math.round(v.estimate);

    var now = new Date().toISOString();
    if (editingTask) {
      Object.keys(v).forEach(function (k) { editingTask[k] = v[k]; });
      editingTask.updatedAt = now;
      markChanged();
      if (AS.save()) AS.toast("Đã lưu thay đổi cho “" + v.title + "”.", "ok");
      cancelEdit();
    } else {
      d().tasks.push(Object.assign({ id: AS.uid("t"), done: false, createdAt: now, updatedAt: now, completedAt: null }, v));
      markChanged();
      if (AS.save()) AS.toast("Đã thêm nhiệm vụ “" + v.title + "”.", "ok");
      f.elements.title.value = ""; f.elements.goal.value = ""; f.elements.notes.value = "";
      f.elements.title.focus();
    }
    fillSubjects();
    renderTasks();
    renderSchedule();
  }

  function startEdit(id) {
    var t = taskById(id); if (!t) return;
    state.editing = id;
    var f = $("#pl-form");
    f.elements.subject.value = t.subject || ""; f.elements.title.value = t.title || ""; f.elements.goal.value = t.goal || "";
    f.elements.due.value = t.due || ""; f.elements.estimate.value = t.estimate || ""; f.elements.method.value = t.method || METHODS[0];
    f.elements.notes.value = t.notes || "";
    var r = f.querySelector('[name="priority"][value="' + (t.priority || "medium") + '"]'); if (r) r.checked = true;
    $("#pl-form-title").textContent = "Sửa nhiệm vụ";
    $("#pl-submit span").textContent = "Lưu thay đổi";
    $("#pl-cancel").hidden = false;
    ["pl-subject", "pl-title", "pl-due", "pl-estimate"].forEach(function (i) { setError(i, ""); });
    estimateHint();
    f.closest(".panel").scrollIntoView({ behavior: "smooth", block: "start" });
    f.elements.title.focus({ preventScroll: true });
  }

  function cancelEdit() {
    var wasEditing = state.editing;
    state.editing = null;
    var f = $("#pl-form");
    f.reset();
    f.elements.due.value = AS.toISODate(AS.addDays(AS.today(), 7));
    ["pl-subject", "pl-title", "pl-due", "pl-estimate"].forEach(function (i) { setError(i, ""); });
    $("#pl-form-title").textContent = "Thêm nhiệm vụ";
    $("#pl-submit span").textContent = "Thêm nhiệm vụ";
    $("#pl-cancel").hidden = true;
    estimateHint();
    if (wasEditing) {
      var row = $('[data-row="' + wasEditing + '"] [data-edit]'); if (row) row.focus();
    }
  }

  /* =====================================================================
     Availability
     ===================================================================== */
  function onAddFree(e) {
    e.preventDefault();
    var f = e.target;
    var days = Array.prototype.map.call(f.querySelectorAll('[name="day"]:checked'), function (c) { return +c.value; });
    var from = $("#pl-from").value, to = $("#pl-to").value;
    var a = AS.toMin(from), b = AS.toMin(to);
    var daysErr = $("#pl-days-err"), timeErr = $("#pl-time-err");
    daysErr.hidden = true; timeErr.hidden = true;

    if (!days.length) { daysErr.textContent = "Chọn ít nhất một ngày."; daysErr.hidden = false; f.querySelector('[name="day"]').focus(); return; }
    var msg = "";
    if (isNaN(a) || isNaN(b)) msg = "Nhập giờ bắt đầu và kết thúc.";
    else if (b <= a) msg = "Giờ kết thúc phải sau giờ bắt đầu (khung giờ không được qua nửa đêm).";
    else if (b - a < 15) msg = "Khung giờ cần dài ít nhất 15 phút.";
    if (msg) { timeErr.textContent = msg; timeErr.hidden = false; $("#pl-from").focus(); return; }

    var clash = days.filter(function (day) {
      return d().availability[day].some(function (s) { return a < AS.toMin(s.end) && AS.toMin(s.start) < b; });
    });
    if (clash.length) {
      timeErr.textContent = "Trùng với khung giờ đã có vào " + clash.map(function (x) { return AS.DAY_LONG[x]; }).join(", ") + ". Hãy xóa khung cũ hoặc chọn giờ khác.";
      timeErr.hidden = false; $("#pl-from").focus(); return;
    }
    days.forEach(function (day) {
      d().availability[day].push({ start: from, end: to });
      d().availability[day].sort(function (x, y) { return AS.toMin(x.start) - AS.toMin(y.start); });
    });
    markChanged();
    if (AS.save()) AS.toast("Đã thêm " + from + "–" + to + " cho " + days.map(function (x) { return AS.DAY_SHORT[x]; }).join(", ") + ".", "ok");
    Array.prototype.forEach.call(f.querySelectorAll('[name="day"]'), function (c) { c.checked = false; });
    renderAvailability(); renderSchedule();
  }

  function weeklyFree() {
    var total = 0;
    for (var i = 0; i < 7; i++) d().availability[i].forEach(function (s) { total += AS.toMin(s.end) - AS.toMin(s.start); });
    return total;
  }

  function renderAvailability() {
    var html = "";
    for (var i = 0; i < 7; i++) {
      var slots = d().availability[i];
      if (!slots.length) continue;
      html += '<li><span class="free-day">' + AS.DAY_LONG[i] + '</span><span class="free-slots">' +
        slots.map(function (s, idx) {
          return '<span class="slot-chip"><span class="mono">' + s.start + "–" + s.end + "</span>" +
            '<button type="button" data-del-slot="' + i + ":" + idx + '" aria-label="Xóa khung ' + AS.DAY_LONG[i] + " " + s.start + " đến " + s.end + '"><i data-lucide="x"></i></button></span>';
        }).join("") + "</span></li>";
    }
    $("#pl-free-list").innerHTML = html || '<li class="empty-line">Chưa có giờ rảnh. Công cụ lập lịch cần ít nhất một khung giờ.</li>';
    var total = weeklyFree();
    $("#pl-free-total").textContent = total ? "Tổng " + AS.fmtMinutes(total) + " / tuần" : "";
    AS.refreshIcons();
  }

  /* =====================================================================
     Task list
     ===================================================================== */
  function dueText(t) {
    if (t.done) return t.completedAt ? "Xong " + AS.fmtDate(t.completedAt.slice(0, 10)) : "Đã xong";
    var n = AS.diffDays(AS.today(), t.due);
    if (n < 0) return "Quá hạn " + -n + " ngày";
    if (n === 0) return "Hạn hôm nay";
    if (n === 1) return "Còn 1 ngày";
    return "Còn " + n + " ngày";
  }

  function filteredTasks() {
    var q = state.search.trim().toLowerCase();
    var list = d().tasks.filter(function (t) {
      var st = AS.taskState(t);
      if (state.filter === "todo" && st === "done") return false;
      if (state.filter === "overdue" && st !== "overdue") return false;
      if (state.filter === "done" && st !== "done") return false;
      if (q) {
        var hay = [t.title, t.subject, t.goal, t.notes, t.method].join(" ").toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    list.sort(function (a, b) {
      if (state.sort === "priority") {
        var p = AS.PRIORITY[a.priority].rank - AS.PRIORITY[b.priority].rank;
        if (p) return p;
      }
      if (state.sort === "created") return String(b.createdAt).localeCompare(String(a.createdAt));
      if (a.done !== b.done) return a.done ? 1 : -1;
      return String(a.due).localeCompare(String(b.due));
    });
    return list;
  }

  function renderTasks() {
    var all = d().tasks;
    var counts = { all: all.length, todo: 0, overdue: 0, done: 0 };
    all.forEach(function (t) { var s = AS.taskState(t); if (s === "done") counts.done++; else { counts.todo++; if (s === "overdue") counts.overdue++; } });
    var labels = { all: "Tất cả", todo: "Chưa xong", overdue: "Quá hạn", done: "Đã xong" };
    Array.prototype.forEach.call($("#pl-filter").options, function (o) { o.textContent = labels[o.value] + " (" + counts[o.value] + ")"; });
    $("#pl-count").textContent = counts.all ? counts.done + "/" + counts.all + " đã xong" : "";

    var list = filteredTasks();
    var ul = $("#pl-tasks");
    if (!all.length) {
      ul.innerHTML = '<li class="empty-state"><i data-lucide="clipboard-list"></i><p><strong>Chưa có nhiệm vụ nào.</strong> Thêm nhiệm vụ đầu tiên ở biểu mẫu phía trên. Gợi ý: chia việc lớn thành nhiệm vụ 50–120 phút.</p></li>';
    } else if (!list.length) {
      ul.innerHTML = '<li class="empty-state"><i data-lucide="search-x"></i><p>Không có nhiệm vụ khớp bộ lọc hoặc từ khóa.</p></li>';
    } else {
      ul.innerHTML = list.map(rowHTML).join("");
    }
    AS.refreshIcons();
  }

  function rowHTML(t) {
    var st = AS.taskState(t);
    var sched = AS.scheduledMinutes(t.id);
    var pr = AS.PRIORITY[t.priority] || AS.PRIORITY.medium;
    var cid = "chk-" + t.id;
    var focused = (d().pomodoro.sessions || []).reduce(function (a, s) { return s.taskId === t.id ? a + (Number(s.minutes) || 0) : a; }, 0);
    return '<li class="task-row is-' + st + '" data-row="' + t.id + '">' +
      '<div class="task-check"><input type="checkbox" id="' + cid + '" data-toggle="' + t.id + '"' + (t.done ? " checked" : "") + '>' +
      '<label for="' + cid + '" class="sr-only">Đánh dấu hoàn thành: ' + AS.esc(t.title) + "</label></div>" +
      '<div class="task-main"><p class="task-title">' + AS.esc(t.title) + "</p>" +
      '<p class="task-meta"><span class="subject-tag">' + AS.esc(t.subject) + "</span>" + (t.goal ? " " + AS.esc(t.goal) : "") + "</p>" +
      (t.notes ? '<p class="task-notes">' + AS.esc(t.notes) + "</p>" : "") + "</div>" +
      '<div class="task-due"><span class="mono">' + AS.fmtDate(t.due) + "</span><small class=\"due-" + st + '">' +
      (st === "overdue" ? '<i data-lucide="alert-triangle"></i>' : "") + dueText(t) + "</small></div>" +
      '<div class="task-prio"><span class="prio prio--' + t.priority + '">' + pr.label + "</span></div>" +
      '<div class="task-time"><span class="mono">' + AS.fmtMinutes(t.estimate) + "</span><small>" +
      (t.done ? AS.esc(t.method) : (sched ? "Đã xếp " + AS.fmtMinutes(sched) : "Chưa xếp lịch") + " · " + AS.esc(t.method)) + "</small>" +
      (focused ? '<small class="focused"><i data-lucide="timer"></i>Đã tập trung ' + AS.fmtMinutes(focused) + "</small>" : "") + "</div>" +
      '<div class="task-actions no-print">' +
      (t.done ? '<a class="icon-btn" href="#spaced-repetition?from=task:' + encodeURIComponent(t.id) + '" aria-label="Đưa vào lịch ôn: ' + AS.esc(t.title) + '" title="Đưa vào lịch ôn ngắt quãng"><i data-lucide="repeat"></i></a>' : '<a class="icon-btn" href="#pomodoro?task=' + encodeURIComponent(t.id) + '" aria-label="Học với Pomodoro: ' + AS.esc(t.title) + '" title="Học với Pomodoro"><i data-lucide="timer"></i></a>') +
      '<button class="icon-btn" type="button" data-edit="' + t.id + '" aria-label="Sửa: ' + AS.esc(t.title) + '"><i data-lucide="pencil"></i></button>' +
      '<button class="icon-btn icon-btn--danger" type="button" data-del="' + t.id + '" aria-label="Xóa: ' + AS.esc(t.title) + '"><i data-lucide="trash-2"></i></button>' +
      "</div></li>";
  }

  function onTaskAction(e) {
    var edit = e.target.closest("[data-edit]");
    if (edit) { startEdit(edit.getAttribute("data-edit")); return; }
    var del = e.target.closest("[data-del]");
    if (del) deleteTask(del.getAttribute("data-del"));
  }

  function deleteTask(id) {
    var t = taskById(id); if (!t) return;
    AS.confirm({ title: "Xóa nhiệm vụ?", message: "“" + t.title + "” và các khối lịch của nó sẽ bị xóa khỏi trình duyệt này. Không thể hoàn tác.", ok: "Xóa nhiệm vụ", danger: true })
      .then(function (yes) {
        if (!yes) { var b = $('[data-del="' + id + '"]'); if (b) b.focus(); return; }
        d().tasks = d().tasks.filter(function (x) { return x.id !== id; });
        d().schedule = d().schedule.filter(function (b) { return b.taskId !== id; });
        if (state.editing === id) cancelEdit();
        markChanged();
        if (AS.save()) AS.toast("Đã xóa nhiệm vụ “" + t.title + "”.");
        renderTasks(); renderSchedule();
        $("#pl-search").focus();
      });
  }

  function toggleDone(id, done) {
    var t = taskById(id); if (!t) return;
    t.done = done;
    t.completedAt = done ? new Date().toISOString() : null;
    t.updatedAt = new Date().toISOString();
    if (done) {
      // free future time: drop this task's blocks from today on
      var todayISO = AS.toISODate(AS.today());
      d().schedule = d().schedule.filter(function (b) { return !(b.taskId === id && b.date >= todayISO); });
    }
    markChanged();
    if (AS.save()) AS.toast(done ? "Hoàn thành “" + t.title + "”. Làm tốt lắm!" : "Đã chuyển “" + t.title + "” về chưa xong.", done ? "ok" : "");
    renderTasks(); renderSchedule();
    var c = $('[data-toggle="' + id + '"]'); if (c) c.focus();
  }

  /* =====================================================================
     Scheduling
     ===================================================================== */
  function autoSchedule() {
    if (!weeklyFree()) {
      AS.toast("Chưa có giờ rảnh. Thêm ít nhất một khung giờ trước khi sắp xếp.", "error");
      $("#pl-from").focus(); return;
    }
    var pending = d().tasks.filter(function (t) { return !t.done && AS.parseDate(t.due) >= AS.today(); });
    if (!pending.length) { AS.toast("Không có nhiệm vụ chưa xong và còn hạn để xếp lịch.", "error"); return; }
    var result = window.AutoScheduler.plan(d(), new Date());
    // keep past blocks as history, replace today-onward
    var todayISO = AS.toISODate(AS.today());
    d().schedule = d().schedule.filter(function (b) { return b.date < todayISO; }).concat(result.blocks);
    d().scheduleMeta = result.meta;
    if (AS.save()) {
      AS.toast(result.meta.unplaced.length
        ? "Đã xếp " + result.blocks.length + " khối học. Có " + result.meta.unplaced.length + " nhiệm vụ chưa đủ giờ, xem cảnh báo."
        : "Đã xếp " + result.blocks.length + " khối học vào giờ rảnh.", result.meta.unplaced.length ? "error" : "ok");
    }
    state.cursor = AS.today();
    renderTasks(); renderSchedule();
  }

  function renderStatus() {
    var meta = d().scheduleMeta;
    var box = $("#pl-sched-status");
    if (!meta) {
      box.innerHTML = '<p class="sched-line">Chưa sắp xếp lịch. Thêm nhiệm vụ và giờ rảnh, rồi bấm <strong>Tự sắp xếp lịch</strong>.</p>';
      return;
    }
    var html = '<p class="sched-line"><i data-lucide="clock"></i>Sắp xếp lần cuối: ' + new Date(meta.generatedAt).toLocaleString("vi-VN") +
      " · Cần " + AS.fmtMinutes(meta.totalNeeded) + " · Giờ rảnh đến hạn cuối: " + AS.fmtMinutes(meta.totalFree) + "</p>";
    if (d().tasksUpdatedAt && d().tasksUpdatedAt > meta.generatedAt) {
      html += '<p class="notice notice--info"><i data-lucide="refresh-cw"></i><span>Nhiệm vụ hoặc giờ rảnh đã thay đổi sau lần sắp xếp gần nhất. Bấm <strong>Tự sắp xếp lịch</strong> để cập nhật.</span></p>';
    }
    var unplaced = meta.unplaced.filter(function (u) { var t = taskById(u.taskId); return t && !t.done; });
    if (unplaced.length) {
      html += '<div class="notice notice--warn"><i data-lucide="alert-triangle"></i><div><strong>Không đủ giờ rảnh trước hạn:</strong><ul>' +
        unplaced.map(function (u) { var t = taskById(u.taskId); return "<li>" + AS.esc(t.title) + " (" + AS.esc(t.subject) + ", hạn " + AS.fmtDate(t.due) + "): còn thiếu " + AS.fmtMinutes(u.minutes) + "</li>"; }).join("") +
        "</ul><p>Bạn có thể thêm giờ rảnh, giảm thời gian dự kiến, chia nhỏ mục tiêu, hoặc nhờ Gia sư AI giúp điều chỉnh.</p></div></div>";
    }
    var overdue = d().tasks.filter(function (t) { return AS.taskState(t) === "overdue"; });
    if (overdue.length) {
      html += '<div class="notice notice--danger"><i data-lucide="calendar-x"></i><div><strong>' + overdue.length + " nhiệm vụ quá hạn không được xếp lịch.</strong> Hãy sửa hạn mới (nếu được phép) hoặc đánh dấu đã xong.</div></div>";
    }
    box.innerHTML = html;
  }

  function shift(dir) {
    var c = state.cursor;
    if (state.view === "day") state.cursor = AS.addDays(c, dir);
    else if (state.view === "week") state.cursor = AS.addDays(c, 7 * dir);
    else state.cursor = new Date(c.getFullYear(), c.getMonth() + dir, 1);
    renderSchedule();
  }

  function blocksOn(iso) {
    return d().schedule.filter(function (b) { return b.date === iso && taskById(b.taskId); })
      .sort(function (a, b) { return a.start.localeCompare(b.start); });
  }
  function dueOn(iso) { return d().tasks.filter(function (t) { return t.due === iso && !t.done; }); }

  function blockHTML(b, compact) {
    var t = taskById(b.taskId);
    var len = AS.toMin(b.end) - AS.toMin(b.start);
    return '<li class="blk prio-edge--' + t.priority + (t.done ? " is-done" : "") + '">' +
      '<span class="blk-time mono">' + b.start + "–" + b.end + "</span>" +
      '<span class="blk-title">' + AS.esc(t.title) + "</span>" +
      (compact ? "" : '<span class="blk-meta">' + AS.esc(t.subject) + " · " + AS.esc(t.method) + " · " + len + " phút · Ưu tiên " + AS.PRIORITY[t.priority].label.toLowerCase() + "</span>") +
      "</li>";
  }

  function renderSchedule() {
    renderStatus();
    Array.prototype.forEach.call(el.root.querySelectorAll("[data-view]"), function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === state.view));
    });
    var c = state.cursor, todayISO = AS.toISODate(AS.today()), html = "", range = "";

    if (state.view === "day") {
      var iso = AS.toISODate(c);
      range = AS.fmtDate(iso, true);
      var blocks = blocksOn(iso), due = dueOn(iso), free = d().availability[AS.weekday(c)];
      html = '<div class="cal-day">' +
        '<p class="cal-free">Giờ rảnh ' + AS.DAY_LONG[AS.weekday(c)] + ": " +
        (free.length ? free.map(function (s) { return '<span class="mono">' + s.start + "–" + s.end + "</span>"; }).join(", ") : "chưa nhập") + "</p>" +
        (due.length ? '<p class="due-flag"><i data-lucide="flag"></i>Hạn hôm nay: ' + due.map(function (t) { return AS.esc(t.title); }).join(", ") + "</p>" : "") +
        (blocks.length ? '<ul class="blk-list">' + blocks.map(function (b) { return blockHTML(b); }).join("") + "</ul>"
          : '<p class="empty-line">Không có khối học nào trong ngày này.</p>') + "</div>";
    } else if (state.view === "week") {
      var ws = AS.startOfWeek(c);
      range = "Tuần " + AS.fmtDate(AS.toISODate(ws)) + " – " + AS.fmtDate(AS.toISODate(AS.addDays(ws, 6)));
      html = '<div class="cal-week">';
      for (var i = 0; i < 7; i++) {
        var day = AS.addDays(ws, i), iso2 = AS.toISODate(day), bl = blocksOn(iso2), du = dueOn(iso2);
        var mins = bl.reduce(function (s, b) { return s + AS.toMin(b.end) - AS.toMin(b.start); }, 0);
        html += '<div class="wk-col' + (iso2 === todayISO ? " is-today" : "") + '">' +
          '<button type="button" class="wk-head" data-goto-day="' + iso2 + '" aria-label="Xem ' + AS.fmtDate(iso2, true) + '">' +
          "<span>" + AS.DAY_SHORT[i] + '</span><span class="mono">' + AS.pad(day.getDate()) + "/" + AS.pad(day.getMonth() + 1) + "</span>" +
          (mins ? '<small>' + AS.fmtMinutes(mins) + "</small>" : "") + "</button>" +
          (du.length ? du.map(function (t) { return '<p class="due-flag"><i data-lucide="flag"></i>Hạn: ' + AS.esc(t.title) + "</p>"; }).join("") : "") +
          (bl.length ? '<ul class="blk-list">' + bl.map(function (b) { return blockHTML(b, true); }).join("") + "</ul>" : '<p class="wk-empty">Trống</p>') +
          "</div>";
      }
      html += "</div>";
    } else {
      var first = new Date(c.getFullYear(), c.getMonth(), 1);
      var gridStart = AS.startOfWeek(first);
      var last = new Date(c.getFullYear(), c.getMonth() + 1, 0);
      var cells = Math.ceil((AS.diffDays(gridStart, last) + 1) / 7) * 7;
      range = "Tháng " + (c.getMonth() + 1) + "/" + c.getFullYear();
      html = '<div class="cal-month" role="grid" aria-label="' + range + '"><div class="mo-row mo-head" role="row">' +
        AS.DAY_SHORT.map(function (s) { return '<span role="columnheader">' + s + "</span>"; }).join("") + "</div>";
      for (var k = 0; k < cells; k++) {
        if (k % 7 === 0) html += '<div class="mo-row" role="row">';
        var dd = AS.addDays(gridStart, k), iso3 = AS.toISODate(dd), b3 = blocksOn(iso3), du3 = dueOn(iso3);
        var m3 = b3.reduce(function (s, b) { return s + AS.toMin(b.end) - AS.toMin(b.start); }, 0);
        var out = dd.getMonth() !== c.getMonth();
        var label = AS.fmtDate(iso3, true) + (b3.length ? ", " + b3.length + " khối học" : "") + (du3.length ? ", " + du3.length + " hạn nộp" : "");
        html += '<div role="gridcell" class="mo-cell' + (out ? " is-out" : "") + (iso3 === todayISO ? " is-today" : "") + '">' +
          '<button type="button" data-goto-day="' + iso3 + '" aria-label="' + label + '">' +
          '<span class="mo-num mono">' + dd.getDate() + "</span>" +
          (m3 ? '<span class="mo-load">' + AS.fmtMinutes(m3) + "</span>" : "") +
          (du3.length ? '<span class="mo-due"><i data-lucide="flag"></i>' + du3.length + "</span>" : "") +
          "</button></div>";
        if (k % 7 === 6) html += "</div>";
      }
      html += "</div>";
    }
    $("#pl-range").textContent = range;
    $("#pl-cal").innerHTML = html;
    AS.refreshIcons();
  }

  /* =====================================================================
     Tutor prompt
     ===================================================================== */
  function buildPrompt() {
    var lines = [];
    lines.push("Bạn là AutoStudy AI – Gia sư học tập thông minh. Hãy giúp tôi lập (hoặc điều chỉnh) kế hoạch học tập.");
    lines.push("Hôm nay là " + AS.fmtDate(AS.today(), true) + ". Tôi là sinh viên năm nhất ngành Công nghệ kỹ thuật ô tô.");
    lines.push("");
    lines.push("THỜI GIAN RẢNH MỖI TUẦN (ngoài giờ lên lớp):");
    var any = false;
    for (var i = 0; i < 7; i++) {
      var s = d().availability[i];
      if (s.length) { any = true; lines.push("- " + AS.DAY_LONG[i] + ": " + s.map(function (x) { return x.start + "–" + x.end; }).join(", ")); }
    }
    if (!any) lines.push("- [Tôi chưa nhập. Hãy hỏi tôi.]");
    lines.push("");
    var pending = d().tasks.filter(function (t) { return !t.done; }).sort(function (a, b) { return String(a.due).localeCompare(String(b.due)); });
    lines.push("NHIỆM VỤ CHƯA HOÀN THÀNH:");
    if (!pending.length) lines.push("- [Chưa có. Hãy hỏi tôi các môn đang học, bài tập và lịch thi.]");
    pending.forEach(function (t, idx) {
      var st = AS.taskState(t);
      lines.push((idx + 1) + ". [" + t.subject + "] " + t.title +
        (t.goal ? " | Mục tiêu: " + t.goal : "") +
        " | Hạn: " + AS.fmtDate(t.due) + (st === "overdue" ? " (ĐÃ QUÁ HẠN)" : "") +
        " | Ưu tiên: " + AS.PRIORITY[t.priority].label +
        " | Dự kiến: " + t.estimate + " phút | Phương pháp dự định: " + t.method +
        (t.notes ? " | Ghi chú: " + t.notes : ""));
    });
    var meta = d().scheduleMeta;
    var short = meta ? meta.unplaced.filter(function (u) { var t = taskById(u.taskId); return t && !t.done; }) : [];
    if (short.length) {
      lines.push("");
      lines.push("Công cụ lập lịch tự động (dựa trên quy tắc) báo KHÔNG ĐỦ GIỜ cho:");
      short.forEach(function (u) { lines.push("- " + taskById(u.taskId).title + ": thiếu " + u.minutes + " phút"); });
    }
    var doneCount = d().tasks.filter(function (t) { return t.done; }).length;
    if (doneCount) { lines.push(""); lines.push("Đã hoàn thành " + doneCount + "/" + d().tasks.length + " nhiệm vụ."); }
    lines.push("");
    lines.push("YÊU CẦU:");
    lines.push("1. Chia nhỏ nội dung từng nhiệm vụ thành các bước cụ thể, ưu tiên theo hạn và mức độ ưu tiên.");
    lines.push("2. Trình bày kế hoạch dưới dạng bảng: Thời gian | Môn học | Nội dung cần học | Phương pháp áp dụng | Mức độ ưu tiên | Kết quả cần đạt.");
    lines.push("3. Không xếp trùng giờ, không vượt quá thời gian rảnh ở trên, chừa thời gian nghỉ.");
    lines.push("4. Gợi ý phương pháp phù hợp (Pomodoro, Active Recall, Spaced Repetition, Socratic) cho từng phần.");
    lines.push("5. Nếu thiếu thông tin (thời khóa biểu trên lớp, lịch thi, mức độ khó), hãy hỏi tôi trước khi lập kế hoạch.");
    return lines.join("\n");
  }

  function openTutorDialog() {
    var prompt = buildPrompt();
    var url = AS.gptUrl();
    var dlg = document.createElement("dialog");
    dlg.className = "dialog dialog--wide";
    dlg.setAttribute("aria-labelledby", "tp-title");
    dlg.innerHTML =
      '<h2 id="tp-title">Lập kế hoạch cùng Gia sư AI</h2>' +
      "<p>Prompt dưới đây được tạo từ nhiệm vụ và giờ rảnh bạn đã nhập. Bạn có thể sửa trước khi sao chép. Gia sư AI chạy trên ChatGPT; website không gửi dữ liệu của bạn đi đâu cả.</p>" +
      '<label for="tp-text" class="sr-only">Nội dung prompt</label>' +
      '<textarea id="tp-text" class="prompt-box" rows="14"></textarea>' +
      (url ? "" : '<p class="notice notice--warn"><i data-lucide="wrench"></i><span>Chưa cấu hình đường dẫn Custom GPT (<code>gptUrl</code> trong <code>js/config.js</code>). Trong lúc chờ, bạn có thể dán prompt vào ChatGPT thường.</span></p>') +
      '<div class="dialog-actions">' +
      '<button class="btn btn--secondary" type="button" data-close>Đóng</button>' +
      '<button class="btn btn--secondary" type="button" data-copy><i data-lucide="copy"></i>Sao chép prompt</button>' +
      (url ? '<a class="btn btn--accent" data-open href="' + AS.esc(url) + '" target="_blank" rel="noopener"><i data-lucide="bot"></i>Sao chép và mở Gia sư AI</a>'
        : '<a class="btn btn--primary" data-open href="https://chatgpt.com/" target="_blank" rel="noopener"><i data-lucide="external-link"></i>Sao chép và mở ChatGPT</a>') +
      "</div>";
    document.body.appendChild(dlg);
    dlg.querySelector("#tp-text").value = prompt;
    AS.refreshIcons();
    function copy() {
      return AS.copyText(dlg.querySelector("#tp-text").value).then(function () { AS.toast("Đã sao chép prompt. Dán vào khung chat và gửi.", "ok"); },
        function () { AS.toast("Trình duyệt chặn sao chép. Hãy chọn nội dung và nhấn Ctrl+C.", "error"); });
    }
    dlg.querySelector("[data-copy]").addEventListener("click", copy);
    dlg.querySelector("[data-open]").addEventListener("click", function () { copy(); });
    dlg.querySelector("[data-close]").addEventListener("click", function () { dlg.close(); });
    dlg.addEventListener("close", function () { dlg.remove(); $("#pl-ai").focus(); });
    dlg.showModal();
    dlg.querySelector("[data-copy]").focus();
  }

  /* =====================================================================
     Export
     ===================================================================== */
  function exportTasks() {
    if (!d().tasks.length) { AS.toast("Chưa có nhiệm vụ để xuất.", "error"); return; }
    var rows = [["STT", "Môn học", "Nhiệm vụ", "Mục tiêu", "Hạn hoàn thành", "Mức ưu tiên", "Thời gian dự kiến (phút)", "Đã xếp lịch (phút)", "Phương pháp", "Trạng thái", "Ngày hoàn thành", "Ghi chú"]];
    d().tasks.slice().sort(function (a, b) { return String(a.due).localeCompare(String(b.due)); }).forEach(function (t, i) {
      rows.push([i + 1, t.subject, t.title, t.goal, AS.fmtDate(t.due), AS.PRIORITY[t.priority].label, t.estimate, AS.scheduledMinutes(t.id),
        t.method, AS.STATE_LABEL[AS.taskState(t)], t.completedAt ? AS.fmtDate(t.completedAt.slice(0, 10)) : "", t.notes]);
    });
    AS.download("autostudy-nhiem-vu-" + AS.toISODate(new Date()) + ".csv", AS.toCSV(rows), "text/csv;charset=utf-8");
    AS.toast("Đã xuất " + d().tasks.length + " nhiệm vụ ra tệp CSV.", "ok");
  }

  function exportSchedule() {
    var blocks = d().schedule.filter(function (b) { return taskById(b.taskId); })
      .sort(function (a, b) { return (a.date + a.start).localeCompare(b.date + b.start); });
    if (!blocks.length) { AS.toast("Chưa có lịch. Bấm “Tự sắp xếp lịch” trước.", "error"); return; }
    var rows = [["Ngày", "Thứ", "Bắt đầu", "Kết thúc", "Thời lượng (phút)", "Môn học", "Nhiệm vụ", "Mức ưu tiên", "Phương pháp", "Trạng thái nhiệm vụ"]];
    blocks.forEach(function (b) {
      var t = taskById(b.taskId);
      rows.push([AS.fmtDate(b.date), AS.DAY_LONG[AS.weekday(AS.parseDate(b.date))], b.start, b.end, AS.toMin(b.end) - AS.toMin(b.start),
        t.subject, t.title, AS.PRIORITY[t.priority].label, t.method, AS.STATE_LABEL[AS.taskState(t)]]);
    });
    AS.download("autostudy-lich-hoc-" + AS.toISODate(new Date()) + ".csv", AS.toCSV(rows), "text/csv;charset=utf-8");
    AS.toast("Đã xuất " + blocks.length + " khối học ra tệp CSV.", "ok");
  }

  AS.modules["ke-hoach"] = { title: "Kế hoạch học tập", render: render, buildPrompt: buildPrompt };
})();
