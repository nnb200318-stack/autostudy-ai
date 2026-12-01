/*
 * AutoStudy AI — shared data store and UI helpers.
 * All personal data lives in this browser's LocalStorage under one key.
 * It does not sync between devices; use Export / Import to back it up.
 */
(function () {
  "use strict";

  var KEY = "autostudy.v1";
  var listeners = [];

  function emptyData() {
    return {
      version: 1,
      tasks: [],
      // weekly free time, Monday = 0 … Sunday = 6, each a list of {start:"HH:MM", end:"HH:MM"}
      availability: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] },
      schedule: [],          // generated blocks {id, taskId, date:"YYYY-MM-DD", start, end}
      scheduleMeta: null,    // {generatedAt, unplaced:[{taskId, minutes}]}
      pomodoro: { sessions: [] },
      flashcards: [],
      reviews: [],
      quizHistory: [],
      progressLog: [],
      feedback: []
    };
  }

  /* ---------- storage ---------- */
  var storageOk = true;
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { storageOk = false; }
    var base = emptyData();
    if (!raw) return base;
    try {
      var parsed = JSON.parse(raw);
      return normalize(parsed);
    } catch (e) {
      console.warn("AutoStudy: dữ liệu lưu bị lỗi, dùng dữ liệu trống.", e);
      return base;
    }
  }

  function normalize(d) {
    var base = emptyData();
    if (!d || typeof d !== "object") return base;
    Object.keys(base).forEach(function (k) {
      if (d[k] === undefined || d[k] === null) return;
      if (Array.isArray(base[k]) && !Array.isArray(d[k])) return;
      base[k] = d[k];
    });
    // keep any extra keys modules add later (tasksUpdatedAt, reviewSettings, …)
    Object.keys(d).forEach(function (k) { if (!(k in base)) base[k] = d[k]; });
    for (var i = 0; i < 7; i++) if (!Array.isArray(base.availability[i])) base.availability[i] = [];
    if (!base.pomodoro || !Array.isArray(base.pomodoro.sessions)) base.pomodoro = { sessions: [] };
    base.tasks = base.tasks.filter(function (t) { return t && typeof t === "object" && t.id; });
    return base;
  }

  var data = load();

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      storageOk = true;
    } catch (e) {
      storageOk = false;
      toast("Không lưu được dữ liệu: trình duyệt đang chặn bộ nhớ (chế độ ẩn danh hoặc đầy bộ nhớ).", "error");
      return false;
    }
    listeners.forEach(function (fn) { try { fn(data); } catch (e) { console.error(e); } });
    return true;
  }

  function onChange(fn) { listeners.push(fn); }

  /* ---------- ids, dates, text ---------- */
  function uid(prefix) {
    return (prefix || "id") + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function toISODate(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  // "YYYY-MM-DD" → local Date at 00:00 (never UTC, so dates don't shift by time zone)
  function parseDate(s) {
    if (s instanceof Date) return new Date(s.getFullYear(), s.getMonth(), s.getDate());
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ""));
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return isNaN(d) ? null : d;
  }
  function today() { return parseDate(new Date()); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function diffDays(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }
  function weekday(d) { return (d.getDay() + 6) % 7; } // Monday = 0
  function startOfWeek(d) { var x = parseDate(d); return addDays(x, -weekday(x)); }
  function toMin(hhmm) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ""));
    if (!m) return NaN;
    var h = +m[1], mi = +m[2];
    if (h > 24 || mi > 59 || (h === 24 && mi > 0)) return NaN;
    return h * 60 + mi;
  }
  function fromMin(n) { return pad(Math.floor(n / 60)) + ":" + pad(n % 60); }
  var DAY_SHORT = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
  var DAY_LONG = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"];
  function fmtDate(s, withDay) {
    var d = parseDate(s); if (!d) return "";
    var out = pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear();
    return withDay ? DAY_LONG[weekday(d)] + ", " + out : out;
  }
  function fmtMinutes(m) {
    m = Math.round(m || 0);
    if (m < 60) return m + " phút";
    var h = Math.floor(m / 60), r = m % 60;
    return h + " giờ" + (r ? " " + r + " phút" : "");
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- task helpers ---------- */
  var PRIORITY = {
    high: { label: "Cao", rank: 0 },
    medium: { label: "Vừa", rank: 1 },
    low: { label: "Thấp", rank: 2 }
  };
  function taskState(t) {
    if (t.done) return "done";
    var due = parseDate(t.due);
    if (due && due < today()) return "overdue";
    return "todo";
  }
  var STATE_LABEL = { done: "Đã xong", todo: "Chưa xong", overdue: "Quá hạn" };

  function scheduledMinutes(taskId) {
    return data.schedule.reduce(function (s, b) {
      return b.taskId === taskId ? s + (toMin(b.end) - toMin(b.start)) : s;
    }, 0);
  }

  /* ---------- toast ---------- */
  var toastEl, toastTimer;
  function toast(msg, kind) {
    if (!toastEl) {
      toastEl = document.getElementById("toast");
      if (!toastEl) return;
    }
    toastEl.textContent = msg;
    toastEl.className = "toast show" + (kind ? " toast--" + kind : "");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.className = "toast"; }, kind === "error" ? 5000 : 3000);
  }

  /* ---------- dialogs (native <dialog>) ---------- */
  function confirmDialog(opts) {
    return new Promise(function (resolve) {
      var dlg = document.createElement("dialog");
      dlg.className = "dialog";
      dlg.innerHTML =
        '<form method="dialog">' +
        "<h2>" + esc(opts.title || "Xác nhận") + "</h2>" +
        "<p>" + esc(opts.message || "") + "</p>" +
        '<div class="dialog-actions">' +
        '<button class="btn btn--secondary" value="cancel">' + esc(opts.cancel || "Hủy") + "</button>" +
        '<button class="btn ' + (opts.danger ? "btn--danger" : "btn--primary") + '" value="ok">' + esc(opts.ok || "Đồng ý") + "</button>" +
        "</div></form>";
      document.body.appendChild(dlg);
      dlg.addEventListener("close", function () {
        resolve(dlg.returnValue === "ok");
        dlg.remove();
      });
      dlg.showModal();
      var cancelBtn = dlg.querySelector('[value="cancel"]');
      if (cancelBtn) cancelBtn.focus();
    });
  }

  /* ---------- clipboard, files ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? resolve() : reject(new Error("copy failed")); } catch (e) { reject(e); }
      ta.remove();
    });
  }
  function download(filename, content, type) {
    var blob = new Blob([content], { type: type || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function toCSV(rows) {
    // UTF-8 BOM so Excel / Google Sheets read Vietnamese correctly
    return "﻿" + rows.map(function (r) {
      return r.map(function (v) {
        var s = String(v == null ? "" : v);
        // neutralise spreadsheet formulas
        if (/^[=+\-@]/.test(s)) s = "'" + s;
        return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(",");
    }).join("\r\n");
  }

  /* ---------- backup ---------- */
  function exportJSON() {
    var payload = JSON.stringify({ app: "AutoStudy AI", exportedAt: new Date().toISOString(), data: data }, null, 2);
    download("autostudy-sao-luu-" + toISODate(new Date()) + ".json", payload, "application/json");
  }
  function importJSON(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error("Chưa chọn tệp."));
      if (file.size > 5 * 1024 * 1024) return reject(new Error("Tệp quá lớn (giới hạn 5 MB)."));
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(reader.result);
          var incoming = parsed && parsed.app === "AutoStudy AI" ? parsed.data : parsed;
          if (!incoming || typeof incoming !== "object" || !Array.isArray(incoming.tasks)) {
            throw new Error("Tệp không phải bản sao lưu AutoStudy AI.");
          }
          data = normalize(incoming);
          save();
          resolve(data);
        } catch (e) { reject(e instanceof SyntaxError ? new Error("Tệp JSON bị lỗi, không đọc được.") : e); }
      };
      reader.onerror = function () { reject(new Error("Không đọc được tệp.")); };
      reader.readAsText(file);
    });
  }
  function resetAll() { data = emptyData(); save(); }

  /* ---------- tutor prompt + link ---------- */
  function gptUrl() {
    var u = (window.AUTOSTUDY_CONFIG || {}).gptUrl;
    return typeof u === "string" && /^https:\/\/\S+$/i.test(u.trim()) ? u.trim() : "";
  }

  window.AS = {
    get data() { return data; },
    save: save, onChange: onChange, storageOk: function () { return storageOk; },
    uid: uid, pad: pad, toISODate: toISODate, parseDate: parseDate, today: today, addDays: addDays,
    diffDays: diffDays, weekday: weekday, startOfWeek: startOfWeek, toMin: toMin, fromMin: fromMin,
    DAY_SHORT: DAY_SHORT, DAY_LONG: DAY_LONG, fmtDate: fmtDate, fmtMinutes: fmtMinutes, esc: esc,
    PRIORITY: PRIORITY, taskState: taskState, STATE_LABEL: STATE_LABEL, scheduledMinutes: scheduledMinutes,
    toast: toast, confirm: confirmDialog, copyText: copyText, download: download, toCSV: toCSV,
    exportJSON: exportJSON, importJSON: importJSON, resetAll: resetAll, gptUrl: gptUrl,
    modules: {}
  };
})();
