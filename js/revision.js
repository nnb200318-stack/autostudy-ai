/*
 * AutoStudy AI — Spaced Repetition (ôn tập ngắt quãng).
 * LỊCH ÔN DỰA TRÊN QUY TẮC, KHÔNG PHẢI AI.
 *
 * Lịch tham khảo: ngày 1 học mới → ôn ngày 2, 4, 8, 15, 31
 * tức là khoảng cách giữa các lần ôn: 1, 2, 4, 7, 16 ngày.
 * Sau mỗi lần ôn, sinh viên tự đánh giá:
 *   Quên    → ôn lại từ đầu, hẹn ngày mai
 *   Khó     → sang lần ôn kế, khoảng cách × 0,5
 *   Nhớ     → sang lần ôn kế, khoảng cách chuẩn
 *   Rất dễ  → sang lần ôn kế, khoảng cách × 1,5
 * Khoảng cách còn nhân với “nhịp ôn” cá nhân (0,75 / 1 / 1,25) trong phần cài đặt.
 * Khoảng cách luôn tính từ ngày ôn thực tế, nên ôn trễ không làm dồn lịch.
 */
(function () {
  "use strict";
  var AS = window.AS;

  var GAPS = [1, 2, 4, 7, 16];
  var STAGES = GAPS.length; // 5 lần ôn
  var RATINGS = {
    again: { label: "Quên", mult: 0, icon: "rotate-ccw" },
    hard: { label: "Khó", mult: 0.5, icon: "frown" },
    good: { label: "Nhớ", mult: 1, icon: "check" },
    easy: { label: "Rất dễ", mult: 1.5, icon: "zap" }
  };
  var PACES = { "0.75": "Dày hơn (khoảng cách × 0,75): khi bạn hay quên", "1": "Chuẩn: ngày 2, 4, 8, 15, 31", "1.25": "Giãn hơn (khoảng cách × 1,25): khi bạn nhớ tốt" };

  var state = { filter: "due", editing: null };
  var el = null;

  function $(s) { return el.querySelector(s); }
  function items() { return AS.data.reviews; }
  function byId(id) { return items().filter(function (r) { return r.id === id; })[0]; }
  function pace() { var p = (AS.data.reviewSettings || {}).pace; return PACES[String(p)] ? Number(p) : 1; }
  function iso(d) { return AS.toISODate(d); }
  function todayISO() { return iso(AS.today()); }

  /* ---------- engine ---------- */
  function gapDays(stageAfter, rating) {
    if (rating === "again") return 1;
    return Math.max(1, Math.round(GAPS[stageAfter] * RATINGS[rating].mult * pace()));
  }
  // what would happen if the item were reviewed today with this rating
  function preview(item, rating) {
    if (rating === "again") return { stage: 0, due: iso(AS.addDays(AS.today(), 1)), done: false };
    var s = item.stage + 1;
    if (s >= STAGES) return { stage: STAGES, due: null, done: true };
    return { stage: s, due: iso(AS.addDays(AS.today(), gapDays(s, rating))), done: false };
  }
  function review(item, rating) {
    var p = preview(item, rating);
    item.history.push({ date: todayISO(), rating: rating, due: item.due, stageBefore: item.stage });
    if (rating === "again") item.lapses = (item.lapses || 0) + 1;
    item.stage = p.stage; item.due = p.due; item.done = p.done;
    item.updatedAt = new Date().toISOString();
    return p;
  }
  function status(item) {
    if (item.done) return "done";
    if (item.due < todayISO()) return "overdue";
    if (item.due === todayISO()) return "due";
    return "upcoming";
  }
  function create(title, subject, learnedOn, extra) {
    var now = new Date().toISOString();
    var first = Math.max(1, Math.round(GAPS[0] * pace()));
    return Object.assign({
      id: AS.uid("r"), title: title, subject: subject, note: "", learnedOn: learnedOn,
      stage: 0, due: iso(AS.addDays(AS.parseDate(learnedOn), first)), done: false, lapses: 0,
      history: [], source: "manual", createdAt: now, updatedAt: now
    }, extra || {});
  }

  /* =====================================================================
     Page
     ===================================================================== */
  function render(container) {
    el = container; state.editing = null;
    if (!AS.data.reviewSettings) AS.data.reviewSettings = { pace: 1 };
    container.innerHTML =
      '<div class="page sr-page">' +
      '<header class="page-head"><div><p class="eyebrow">Phương pháp học</p>' +
      '<h1 class="page-title" tabindex="-1">Spaced Repetition</h1>' +
      '<p class="page-sub">Ôn lại đúng lúc sắp quên. Sau mỗi lần ôn, bạn tự đánh giá mức nhớ; khoảng cách đến lần ôn sau sẽ giãn ra hoặc rút ngắn theo đánh giá đó.</p></div></header>' +

      '<section class="panel sr-ref" aria-labelledby="sr-ref-h"><div class="panel-head"><div><h2 id="sr-ref-h">Lịch ôn tham khảo</h2>' +
      '<p class="panel-sub"><span class="badge badge--rule"><i data-lucide="cog"></i>Quy tắc</span> Lịch được tính theo quy tắc cố định, không phải AI.</p></div></div>' +
      '<ol class="sr-line">' +
      '<li class="is-learn"><span class="n mono">1</span><b>Ngày 1</b>Học mới</li>' +
      '<li><span class="n mono">2</span><b>Ngày 2</b>Ôn lần 1</li>' +
      '<li><span class="n mono">4</span><b>Ngày 4</b>Ôn lần 2</li>' +
      '<li><span class="n mono">8</span><b>Ngày 8</b>Ôn lần 3</li>' +
      '<li><span class="n mono">15</span><b>Ngày 15</b>Ôn lần 4</li>' +
      '<li><span class="n mono">31</span><b>Ngày 31</b>Ôn lần 5</li></ol>' +
      '<details class="rules"><summary>Đánh giá mức nhớ thay đổi lịch thế nào?</summary><ul>' +
      "<li><b>Quên:</b> bắt đầu lại, ôn vào ngày mai.</li>" +
      "<li><b>Khó:</b> sang lần ôn kế tiếp nhưng khoảng cách chỉ bằng một nửa.</li>" +
      "<li><b>Nhớ:</b> theo đúng lịch tham khảo.</li>" +
      "<li><b>Rất dễ:</b> khoảng cách dài gấp rưỡi.</li>" +
      "<li>Khoảng cách luôn tính từ ngày bạn ôn thật, nên ôn trễ không làm dồn lịch.</li></ul></details>" +
      '<div class="field field--inline sr-pace"><label for="sr-pace">Nhịp ôn của bạn</label><select id="sr-pace">' +
      Object.keys(PACES).map(function (k) { return '<option value="' + k + '"' + (Number(k) === pace() ? " selected" : "") + ">" + PACES[k] + "</option>"; }).join("") +
      "</select></div></section>" +

      '<ul class="sr-tiles" id="sr-tiles" aria-label="Tổng quan lịch ôn"></ul>' +

      '<div class="sr-grid">' +
      '<section class="panel" aria-labelledby="sr-list-h"><div class="panel-head"><h2 id="sr-list-h">Lịch ôn của bạn</h2>' +
      '<button class="btn btn--secondary btn--sm" type="button" id="sr-csv"><i data-lucide="file-spreadsheet"></i>Xuất CSV</button></div>' +
      '<div class="seg-ctl sr-filter" role="group" aria-label="Lọc">' +
      '<button type="button" data-filter="due">Cần ôn</button><button type="button" data-filter="upcoming">Sắp tới</button>' +
      '<button type="button" data-filter="done">Đã xong</button><button type="button" data-filter="all">Tất cả</button></div>' +
      '<ul class="sr-list" id="sr-list"></ul></section>' +

      '<div class="sr-side">' +
      '<section class="panel" aria-labelledby="sr-add-h"><div class="panel-head"><h2 id="sr-add-h">Thêm nội dung vừa học</h2></div>' +
      '<form id="sr-form" novalidate>' +
      '<div class="field"><label for="sr-title">Nội dung đã học <span class="req" aria-hidden="true">*</span></label><input id="sr-title" maxlength="140" autocomplete="off" placeholder="VD: Chương 2 – AI tạo sinh"><p class="field-error" id="sr-title-err" hidden></p></div>' +
      '<div class="field"><label for="sr-subject">Môn học <span class="req" aria-hidden="true">*</span></label><input id="sr-subject" list="sr-subjects" maxlength="80" autocomplete="off"><datalist id="sr-subjects"></datalist><p class="field-error" id="sr-subject-err" hidden></p></div>' +
      '<div class="field"><label for="sr-learned">Ngày học <span class="req" aria-hidden="true">*</span></label><input id="sr-learned" type="date"><p class="field-error" id="sr-learned-err" hidden></p></div>' +
      '<div class="field" id="sr-due-wrap" hidden><label for="sr-due">Lần ôn kế tiếp</label><input id="sr-due" type="date"><p class="field-error" id="sr-due-err" hidden></p></div>' +
      '<div class="field"><label for="sr-note">Ghi chú / câu hỏi tự kiểm tra</label><textarea id="sr-note" rows="2" maxlength="300" placeholder="VD: Giải thích được AI tạo sinh khác AI truyền thống ở đâu?"></textarea></div>' +
      '<div class="form-actions"><button class="btn btn--primary" type="submit" id="sr-save"><i data-lucide="plus"></i><span>Thêm vào lịch ôn</span></button>' +
      '<button class="btn btn--secondary" type="button" id="sr-cancel" hidden>Hủy sửa</button></div>' +
      '<p class="hint" id="sr-form-hint"></p></form></section>' +

      '<section class="panel" aria-labelledby="sr-import-h"><div class="panel-head"><h2 id="sr-import-h">Thêm nhanh</h2></div>' +
      '<div id="sr-import"></div></section>' +
      "</div></div></div>";

    $("#sr-pace").addEventListener("change", function (e) {
      AS.data.reviewSettings.pace = Number(e.target.value); AS.save();
      AS.toast("Đã đổi nhịp ôn. Áp dụng cho các lần ôn từ nay về sau; lịch đã hẹn giữ nguyên.", "ok");
      paintList(); paintForm();
    });
    Array.prototype.forEach.call(el.querySelectorAll("[data-filter]"), function (b) {
      b.addEventListener("click", function () { state.filter = b.getAttribute("data-filter"); paintList(); });
    });
    $("#sr-list").addEventListener("click", onListClick);
    $("#sr-form").addEventListener("submit", onSubmit);
    $("#sr-cancel").addEventListener("click", cancelEdit);
    $("#sr-learned").addEventListener("change", paintForm);
    $("#sr-import").addEventListener("click", onImport);
    $("#sr-csv").addEventListener("click", exportCSV);
    $("#sr-learned").value = todayISO();
    $("#sr-learned").max = todayISO();

    // ?from=task:<id> or ?from=subject:<name> preselects the add form
    var m = /[?&]from=([^&]+)/.exec(location.hash);
    if (m) {
      var v = decodeURIComponent(m[1]);
      if (v.indexOf("task:") === 0) {
        var t = AS.data.tasks.filter(function (x) { return x.id === v.slice(5); })[0];
        if (t) {
          $("#sr-title").value = t.title; $("#sr-subject").value = t.subject; $("#sr-note").value = t.goal || "";
          if (t.completedAt) $("#sr-learned").value = iso(new Date(t.completedAt));
          setTimeout(function () { if (el) $("#sr-save").focus(); }, 0);
        }
      }
    }
    if (!items().some(function (r) { return status(r) === "due" || status(r) === "overdue"; }) && items().length) state.filter = "upcoming";
    paintAll();
  }

  function paintAll() { paintTiles(); paintList(); paintForm(); paintImport(); AS.refreshIcons(); }

  function paintTiles() {
    var all = items(), c = { overdue: 0, due: 0, upcoming: 0, done: 0 };
    all.forEach(function (r) { c[status(r)]++; });
    var reviews = 0, onTime = 0;
    all.forEach(function (r) { r.history.forEach(function (h) { reviews++; if (!h.due || h.date <= h.due) onTime++; }); });
    $("#sr-tiles").innerHTML =
      tile("Đến hạn hôm nay", c.due, c.due ? "warn" : "") +
      tile("Quá hạn", c.overdue, c.overdue ? "bad" : "") +
      tile("Đang theo dõi", c.due + c.overdue + c.upcoming, "") +
      tile("Đã ôn đủ 5 lần", c.done, c.done ? "ok" : "") +
      tile("Ôn đúng hạn", reviews ? Math.round(onTime / reviews * 100) + "%" : "–", "", reviews ? onTime + "/" + reviews + " lần ôn" : "Chưa có lần ôn nào");
  }
  function tile(label, v, kind, sub) {
    return '<li class="rc-tile' + (kind ? " rc-tile--" + kind : "") + '"><span>' + label + '</span><b class="mono">' + v + "</b>" + (sub ? "<small>" + sub + "</small>" : "") + "</li>";
  }

  function relDays(dueISO) {
    var n = AS.diffDays(AS.today(), dueISO);
    if (n < 0) return "Quá hạn " + -n + " ngày";
    if (n === 0) return "Hôm nay";
    if (n === 1) return "Ngày mai";
    return "Còn " + n + " ngày";
  }

  function paintList() {
    Array.prototype.forEach.call(el.querySelectorAll("[data-filter]"), function (b) {
      var f = b.getAttribute("data-filter");
      b.setAttribute("aria-pressed", String(f === state.filter));
      var n = items().filter(function (r) { var s = status(r); return f === "all" || (f === "due" ? s === "due" || s === "overdue" : s === f); }).length;
      b.textContent = { due: "Cần ôn", upcoming: "Sắp tới", done: "Đã xong", all: "Tất cả" }[f] + " (" + n + ")";
    });
    var list = items().filter(function (r) {
      var s = status(r);
      if (state.filter === "all") return true;
      if (state.filter === "due") return s === "due" || s === "overdue";
      return s === state.filter;
    }).sort(function (a, b) {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (a.done) return String(b.updatedAt).localeCompare(String(a.updatedAt));
      return a.due.localeCompare(b.due);
    });
    var ul = $("#sr-list");
    if (!items().length) {
      ul.innerHTML = '<li class="empty-state"><i data-lucide="repeat"></i><p><strong>Chưa có nội dung nào trong lịch ôn.</strong> Mỗi khi học xong một phần, hãy thêm nó ở biểu mẫu bên cạnh, hoặc thêm nhanh từ nhiệm vụ đã hoàn thành và bộ flashcard.</p></li>';
    } else if (!list.length) {
      ul.innerHTML = '<li class="empty-state"><i data-lucide="' + (state.filter === "due" ? "party-popper" : "inbox") + '"></i><p>' +
        (state.filter === "due" ? "Hôm nay không có nội dung nào cần ôn. Xem mục <strong>Sắp tới</strong> để biết lịch những ngày sau." : "Không có mục nào trong nhóm này.") + "</p></li>";
    } else {
      ul.innerHTML = list.map(itemHTML).join("");
    }
    paintTiles();
    AS.refreshIcons();
  }

  function stageDots(r) {
    var out = "";
    for (var i = 0; i < STAGES; i++) out += '<i class="' + (i < r.stage ? "on" : "") + '"></i>';
    return '<span class="sr-dots" aria-hidden="true">' + out + "</span>";
  }

  function itemHTML(r) {
    var s = status(r);
    var canReview = s === "due" || s === "overdue";
    var when = r.done ? "Hoàn thành 5 lần ôn" : (s === "overdue" ? '<i data-lucide="alert-triangle"></i>' : "") + relDays(r.due) + " · " + AS.fmtDate(r.due);
    var link = r.source === "cards" ? '<a class="btn btn--quiet" href="#active-recall?subject=' + encodeURIComponent(r.subject) + '"><i data-lucide="layers"></i>Ôn bằng flashcard môn này</a>' : "";
    var history = r.history.length ? '<details class="sr-hist"><summary>Lịch sử ' + r.history.length + " lần ôn</summary><ol>" +
      r.history.map(function (h) {
        var late = h.due && h.date > h.due ? " · trễ " + AS.diffDays(h.due, h.date) + " ngày" : "";
        return "<li><span class=\"mono\">" + AS.fmtDate(h.date) + "</span> " + RATINGS[h.rating].label + late + "</li>";
      }).join("") + "</ol></details>" : "";
    return '<li class="sr-item is-' + s + '" data-item="' + r.id + '">' +
      '<div class="sr-head"><div class="sr-main">' +
      '<p class="sr-meta"><span class="subject-tag">' + AS.esc(r.subject) + "</span>" + stageDots(r) +
      '<span class="sr-stage">' + (r.done ? "5/5 lần ôn" : "Lần ôn " + (r.stage + 1) + "/" + STAGES) + "</span>" +
      (r.lapses ? '<span class="sr-lapse">Đã quên ' + r.lapses + " lần</span>" : "") + "</p>" +
      '<p class="sr-title">' + AS.esc(r.title) + "</p>" +
      (r.note ? '<p class="sr-note">' + AS.esc(r.note) + "</p>" : "") +
      '<p class="sr-when sr-when--' + s + '">' + when + '<span class="sr-learned"> · Học ngày ' + AS.fmtDate(r.learnedOn) + "</span></p>" +
      "</div>" +
      '<div class="task-actions">' +
      '<button class="icon-btn" type="button" data-edit="' + r.id + '" aria-label="Sửa: ' + AS.esc(r.title) + '"><i data-lucide="pencil"></i></button>' +
      '<button class="icon-btn icon-btn--danger" type="button" data-del="' + r.id + '" aria-label="Xóa khỏi lịch ôn: ' + AS.esc(r.title) + '"><i data-lucide="trash-2"></i></button>' +
      "</div></div>" +
      (canReview ? '<div class="sr-rate" role="group" aria-label="Bạn nhớ “' + AS.esc(r.title) + '” đến đâu?"><p>Đã ôn xong? Bạn nhớ đến đâu:</p>' +
        Object.keys(RATINGS).map(function (k) {
          var p = preview(r, k);
          var next = p.done ? "Hoàn thành" : AS.fmtDate(p.due).slice(0, 5);
          return '<button class="btn sr-btn sr-btn--' + k + '" type="button" data-rate="' + k + '" data-id="' + r.id + '"' +
            ' aria-label="' + RATINGS[k].label + ", " + (p.done ? "hoàn thành lịch ôn" : "ôn lại ngày " + AS.fmtDate(p.due)) + '">' +
            '<i data-lucide="' + RATINGS[k].icon + '"></i><span>' + RATINGS[k].label + '</span><small class="mono">' + next + "</small></button>";
        }).join("") + "</div>" : "") +
      (link || history ? '<div class="sr-foot">' + link + history + "</div>" : "") +
      "</li>";
  }

  function onListClick(e) {
    var b;
    if ((b = e.target.closest("[data-rate]"))) {
      var r = byId(b.getAttribute("data-id")), k = b.getAttribute("data-rate");
      var p = review(r, k);
      AS.save();
      AS.toast(p.done ? "Tuyệt vời! “" + r.title + "” đã ôn đủ 5 lần." :
        k === "again" ? "Không sao, quên là bình thường. Ôn lại “" + r.title + "” vào ngày mai." :
        "Đã ghi. Lần ôn sau: " + AS.fmtDate(p.due, true) + ".", k === "again" ? "" : "ok");
      paintList();
      var next = el.querySelector("#sr-list [data-rate]") || el.querySelector("[data-filter='upcoming']");
      if (next) next.focus();
      return;
    }
    if ((b = e.target.closest("[data-edit]"))) return startEdit(b.getAttribute("data-edit"));
    if ((b = e.target.closest("[data-del]"))) {
      var id = b.getAttribute("data-del"), it = byId(id);
      AS.confirm({ title: "Xóa khỏi lịch ôn?", message: "“" + it.title + "” và lịch sử " + it.history.length + " lần ôn sẽ bị xóa khỏi trình duyệt này. Không thể hoàn tác.", ok: "Xóa", danger: true }).then(function (yes) {
        if (!yes) { var bb = $('[data-del="' + id + '"]'); if (bb) bb.focus(); return; }
        AS.data.reviews = items().filter(function (x) { return x.id !== id; });
        if (state.editing === id) cancelEdit();
        AS.save(); AS.toast("Đã xóa “" + it.title + "” khỏi lịch ôn.");
        paintAll(); var f = el.querySelector("[data-filter='" + state.filter + "']"); if (f) f.focus();
      });
    }
  }

  /* ---------- form ---------- */
  function setErr(id, msg) {
    var inp = $("#" + id), err = $("#" + id + "-err");
    err.textContent = msg || ""; err.hidden = !msg;
    if (msg) { inp.setAttribute("aria-invalid", "true"); inp.setAttribute("aria-describedby", id + "-err"); }
    else { inp.removeAttribute("aria-invalid"); inp.removeAttribute("aria-describedby"); }
    return !msg;
  }

  function paintForm() {
    var subjects = {};
    items().forEach(function (r) { subjects[r.subject] = true; });
    AS.data.tasks.forEach(function (t) { subjects[t.subject] = true; });
    AS.data.flashcards.forEach(function (c) { subjects[c.subject] = true; });
    ["Công nghệ số"].forEach(function (s) { subjects[s] = true; });
    $("#sr-subjects").innerHTML = Object.keys(subjects).sort().map(function (s) { return '<option value="' + AS.esc(s) + '">'; }).join("");
    if (state.editing) { $("#sr-form-hint").textContent = ""; return; }
    var learned = AS.parseDate($("#sr-learned").value);
    if (learned) {
      var first = AS.addDays(learned, Math.max(1, Math.round(GAPS[0] * pace())));
      $("#sr-form-hint").textContent = "Lần ôn đầu tiên: " + AS.fmtDate(iso(first), true) + (first < AS.today() ? " (đã quá hạn, sẽ hiện trong mục Cần ôn)." : ".");
    } else $("#sr-form-hint").textContent = "";
  }

  function onSubmit(e) {
    e.preventDefault();
    var title = $("#sr-title").value.trim(), subject = $("#sr-subject").value.trim(), learned = $("#sr-learned").value, note = $("#sr-note").value.trim();
    var ld = AS.parseDate(learned);
    var ok = setErr("sr-title", title ? "" : "Nhập nội dung đã học.");
    ok = setErr("sr-subject", subject ? "" : "Nhập môn học.") && ok;
    var lmsg = !ld ? "Chọn ngày học." : ld > AS.today() ? "Ngày học không được ở tương lai." : AS.diffDays(ld, AS.today()) > 365 ? "Ngày học quá xa (hơn 1 năm)." : "";
    ok = setErr("sr-learned", lmsg) && ok;
    var editingItem = state.editing ? byId(state.editing) : null;
    if (editingItem && !editingItem.done) {
      var dd = AS.parseDate($("#sr-due").value);
      ok = setErr("sr-due", !dd ? "Chọn ngày ôn kế tiếp." : ld && dd <= ld ? "Ngày ôn phải sau ngày học." : "") && ok;
    }
    if (!ok) { el.querySelector('#sr-form [aria-invalid="true"]').focus(); return; }

    if (editingItem) {
      editingItem.title = title; editingItem.subject = subject; editingItem.learnedOn = learned; editingItem.note = note;
      if (!editingItem.done) editingItem.due = $("#sr-due").value;
      editingItem.updatedAt = new Date().toISOString();
      AS.save(); AS.toast("Đã lưu thay đổi.", "ok");
      var id = editingItem.id; cancelEdit(); paintAll();
      var b = $('[data-edit="' + id + '"]'); if (b) b.focus();
      return;
    }
    if (items().some(function (r) { return !r.done && r.title.toLowerCase() === title.toLowerCase() && r.subject === subject; })) {
      setErr("sr-title", "Nội dung này đã có trong lịch ôn."); $("#sr-title").focus(); return;
    }
    var r = create(title, subject, learned); r.note = note;
    items().push(r);
    AS.save();
    AS.toast("Đã thêm. Lần ôn đầu tiên: " + AS.fmtDate(r.due, true) + ".", "ok");
    $("#sr-title").value = ""; $("#sr-note").value = ""; $("#sr-title").focus();
    paintAll();
  }

  function startEdit(id) {
    var r = byId(id); if (!r) return;
    state.editing = id;
    $("#sr-title").value = r.title; $("#sr-subject").value = r.subject; $("#sr-learned").value = r.learnedOn; $("#sr-note").value = r.note || "";
    $("#sr-due-wrap").hidden = r.done;
    if (!r.done) { $("#sr-due").value = r.due; $("#sr-due").min = todayISO(); }
    $("#sr-add-h").textContent = "Sửa nội dung ôn tập";
    $("#sr-save span").textContent = "Lưu thay đổi"; $("#sr-cancel").hidden = false;
    paintForm();
    $("#sr-form").scrollIntoView({ behavior: "smooth", block: "center" });
    $("#sr-title").focus({ preventScroll: true });
  }
  function cancelEdit() {
    state.editing = null;
    $("#sr-form").reset(); $("#sr-learned").value = todayISO();
    ["sr-title", "sr-subject", "sr-learned", "sr-due"].forEach(function (i) { setErr(i, ""); });
    $("#sr-due-wrap").hidden = true;
    $("#sr-add-h").textContent = "Thêm nội dung vừa học";
    $("#sr-save span").textContent = "Thêm vào lịch ôn"; $("#sr-cancel").hidden = true;
    paintForm();
  }

  /* ---------- quick add from tasks and flashcards ---------- */
  function paintImport() {
    var tracked = {};
    items().forEach(function (r) { if (r.taskId) tracked["t" + r.taskId] = true; if (r.source === "cards" && !r.done) tracked["s" + r.subject] = true; });
    var tasks = AS.data.tasks.filter(function (t) { return t.done && !tracked["t" + t.id]; })
      .sort(function (a, b) { return String(b.completedAt).localeCompare(String(a.completedAt)); }).slice(0, 6);
    var subj = {};
    AS.data.flashcards.forEach(function (c) { subj[c.subject] = (subj[c.subject] || 0) + 1; });
    var subjList = Object.keys(subj).filter(function (s) { return !tracked["s" + s]; });

    var html = '<h3 class="sr-sub">Từ nhiệm vụ đã hoàn thành</h3>';
    html += tasks.length ? '<ul class="sr-quick">' + tasks.map(function (t) {
      return '<li><span><b>' + AS.esc(t.title) + "</b><small>" + AS.esc(t.subject) + (t.completedAt ? " · xong " + AS.fmtDate(t.completedAt.slice(0, 10)) : "") + "</small></span>" +
        '<button class="btn btn--secondary btn--sm" type="button" data-import-task="' + t.id + '" aria-label="Thêm vào lịch ôn: ' + AS.esc(t.title) + '"><i data-lucide="plus"></i>Thêm</button></li>';
    }).join("") + "</ul>" : '<p class="empty-line">Chưa có nhiệm vụ hoàn thành nào chưa được đưa vào lịch ôn. Đánh dấu hoàn thành ở trang <a href="#ke-hoach">Kế hoạch học tập</a>.</p>';
    html += '<h3 class="sr-sub">Từ bộ flashcard</h3>';
    html += subjList.length ? '<ul class="sr-quick">' + subjList.map(function (s) {
      return '<li><span><b>Flashcard: ' + AS.esc(s) + "</b><small>" + subj[s] + " thẻ · ôn bằng Active Recall</small></span>" +
        '<button class="btn btn--secondary btn--sm" type="button" data-import-subject="' + AS.esc(s) + '" aria-label="Thêm flashcard môn ' + AS.esc(s) + ' vào lịch ôn"><i data-lucide="plus"></i>Thêm</button></li>';
    }).join("") + "</ul>" : '<p class="empty-line">' + (AS.data.flashcards.length ? "Mọi môn flashcard đều đã có trong lịch ôn." : 'Chưa có flashcard. Tạo ở trang <a href="#active-recall">Active Recall</a>.') + "</p>";
    $("#sr-import").innerHTML = html;
    AS.refreshIcons();
  }

  function onImport(e) {
    var b, r;
    if ((b = e.target.closest("[data-import-task]"))) {
      var t = AS.data.tasks.filter(function (x) { return x.id === b.getAttribute("data-import-task"); })[0];
      var learned = t.completedAt ? iso(new Date(t.completedAt)) : todayISO();
      r = create(t.title, t.subject, learned, { source: "task", taskId: t.id, note: t.goal || "" });
    } else if ((b = e.target.closest("[data-import-subject]"))) {
      var s = b.getAttribute("data-import-subject");
      r = create("Flashcard: " + s, s, todayISO(), { source: "cards" });
    } else return;
    items().push(r); AS.save();
    AS.toast("Đã thêm “" + r.title + "”. Lần ôn đầu: " + AS.fmtDate(r.due, true) + ".", "ok");
    paintAll();
    var next = el.querySelector("#sr-import button"); if (next) next.focus(); else $("#sr-title").focus();
  }

  function exportCSV() {
    if (!items().length) { AS.toast("Chưa có nội dung nào trong lịch ôn.", "error"); return; }
    var rows = [["Nội dung", "Môn học", "Ngày học", "Số lần đã ôn", "Lần ôn kế tiếp", "Trạng thái", "Số lần quên", "Lịch sử (ngày: đánh giá)", "Ghi chú"]];
    var ST = { overdue: "Quá hạn", due: "Đến hạn hôm nay", upcoming: "Sắp tới", done: "Đã ôn đủ 5 lần" };
    items().forEach(function (r) {
      rows.push([r.title, r.subject, AS.fmtDate(r.learnedOn), r.stage, r.due ? AS.fmtDate(r.due) : "", ST[status(r)], r.lapses || 0,
        r.history.map(function (h) { return AS.fmtDate(h.date) + ": " + RATINGS[h.rating].label; }).join("; "), r.note || ""]);
    });
    AS.download("autostudy-lich-on-" + todayISO() + ".csv", AS.toCSV(rows), "text/csv;charset=utf-8");
    AS.toast("Đã xuất " + items().length + " mục ra tệp CSV.", "ok");
  }

  AS.modules["spaced-repetition"] = { title: "Spaced Repetition", render: render, destroy: function () { el = null; } };
  AS.spaced = { status: status, GAPS: GAPS, dueCount: function () { return items().filter(function (r) { var s = status(r); return s === "due" || s === "overdue"; }).length; } };
})();
