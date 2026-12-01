/*
 * AutoStudy AI — Pomodoro.
 * The timer runs on timestamps (endsAt), not on counting ticks, so it stays
 * correct in background tabs, across page changes inside the app and after a reload.
 * Only completed focus phases are recorded; a reset or skip records nothing.
 */
(function () {
  "use strict";
  var AS = window.AS;

  var DEFAULTS = { focus: 25, short: 5, long: 15, longEvery: 4, sound: true };
  var MODES = {
    focus: { label: "Tập trung", key: "focus" },
    short: { label: "Nghỉ ngắn", key: "short" },
    long: { label: "Nghỉ dài", key: "long" }
  };
  var LIMITS = { focus: [5, 90], short: [1, 30], long: [5, 60], longEvery: [2, 8] };

  var tick = null, el = null, audioCtx = null;

  /* =====================================================================
     State (lives in AS.data.pomodoro so it survives reloads)
     ===================================================================== */
  function P() {
    var p = AS.data.pomodoro;
    if (!p.settings) p.settings = Object.assign({}, DEFAULTS);
    Object.keys(DEFAULTS).forEach(function (k) { if (p.settings[k] === undefined) p.settings[k] = DEFAULTS[k]; });
    if (!p.current) p.current = { mode: "focus", running: false, endsAt: null, remainingMs: p.settings.focus * 60000, startedAt: null, cycle: 0, taskId: "" };
    return p;
  }
  function durationMs(mode) { return P().settings[mode] * 60000; }
  function remaining() {
    var c = P().current;
    return c.running ? Math.max(0, c.endsAt - Date.now()) : c.remainingMs;
  }
  function fmt(ms) {
    var s = Math.ceil(ms / 1000), m = Math.floor(s / 60);
    return AS.pad(m) + ":" + AS.pad(s % 60);
  }

  /* =====================================================================
     Engine
     ===================================================================== */
  function start() {
    var c = P().current;
    if (c.running) return;
    unlockAudio();
    if (c.remainingMs <= 0) c.remainingMs = durationMs(c.mode);
    c.running = true;
    c.endsAt = Date.now() + c.remainingMs;
    if (!c.startedAt) { c.startedAt = new Date().toISOString(); c.phaseMs = c.remainingMs; }
    AS.save();
    run();
    announce(MODES[c.mode].label + " bắt đầu: " + fmt(c.remainingMs) + ".");
    paint();
  }
  function pause() {
    var c = P().current;
    if (!c.running) return;
    c.remainingMs = Math.max(0, c.endsAt - Date.now());
    c.running = false; c.endsAt = null;
    AS.save();
    stopTick();
    announce("Đã tạm dừng, còn " + fmt(c.remainingMs) + ".");
    paint();
  }
  function reset() {
    var c = P().current;
    c.running = false; c.endsAt = null; c.startedAt = null;
    c.remainingMs = durationMs(c.mode);
    AS.save();
    stopTick();
    announce("Đã đặt lại " + MODES[c.mode].label.toLowerCase() + " về " + fmt(c.remainingMs) + ".");
    paint();
  }
  function setMode(mode, quiet) {
    var c = P().current;
    c.mode = mode; c.running = false; c.endsAt = null; c.startedAt = null;
    c.remainingMs = durationMs(mode);
    AS.save();
    stopTick();
    if (!quiet) announce("Chuyển sang " + MODES[mode].label.toLowerCase() + " " + P().settings[mode] + " phút.");
    paint();
  }
  function nextModeAfterFocus() {
    return P().current.cycle >= P().settings.longEvery ? "long" : "short";
  }
  function skip() {
    var c = P().current;
    if (c.mode === "focus") setMode(nextModeAfterFocus(), true);
    else { if (c.mode === "long") c.cycle = 0; setMode("focus", true); }
    announce("Đã bỏ qua. Tiếp theo: " + MODES[P().current.mode].label.toLowerCase() + ". Phiên bị bỏ qua không được ghi lại.");
  }

  function complete(endedAtMs) {
    var p = P(), c = p.current, finished = c.mode;
    var msg;
    if (finished === "focus") {
      var task = c.taskId ? AS.data.tasks.filter(function (t) { return t.id === c.taskId; })[0] : null;
      p.sessions.push({
        // the length this phase actually had when it started (settings may have changed since)
        id: AS.uid("p"), type: "focus", minutes: Math.round((c.phaseMs || durationMs("focus")) / 60000),
        startedAt: c.startedAt, endedAt: new Date(endedAtMs || Date.now()).toISOString(),
        taskId: task ? task.id : "", subject: task ? task.subject : "", taskTitle: task ? task.title : ""
      });
      c.cycle += 1;
      var next = nextModeAfterFocus();
      msg = next === "long"
        ? "Xong phiên tập trung thứ " + c.cycle + ". Bạn đã hoàn thành " + c.cycle + " phiên liên tiếp: đề xuất nghỉ dài " + p.settings.long + " phút."
        : "Xong phiên tập trung. Nghỉ ngắn " + p.settings.short + " phút: đứng dậy, uống nước, rời màn hình.";
      c.mode = next;
    } else {
      if (finished === "long") c.cycle = 0;
      msg = "Hết giờ nghỉ. Sẵn sàng cho phiên tập trung tiếp theo.";
      c.mode = "focus";
    }
    c.running = false; c.endsAt = null; c.startedAt = null;
    c.remainingMs = durationMs(c.mode);
    AS.save();
    stopTick();
    beep(finished === "focus" ? 3 : 2);
    AS.toast(msg, "ok");
    announce(msg);
    if (el && el.root && el.root.isConnected) { paintStats(); paintHistory(); paintTaskHint(); }
    paint();
  }

  function run() {
    stopTick();
    tick = setInterval(function () {
      var c = P().current;
      if (!c.running) { stopTick(); return; }
      if (Date.now() >= c.endsAt) { complete(c.endsAt); return; }
      paint();
    }, 250);
  }
  function stopTick() { if (tick) { clearInterval(tick); tick = null; } }

  /* sound: short beeps, created after a user gesture so browsers allow it */
  function unlockAudio() {
    if (audioCtx || !P().settings.sound) return;
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; }
  }
  function beep(times) {
    if (!P().settings.sound || !audioCtx) return;
    try {
      if (audioCtx.state === "suspended") audioCtx.resume();
      for (var i = 0; i < times; i++) {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain(), t0 = audioCtx.currentTime + i * 0.35;
        o.type = "sine"; o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.25, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(t0); o.stop(t0 + 0.3);
      }
    } catch (e) { /* sound is optional */ }
  }

  /* =====================================================================
     Shared painting: topbar chip + tab title (on every page) and the page itself
     ===================================================================== */
  var titled = false;
  function routeTitle() {
    var id = (location.hash || "").replace(/^#/, "").split("?")[0] || "tong-quan";
    var r = (AS.ROUTES || []).filter(function (x) { return x.id === id; })[0];
    return r ? r.label : "AutoStudy AI";
  }
  function paint() {
    var c = P().current, rem = remaining();
    var chip = document.getElementById("timer-chip");
    var onPage = !!(el && el.root && el.root.isConnected);
    if (chip) {
      var show = c.running || (c.startedAt && rem > 0);
      chip.hidden = !show || onPage;
      if (show) {
        chip.querySelector(".tc-time").textContent = fmt(rem);
        chip.querySelector(".tc-mode").textContent = MODES[c.mode].label + (c.running ? "" : " · tạm dừng");
        chip.classList.toggle("is-break", c.mode !== "focus");
      }
    }
    if (c.running) {
      titled = true;
      document.title = fmt(rem) + " · " + MODES[c.mode].label + " – AutoStudy AI";
    } else if (titled) {
      titled = false;
      document.title = routeTitle() + " – AutoStudy AI";
    }
    if (onPage) paintPage(rem);
  }

  function announce(msg) {
    var live = el && el.root && el.root.isConnected ? el.root.querySelector("#pm-live") : null;
    if (live) live.textContent = msg;
  }

  /* =====================================================================
     Page
     ===================================================================== */
  var START = 150, SWEEP = 240;
  function pt(r, deg) { var a = deg * Math.PI / 180; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]; }

  function dialSVG() {
    var s = pt(84, START), e = pt(84, START + SWEEP), arc = "M" + s[0] + " " + s[1] + " A84 84 0 1 1 " + e[0] + " " + e[1];
    var ticks = "";
    for (var i = 0; i <= 20; i++) {
      var deg = START + SWEEP * i / 20, maj = i % 5 === 0, a1 = pt(maj ? 62 : 67, deg), a2 = pt(72, deg);
      ticks += '<line class="pm-tick' + (maj ? " major" : "") + '" x1="' + a1[0].toFixed(2) + '" y1="' + a1[1].toFixed(2) + '" x2="' + a2[0].toFixed(2) + '" y2="' + a2[1].toFixed(2) + '"/>';
    }
    return '<svg viewBox="0 0 200 196" class="pm-dial" aria-hidden="true">' +
      '<path class="pm-track" d="' + arc + '"/>' +
      '<path class="pm-val" id="pm-arc" d="' + arc + '" pathLength="100" stroke-dasharray="0 100"/>' + ticks +
      '<line class="pm-needle" id="pm-needle" x1="100" y1="100" x2="158" y2="100" style="transform:rotate(' + START + 'deg)"/>' +
      '<circle class="pm-hub" cx="100" cy="100" r="6"/>' +
      '<text class="pm-time" id="pm-time" x="100" y="172" text-anchor="middle">25:00</text>' +
      '<text class="pm-mode" id="pm-mode" x="100" y="192" text-anchor="middle">TẬP TRUNG</text></svg>';
  }

  function render(container) {
    var p = P();
    // ?task=<id> from the planner preselects a task
    var q = /[?&]task=([^&]+)/.exec(location.hash);
    if (q && !p.current.running) {
      var tid = decodeURIComponent(q[1]);
      if (AS.data.tasks.some(function (t) { return t.id === tid && !t.done; })) { p.current.taskId = tid; AS.save(); }
    }

    container.innerHTML =
      '<div class="page pomo-page">' +
      '<header class="page-head"><div><p class="eyebrow">Quản lý thời gian</p>' +
      '<h1 class="page-title" tabindex="-1">Pomodoro</h1>' +
      '<p class="page-sub">Học tập trung ' + p.settings.focus + " phút, nghỉ ngắn " + p.settings.short + " phút; sau mỗi " + p.settings.longEvery + " phiên, nghỉ dài " + p.settings.long + " phút. Chỉ những phiên tập trung chạy hết giờ mới được ghi lại.</p></div></header>" +

      '<div class="pm-grid">' +
      '<section class="panel pm-timer" aria-labelledby="pm-h">' +
      '<h2 id="pm-h" class="sr-only">Đồng hồ</h2>' +
      '<div class="seg-ctl pm-modes" role="group" aria-label="Chế độ">' +
      '<button type="button" data-mode="focus">Tập trung</button><button type="button" data-mode="short">Nghỉ ngắn</button><button type="button" data-mode="long">Nghỉ dài</button></div>' +
      '<div class="pm-dial-wrap" role="timer" aria-labelledby="pm-dial-label"><span class="sr-only" id="pm-dial-label"></span>' + dialSVG() + "</div>" +
      '<div class="pm-cycle" id="pm-cycle" aria-hidden="true"></div>' +
      '<p class="pm-cycle-text" id="pm-cycle-text"></p>' +
      '<div class="pm-controls">' +
      '<button class="btn btn--primary pm-main" type="button" id="pm-main"></button>' +
      '<button class="btn btn--secondary" type="button" id="pm-reset"><i data-lucide="rotate-ccw"></i>Đặt lại</button>' +
      '<button class="btn btn--secondary" type="button" id="pm-skip"><i data-lucide="skip-forward"></i>Bỏ qua</button>' +
      "</div>" +
      '<div class="field pm-task"><label for="pm-task">Đang học nhiệm vụ</label><select id="pm-task"></select>' +
      '<p class="hint" id="pm-task-hint"></p></div>' +
      '<p class="pm-live" id="pm-live" role="status" aria-live="polite"></p>' +
      "</section>" +

      '<div class="pm-side">' +
      '<section class="panel" aria-labelledby="pm-stats-h"><div class="panel-head"><h2 id="pm-stats-h">Thời gian tập trung</h2></div>' +
      '<dl class="pm-stats" id="pm-stats"></dl></section>' +

      '<section class="panel" aria-labelledby="pm-set-h"><div class="panel-head"><h2 id="pm-set-h">Tùy chỉnh</h2></div>' +
      '<form id="pm-form" novalidate><div class="pm-set-grid">' +
      numField("pm-focus", "Tập trung (phút)", "focus") +
      numField("pm-short", "Nghỉ ngắn (phút)", "short") +
      numField("pm-long", "Nghỉ dài (phút)", "long") +
      numField("pm-every", "Nghỉ dài sau (phiên)", "longEvery") +
      "</div>" +
      '<label class="check"><input type="checkbox" id="pm-sound"> Phát âm báo khi hết giờ</label>' +
      '<div class="form-actions"><button class="btn btn--primary btn--sm" type="submit">Lưu tùy chỉnh</button>' +
      '<button class="btn btn--quiet" type="button" id="pm-defaults">Về mặc định 25 / 5 / 15</button></div>' +
      '<p class="hint" id="pm-set-note"></p></form></section>' +
      "</div></div>" +

      '<div class="pm-bottom">' +
      '<section class="panel" aria-labelledby="pm-hist-h"><div class="panel-head"><h2 id="pm-hist-h">Phiên gần đây</h2>' +
      '<button class="btn btn--quiet txt-danger" type="button" id="pm-clear"><i data-lucide="trash-2"></i>Xóa lịch sử</button></div>' +
      '<div id="pm-history"></div></section>' +

      '<section class="panel pm-guide" aria-labelledby="pm-guide-h"><div class="panel-head"><h2 id="pm-guide-h">Cách dùng hiệu quả</h2></div><ol>' +
      "<li><b>Chọn một việc duy nhất</b> trước khi bấm Bắt đầu, ví dụ một nhiệm vụ trong Kế hoạch học tập.</li>" +
      "<li><b>Tắt thông báo điện thoại</b>, để điện thoại ngoài tầm tay trong 25 phút.</li>" +
      "<li><b>Bị xao nhãng?</b> Ghi nhanh việc đó ra giấy rồi quay lại; xử lý trong giờ nghỉ.</li>" +
      "<li><b>Giờ nghỉ là nghỉ thật:</b> đứng dậy, uống nước, không lướt mạng xã hội.</li>" +
      "<li><b>Đang trì hoãn?</b> Cam kết chỉ một phiên. Bắt đầu thường là phần khó nhất.</li>" +
      '</ol><p class="hint">Sau phiên học, dùng Active Recall để tự kiểm tra lại điều vừa học.</p></section>' +
      "</div></div>";

    el = { root: container };
    function $(s) { return container.querySelector(s); }
    el.$ = $;

    Array.prototype.forEach.call(container.querySelectorAll("[data-mode]"), function (b) {
      b.addEventListener("click", function () {
        if (P().current.mode === b.getAttribute("data-mode")) return;
        setMode(b.getAttribute("data-mode"));
      });
    });
    $("#pm-main").addEventListener("click", function () { if (P().current.running) pause(); else start(); });
    $("#pm-reset").addEventListener("click", reset);
    $("#pm-skip").addEventListener("click", skip);
    $("#pm-task").addEventListener("change", function (e) {
      P().current.taskId = e.target.value; AS.save(); paintTaskHint();
      AS.toast(e.target.value ? "Phiên tập trung sẽ được ghi cho nhiệm vụ đã chọn." : "Phiên tập trung sẽ không gắn với nhiệm vụ nào.");
    });
    $("#pm-form").addEventListener("submit", onSaveSettings);
    $("#pm-defaults").addEventListener("click", function () {
      $("#pm-focus").value = DEFAULTS.focus; $("#pm-short").value = DEFAULTS.short; $("#pm-long").value = DEFAULTS.long; $("#pm-every").value = DEFAULTS.longEvery;
      $("#pm-form").requestSubmit ? $("#pm-form").requestSubmit() : onSaveSettings({ preventDefault: function () {}, target: $("#pm-form") });
    });
    $("#pm-clear").addEventListener("click", function () {
      if (!P().sessions.length) { AS.toast("Chưa có phiên nào để xóa."); return; }
      AS.confirm({ title: "Xóa lịch sử Pomodoro?", message: "Toàn bộ " + P().sessions.length + " phiên đã ghi sẽ bị xóa, thời gian tập trung trên trang Tổng quan về 0. Không thể hoàn tác.", ok: "Xóa lịch sử", danger: true })
        .then(function (yes) { if (!yes) return; P().sessions = []; AS.save(); AS.toast("Đã xóa lịch sử Pomodoro."); paintStats(); paintHistory(); });
    });
    $("#pm-history").addEventListener("click", function (e) {
      var b = e.target.closest("[data-del-session]"); if (!b) return;
      var id = b.getAttribute("data-del-session");
      P().sessions = P().sessions.filter(function (s) { return s.id !== id; });
      AS.save(); AS.toast("Đã xóa một phiên khỏi lịch sử."); paintStats(); paintHistory();
      var next = $("[data-del-session]"); (next || $("#pm-clear")).focus();
    });

    fillSettings();
    fillTasks();
    paintStats();
    paintHistory();
    paint();
    AS.refreshIcons();
  }

  function numField(id, label, key) {
    var lim = LIMITS[key];
    return '<div class="field"><label for="' + id + '">' + label + "</label>" +
      '<input id="' + id + '" type="number" inputmode="numeric" min="' + lim[0] + '" max="' + lim[1] + '" step="1" required>' +
      '<p class="field-error" id="' + id + '-err" hidden></p></div>';
  }

  function fillSettings() {
    var s = P().settings, $ = el.$;
    $("#pm-focus").value = s.focus; $("#pm-short").value = s.short; $("#pm-long").value = s.long; $("#pm-every").value = s.longEvery;
    $("#pm-sound").checked = !!s.sound;
  }

  function onSaveSettings(e) {
    e.preventDefault();
    var $ = el.$, ok = true, vals = {};
    [["pm-focus", "focus"], ["pm-short", "short"], ["pm-long", "long"], ["pm-every", "longEvery"]].forEach(function (pair) {
      var input = $("#" + pair[0]), err = $("#" + pair[0] + "-err"), lim = LIMITS[pair[1]];
      var v = Number(input.value);
      var msg = "";
      if (input.value === "" || !Number.isInteger(v)) msg = "Nhập số nguyên.";
      else if (v < lim[0] || v > lim[1]) msg = "Trong khoảng " + lim[0] + "–" + lim[1] + ".";
      err.textContent = msg; err.hidden = !msg;
      if (msg) { input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", pair[0] + "-err"); ok = false; }
      else { input.removeAttribute("aria-invalid"); input.removeAttribute("aria-describedby"); vals[pair[1]] = v; }
    });
    if (!ok) { var f = el.root.querySelector('#pm-form [aria-invalid="true"]'); if (f) f.focus(); AS.toast("Kiểm tra lại các ô được đánh dấu.", "error"); return; }
    if (vals.short >= vals.focus) {
      var se = $("#pm-short-err"); se.textContent = "Giờ nghỉ ngắn nên ngắn hơn giờ tập trung."; se.hidden = false;
      $("#pm-short").setAttribute("aria-invalid", "true"); $("#pm-short").focus(); return;
    }
    var p = P();
    Object.assign(p.settings, vals, { sound: $("#pm-sound").checked });
    var c = p.current, note = "";
    if (!c.running && !c.startedAt) c.remainingMs = durationMs(c.mode);
    else note = "Phiên đang chạy giữ nguyên thời lượng; tùy chỉnh mới áp dụng từ phiên sau.";
    AS.save();
    $("#pm-set-note").textContent = note;
    AS.toast("Đã lưu: tập trung " + vals.focus + ", nghỉ ngắn " + vals.short + ", nghỉ dài " + vals.long + " phút, nghỉ dài sau " + vals.longEvery + " phiên.", "ok");
    el.root.querySelector(".page-sub").textContent = "Học tập trung " + vals.focus + " phút, nghỉ ngắn " + vals.short + " phút; sau mỗi " + vals.longEvery + " phiên, nghỉ dài " + vals.long + " phút. Chỉ những phiên tập trung chạy hết giờ mới được ghi lại.";
    paint();
  }

  function fillTasks() {
    var c = P().current, sel = el.$("#pm-task");
    var open = AS.data.tasks.filter(function (t) { return !t.done; })
      .sort(function (a, b) { return String(a.due).localeCompare(String(b.due)); });
    if (c.taskId && !open.some(function (t) { return t.id === c.taskId; })) c.taskId = "";
    sel.innerHTML = '<option value="">Không gắn nhiệm vụ</option>' + open.map(function (t) {
      return '<option value="' + t.id + '"' + (t.id === c.taskId ? " selected" : "") + ">" + AS.esc(t.subject + " – " + t.title) + " (hạn " + AS.fmtDate(t.due) + ")</option>";
    }).join("");
    paintTaskHint();
  }
  function paintTaskHint() {
    var c = P().current, hint = el.$("#pm-task-hint");
    var open = AS.data.tasks.filter(function (t) { return !t.done; }).length;
    if (!open) { hint.innerHTML = 'Chưa có nhiệm vụ đang mở. <a href="#ke-hoach">Thêm nhiệm vụ</a> để biết mỗi phiên dành cho việc gì.'; return; }
    if (!c.taskId) { hint.textContent = "Gắn nhiệm vụ để trang Tiến độ biết bạn đã học môn nào bao lâu."; return; }
    var mins = P().sessions.filter(function (s) { return s.taskId === c.taskId; }).reduce(function (a, s) { return a + s.minutes; }, 0);
    var t = AS.data.tasks.filter(function (x) { return x.id === c.taskId; })[0];
    hint.textContent = "Đã tập trung " + AS.fmtMinutes(mins) + (t && t.estimate ? " / dự kiến " + AS.fmtMinutes(t.estimate) : "") + " cho nhiệm vụ này.";
  }

  function paintPage(rem) {
    var c = P().current, $ = el.$;
    var total = c.startedAt && c.phaseMs ? c.phaseMs : durationMs(c.mode); // settings may change mid-phase
    var elapsed = total ? 1 - rem / total : 0;
    var arc = $("#pm-arc");
    arc.setAttribute("stroke-dasharray", (elapsed * 100).toFixed(2) + " 100");
    arc.style.opacity = elapsed > 0.001 ? "1" : "0";
    arc.classList.toggle("is-break", c.mode !== "focus");
    $("#pm-needle").style.transform = "rotate(" + (START + SWEEP * elapsed) + "deg)";
    $("#pm-time").textContent = fmt(rem);
    $("#pm-mode").textContent = (MODES[c.mode].label + (c.running ? "" : c.startedAt ? " · TẠM DỪNG" : "")).toUpperCase();
    $("#pm-dial-label").textContent = MODES[c.mode].label + ", còn " + fmt(rem) + (c.running ? "" : c.startedAt ? ", đang tạm dừng" : ", chưa bắt đầu");

    Array.prototype.forEach.call(el.root.querySelectorAll("[data-mode]"), function (b) {
      var m = b.getAttribute("data-mode");
      b.setAttribute("aria-pressed", String(m === c.mode));
      b.disabled = c.running && m !== c.mode;
    });
    var main = $("#pm-main");
    var label = c.running ? "Tạm dừng" : c.startedAt ? "Tiếp tục" : "Bắt đầu";
    var icon = c.running ? "pause" : "play";
    if (main.getAttribute("data-state") !== label) {
      main.setAttribute("data-state", label);
      main.innerHTML = '<i data-lucide="' + icon + '"></i>' + label;
      AS.refreshIcons();
    }
    var skipBtn = $("#pm-skip");
    if (skipBtn.getAttribute("data-mode-for") !== c.mode) {
      skipBtn.setAttribute("data-mode-for", c.mode);
      skipBtn.innerHTML = '<i data-lucide="skip-forward"></i>' + (c.mode === "focus" ? "Bỏ qua, sang nghỉ" : "Bỏ qua giờ nghỉ");
      AS.refreshIcons();
    }

    var every = P().settings.longEvery, dots = "";
    for (var i = 1; i <= every; i++) dots += '<span class="' + (i <= c.cycle ? "on" : "") + (i === c.cycle + 1 && c.mode === "focus" ? " now" : "") + '"></span>';
    $("#pm-cycle").innerHTML = dots;
    $("#pm-cycle-text").textContent = c.mode === "long" ? "Nghỉ dài: bạn đã xong " + c.cycle + " phiên liên tiếp."
      : c.mode === "short" ? "Đã xong " + c.cycle + "/" + every + " phiên trước nghỉ dài."
      : "Phiên " + Math.min(c.cycle + 1, every) + "/" + every + " trước nghỉ dài.";
    $("#pm-task").disabled = c.running;
  }

  function paintStats() {
    var sessions = P().sessions.filter(function (s) { return s.type === "focus"; });
    var today = AS.toISODate(AS.today()), ws = AS.startOfWeek(AS.today());
    function sum(list) { return list.reduce(function (a, s) { return a + (Number(s.minutes) || 0); }, 0); }
    var td = sessions.filter(function (s) { return AS.toISODate(new Date(s.endedAt)) === today; });
    var wk = sessions.filter(function (s) { return new Date(s.endedAt) >= ws; });
    el.$("#pm-stats").innerHTML =
      statItem("Hôm nay", td.length, sum(td)) + statItem("Tuần này", wk.length, sum(wk)) + statItem("Tổng cộng", sessions.length, sum(sessions));
  }
  function statItem(label, n, mins) {
    return '<div><dt>' + label + '</dt><dd><span class="mono">' + n + "</span> phiên<small>" + AS.fmtMinutes(mins) + "</small></dd></div>";
  }

  function paintHistory() {
    var list = P().sessions.slice().sort(function (a, b) { return String(b.endedAt).localeCompare(String(a.endedAt)); }).slice(0, 10);
    if (!list.length) {
      el.$("#pm-history").innerHTML = '<p class="empty-line">Chưa có phiên tập trung nào được ghi lại. Bấm <strong>Bắt đầu</strong> để học phiên đầu tiên.</p>';
      return;
    }
    el.$("#pm-history").innerHTML = '<table class="data-table pm-table"><caption class="sr-only">10 phiên tập trung gần nhất</caption>' +
      '<thead><tr><th scope="col">Kết thúc</th><th scope="col">Nhiệm vụ</th><th scope="col">Phút</th><th scope="col"><span class="sr-only">Thao tác</span></th></tr></thead><tbody>' +
      list.map(function (s) {
        var d = new Date(s.endedAt);
        return "<tr><td class=\"mono\">" + AS.pad(d.getHours()) + ":" + AS.pad(d.getMinutes()) + " " + AS.pad(d.getDate()) + "/" + AS.pad(d.getMonth() + 1) + "</td>" +
          "<td>" + (s.taskTitle ? AS.esc(s.taskTitle) + '<small class="pm-sub">' + AS.esc(s.subject) + "</small>" : '<span class="pm-sub">Không gắn nhiệm vụ</span>') + "</td>" +
          '<td class="mono">' + s.minutes + "</td>" +
          '<td><button class="icon-btn icon-btn--danger" type="button" data-del-session="' + s.id + '" aria-label="Xóa phiên kết thúc lúc ' + AS.pad(d.getHours()) + ":" + AS.pad(d.getMinutes()) + '"><i data-lucide="x"></i></button></td></tr>';
      }).join("") + "</tbody></table>";
    AS.refreshIcons();
  }

  /* =====================================================================
     Boot: resume a timer that was running before a reload / page change
     ===================================================================== */
  function boot() {
    var c = P().current;
    if (c.running) {
      if (Date.now() >= c.endsAt) complete(c.endsAt);
      else run();
    }
    paint();
  }
  // other modules (planner, dashboard) re-render after data changes; keep chip fresh on route changes
  window.addEventListener("hashchange", function () { setTimeout(paint, 0); });
  document.addEventListener("DOMContentLoaded", boot);

  AS.modules["pomodoro"] = {
    title: "Pomodoro",
    render: render,
    destroy: function () { el = null; setTimeout(paint, 0); } // timer keeps running; only the page goes away
  };
  AS.pomodoro = { start: start, pause: pause, reset: reset, remaining: remaining, state: function () { return P().current; } };
})();
