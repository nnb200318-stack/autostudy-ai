/*
 * AutoStudy AI — Socratic.
 * Website chỉ đưa ra câu hỏi gợi mở đã biên soạn sẵn và lưu câu trả lời của sinh viên.
 * Không có câu trả lời giả lập của AI. Để trao đổi tiếp, sinh viên sao chép prompt và mở Gia sư AI thật.
 */
(function () {
  "use strict";
  var AS = window.AS;
  var TOPICS = window.AUTOSTUDY_SOCRATIC_TOPICS || [];
  var CHAINS = window.AUTOSTUDY_SOCRATIC || [];
  var MIN_LEN = 10;

  var ui = { topic: TOPICS[0] ? TOPICS[0].id : "" };
  var el = null;

  function $(s) { return el.querySelector(s); }
  function S() {
    if (!AS.data.socratic || typeof AS.data.socratic !== "object") AS.data.socratic = { sessions: [], draft: null };
    if (!Array.isArray(AS.data.socratic.sessions)) AS.data.socratic.sessions = [];
    return AS.data.socratic;
  }
  function chain(id) { return CHAINS.filter(function (c) { return c.id === id; })[0]; }
  function topic(id) { return TOPICS.filter(function (t) { return t.id === id; })[0] || { label: "" }; }
  function lastDone(id) {
    return S().sessions.filter(function (s) { return s.chainId === id; }).sort(function (a, b) { return String(b.finishedAt).localeCompare(String(a.finishedAt)); })[0];
  }

  /* =====================================================================
     Layout
     ===================================================================== */
  function render(container) {
    el = container;
    container.innerHTML =
      '<div class="page soc-page">' +
      '<header class="page-head"><div><p class="eyebrow">Phương pháp học</p>' +
      '<h1 class="page-title" tabindex="-1">Socratic</h1>' +
      '<p class="page-sub">Không có đáp án ngay. Mỗi câu hỏi gợi mở dẫn bạn tự suy luận từng bước; bạn viết câu trả lời của mình, rồi mới so với ý chính tham khảo. Muốn đi sâu hơn, tiếp tục với Gia sư AI.</p></div></header>' +
      '<div id="soc-main"></div>' +
      '<div class="soc-bottom">' +
      '<section class="panel" aria-labelledby="soc-own-h"><div class="panel-head"><h2 id="soc-own-h">Câu hỏi của riêng bạn</h2></div>' +
      '<p class="panel-sub">Có phần nào bạn chưa hiểu? Website tạo sẵn prompt để Gia sư AI hỏi gợi mở từng bước thay vì đưa đáp án.</p>' +
      '<form id="soc-own" novalidate>' +
      '<div class="field"><label for="soc-own-q">Điều bạn muốn hiểu</label><textarea id="soc-own-q" rows="2" maxlength="300" placeholder="VD: Vì sao động cơ cần làm mát? / Prompt khác gì câu hỏi thông thường?"></textarea><p class="field-error" id="soc-own-q-err" hidden></p></div>' +
      '<div class="field"><label for="soc-own-know">Bạn đã biết gì về nó? (không bắt buộc)</label><textarea id="soc-own-know" rows="2" maxlength="400" placeholder="Viết vài ý bạn đang nghĩ, kể cả khi chưa chắc."></textarea></div>' +
      '<div class="form-actions" id="soc-own-actions"></div></form></section>' +
      '<section class="panel" aria-labelledby="soc-hist-h"><div class="panel-head"><h2 id="soc-hist-h">Đã suy luận</h2><span class="panel-count" id="soc-hist-count"></span></div>' +
      '<ul class="soc-hist" id="soc-hist"></ul></section>' +
      "</div>" +
      '<p class="sr-only" id="soc-live" role="status" aria-live="polite"></p>' +
      "</div>";

    $("#soc-own-actions").innerHTML = tutorButtons("own");
    bindTutor($("#soc-own-actions"), function () {
      var q = $("#soc-own-q").value.trim();
      var err = $("#soc-own-q-err");
      if (!q) { err.textContent = "Nhập điều bạn muốn hiểu."; err.hidden = false; $("#soc-own-q").setAttribute("aria-invalid", "true"); $("#soc-own-q").focus(); return null; }
      err.hidden = true; $("#soc-own-q").removeAttribute("aria-invalid");
      return ownPrompt(q, $("#soc-own-know").value.trim());
    });
    $("#soc-hist").addEventListener("click", onHistClick);

    var d = S().draft;
    if (d && chain(d.chainId)) paintSession(); else paintPicker();
    paintHistory();
    AS.refreshIcons();
  }
  function announce(t) { var l = $("#soc-live"); if (l) l.textContent = t; }

  /* =====================================================================
     Picker
     ===================================================================== */
  function paintPicker() {
    var list = CHAINS.filter(function (c) { return c.topic === ui.topic; });
    $("#soc-main").innerHTML =
      '<section class="panel" aria-labelledby="soc-pick-h"><div class="panel-head"><h2 id="soc-pick-h">Chọn chủ đề</h2></div>' +
      '<div class="soc-topics" role="group" aria-label="Chủ đề">' + TOPICS.map(function (t) {
        return '<button type="button" class="soc-topic" data-topic="' + t.id + '" aria-pressed="' + (t.id === ui.topic) + '"><i data-lucide="' + t.icon + '"></i>' + AS.esc(t.label) + "</button>";
      }).join("") + "</div>" +
      '<ul class="soc-chains">' + list.map(function (c) {
        var last = lastDone(c.id);
        return '<li class="soc-chain"><div><p class="soc-chain-q">' + AS.esc(c.question) + "</p>" +
          '<p class="soc-chain-meta">' + c.steps.length + " câu hỏi gợi mở · khoảng 10–15 phút" +
          (last ? ' · <span class="txt-ok"><i data-lucide="check"></i>Đã làm ' + AS.fmtDate(last.finishedAt.slice(0, 10)) + "</span>" : "") + "</p></div>" +
          '<button class="btn ' + (last ? "btn--secondary" : "btn--primary") + '" type="button" data-start="' + c.id + '">' + (last ? "Làm lại" : "Bắt đầu") + ' <span class="sr-only">: ' + AS.esc(c.question) + '</span><i data-lucide="arrow-right"></i></button></li>';
      }).join("") + "</ul></section>";
    Array.prototype.forEach.call(el.querySelectorAll("[data-topic]"), function (b) {
      b.addEventListener("click", function () { ui.topic = b.getAttribute("data-topic"); paintPicker(); el.querySelector('[data-topic="' + ui.topic + '"]').focus(); });
    });
    Array.prototype.forEach.call(el.querySelectorAll("[data-start]"), function (b) {
      b.addEventListener("click", function () { start(b.getAttribute("data-start")); });
    });
    AS.refreshIcons();
  }

  /* =====================================================================
     Session
     ===================================================================== */
  function start(id) {
    S().draft = { chainId: id, answers: [], conclusion: "", startedAt: new Date().toISOString(), finished: false };
    AS.save();
    paintSession();
    var f = $("#soc-step-input"); if (f) f.focus();
    announce("Bắt đầu: " + chain(id).question);
  }

  function paintSession() {
    var d = S().draft, c = chain(d.chainId), step = d.answers.length, total = c.steps.length;
    var past = d.answers.map(function (a, i) {
      return '<li class="soc-done"><p class="soc-q"><span class="soc-n mono">' + (i + 1) + "</span>" + AS.esc(c.steps[i].q) + "</p>" +
        '<p class="soc-a"><span class="sr-only">Bạn trả lời: </span>' + AS.esc(a) + "</p></li>";
    }).join("");
    var current = "";
    if (step < total) {
      var s = c.steps[step];
      current = '<li class="soc-now"><form id="soc-step" novalidate>' +
        '<p class="soc-q" id="soc-step-q"><span class="soc-n mono">' + (step + 1) + "</span>" + AS.esc(s.q) + "</p>" +
        '<details class="soc-hint"><summary>Cần gợi ý?</summary><p>' + AS.esc(s.hint) + "</p></details>" +
        '<div class="field"><label for="soc-step-input" class="sr-only">Câu trả lời của bạn cho câu ' + (step + 1) + '</label>' +
        '<textarea id="soc-step-input" rows="3" maxlength="800" aria-describedby="soc-step-q" placeholder="Viết suy nghĩ của bạn, kể cả khi chưa chắc chắn…">' + AS.esc(d.typing || "") + "</textarea>" +
        '<p class="field-error" id="soc-step-err" hidden></p></div>' +
        '<div class="form-actions"><button class="btn btn--primary" type="submit"><i data-lucide="arrow-down"></i>' + (step + 1 < total ? "Câu hỏi tiếp theo" : "Sang phần kết luận") + "</button>" +
        (step > 0 ? '<button class="btn btn--quiet" type="button" id="soc-back">Sửa câu trước</button>' : "") + "</div></form></li>";
    } else if (!d.finished) {
      current = '<li class="soc-now soc-concl"><form id="soc-concl" novalidate>' +
        '<p class="soc-q"><span class="soc-n mono"><i data-lucide="flag"></i></span>Giờ hãy trả lời câu hỏi ban đầu bằng lời của bạn: ' + AS.esc(c.question) + "</p>" +
        '<div class="field"><label for="soc-concl-input" class="sr-only">Kết luận của bạn</label>' +
        '<textarea id="soc-concl-input" rows="4" maxlength="1200" placeholder="Tổng hợp từ các câu trả lời phía trên…">' + AS.esc(d.typing || "") + "</textarea>" +
        '<p class="field-error" id="soc-concl-err" hidden></p></div>' +
        '<div class="form-actions"><button class="btn btn--primary" type="submit"><i data-lucide="check"></i>Hoàn thành và xem ý chính</button>' +
        '<button class="btn btn--quiet" type="button" id="soc-back">Sửa câu trước</button></div></form></li>';
    } else {
      current = '<li class="soc-done soc-concl"><p class="soc-q"><span class="soc-n mono"><i data-lucide="flag"></i></span>Kết luận của bạn</p><p class="soc-a">' + AS.esc(d.conclusion) + "</p></li>";
    }

    var pct = Math.round(Math.min(step, total) / total * 100);
    $("#soc-main").innerHTML =
      '<section class="panel soc-session" aria-labelledby="soc-big">' +
      '<div class="soc-top"><span class="subject-tag">' + AS.esc(topic(c.topic).label) + "</span>" +
      '<span class="mono soc-count">' + Math.min(step, total) + "/" + total + "</span>" +
      '<span class="rc-bar" aria-hidden="true"><i style="width:' + (d.finished ? 100 : pct) + '%"></i></span>' +
      '<button class="btn btn--quiet" type="button" id="soc-exit">' + (d.finished ? "Chọn câu hỏi khác" : "Dừng, chọn câu khác") + "</button></div>" +
      '<h2 class="soc-big" id="soc-big" tabindex="-1">' + AS.esc(c.question) + "</h2>" +
      '<ol class="soc-steps">' + past + current + "</ol>" +
      (d.finished ? finishedHTML(c, d) : "") +
      "</section>";

    $("#soc-exit").addEventListener("click", exit);
    var stepForm = $("#soc-step"), conclForm = $("#soc-concl"), back = $("#soc-back");
    if (stepForm) {
      stepForm.addEventListener("submit", onStep);
      $("#soc-step-input").addEventListener("input", function (e) { S().draft.typing = e.target.value; });
    }
    if (conclForm) {
      conclForm.addEventListener("submit", onConclude);
      $("#soc-concl-input").addEventListener("input", function (e) { S().draft.typing = e.target.value; });
    }
    if (back) back.addEventListener("click", function () {
      var dd = S().draft;
      dd.typing = dd.answers.pop(); AS.save(); paintSession();
      var i = $("#soc-step-input"); if (i) i.focus();
    });
    if (d.finished) bindFinished(c, d);
    AS.refreshIcons();
  }

  function onStep(e) {
    e.preventDefault();
    var v = $("#soc-step-input").value.trim(), err = $("#soc-step-err");
    if (v.length < MIN_LEN) {
      err.textContent = "Hãy viết ít nhất một câu (từ " + MIN_LEN + " ký tự). Chưa chắc chắn cũng không sao, cứ viết điều bạn đang nghĩ.";
      err.hidden = false; $("#soc-step-input").setAttribute("aria-invalid", "true"); $("#soc-step-input").focus(); return;
    }
    var d = S().draft;
    d.answers.push(v); d.typing = "";
    AS.save();
    paintSession();
    var next = $("#soc-step-input") || $("#soc-concl-input");
    if (next) next.focus();
    var c = chain(d.chainId);
    announce(d.answers.length < c.steps.length ? "Câu hỏi tiếp theo: " + c.steps[d.answers.length].q : "Phần kết luận: trả lời câu hỏi ban đầu bằng lời của bạn.");
  }

  function onConclude(e) {
    e.preventDefault();
    var v = $("#soc-concl-input").value.trim(), err = $("#soc-concl-err");
    if (v.length < MIN_LEN * 2) {
      err.textContent = "Viết kết luận ít nhất " + MIN_LEN * 2 + " ký tự, tổng hợp từ các câu trả lời phía trên.";
      err.hidden = false; $("#soc-concl-input").setAttribute("aria-invalid", "true"); $("#soc-concl-input").focus(); return;
    }
    var d = S().draft;
    d.conclusion = v; d.typing = ""; d.finished = true; d.finishedAt = new Date().toISOString();
    S().sessions.push({ id: AS.uid("s"), chainId: d.chainId, answers: d.answers.slice(), conclusion: v, startedAt: d.startedAt, finishedAt: d.finishedAt });
    AS.save();
    AS.toast("Đã lưu phần suy luận của bạn. So sánh với ý chính tham khảo bên dưới.", "ok");
    paintSession(); paintHistory();
    var k = $("#soc-key"); if (k) k.focus();
  }

  function finishedHTML(c, d) {
    return '<div class="soc-key" id="soc-key" tabindex="-1" aria-labelledby="soc-key-h"><h3 id="soc-key-h"><i data-lucide="lightbulb"></i>Ý chính tham khảo</h3>' +
      "<p>Đối chiếu với kết luận của bạn: ý nào bạn đã có, ý nào còn thiếu hoặc khác? Đây là gợi ý do nhóm thực hiện biên soạn, hãy kiểm chứng với giáo trình.</p>" +
      "<ul>" + c.keyPoints.map(function (k) { return "<li>" + AS.esc(k) + "</li>"; }).join("") + "</ul></div>" +
      '<div class="soc-next"><h3>Tiếp theo</h3><div class="btn-row" id="soc-next-actions">' + tutorButtons("chain") +
      '<button class="btn btn--secondary" type="button" id="soc-to-card"><i data-lucide="layers"></i>Tạo flashcard từ kết luận</button>' +
      '<button class="btn btn--secondary" type="button" id="soc-to-review"><i data-lucide="repeat"></i>Thêm vào lịch ôn</button>' +
      "</div></div>";
  }

  function bindFinished(c, d) {
    bindTutor($("#soc-next-actions"), function () { return chainPrompt(c, d); });
    $("#soc-to-card").addEventListener("click", function (e) {
      var subject = topic(c.topic).label;
      if (AS.data.flashcards.some(function (x) { return x.front === c.question; })) { AS.toast("Đã có flashcard cho câu hỏi này."); return; }
      var now = new Date().toISOString();
      AS.data.flashcards.push({ id: AS.uid("c"), subject: subject, front: c.question, back: d.conclusion, sample: false, status: "new", known: 0, unknown: 0, lastReviewedAt: null, createdAt: now, updatedAt: now });
      AS.save(); e.currentTarget.disabled = true;
      AS.toast("Đã tạo flashcard trong môn “" + subject + "” với kết luận của bạn làm đáp án.", "ok");
    });
    $("#soc-to-review").addEventListener("click", function (e) {
      if (AS.data.reviews.some(function (r) { return r.title === c.question && !r.done; })) { AS.toast("Câu hỏi này đã có trong lịch ôn."); return; }
      var today = AS.today(), now = new Date().toISOString();
      AS.data.reviews.push({ id: AS.uid("r"), title: c.question, subject: topic(c.topic).label, note: "Tự trả lời lại câu hỏi, rồi so với kết luận đã viết trong Socratic.",
        learnedOn: AS.toISODate(today), stage: 0, due: AS.toISODate(AS.addDays(today, 1)), done: false, lapses: 0, history: [], source: "socratic", createdAt: now, updatedAt: now });
      AS.save(); e.currentTarget.disabled = true;
      AS.toast("Đã thêm vào lịch ôn. Lần ôn đầu: ngày mai.", "ok");
    });
  }

  function exit() {
    var d = S().draft;
    if (d && !d.finished && (d.answers.length || (d.typing || "").trim())) {
      AS.confirm({ title: "Dừng chuỗi câu hỏi này?", message: "Các câu trả lời chưa hoàn thành của chuỗi này sẽ bị bỏ. Chuỗi đã hoàn thành trước đây vẫn được giữ.", ok: "Dừng và chọn câu khác" })
        .then(function (yes) { if (yes) leave(); });
    } else leave();
  }
  function leave() {
    var d = S().draft;
    if (d) ui.topic = chain(d.chainId).topic;
    S().draft = null; AS.save(); paintPicker();
    var b = el.querySelector('[data-topic="' + ui.topic + '"]'); if (b) b.focus();
  }

  /* =====================================================================
     Tutor prompts (real Custom GPT, opened in a new tab)
     ===================================================================== */
  var RULES = "Quy tắc khi hướng dẫn tôi:\n- Không đưa đáp án ngay. Mỗi lượt chỉ hỏi MỘT câu hỏi gợi mở, rồi đợi tôi trả lời.\n- Nếu tôi trả lời sai hoặc thiếu, hãy hỏi tiếp một câu giúp tôi tự nhận ra, thay vì sửa ngay.\n- Dùng ví dụ gần với ngành Công nghệ kỹ thuật ô tô khi phù hợp.\n- Khi tôi đã tự rút ra kết luận, tóm tắt lại và chỉ ra chỗ nào tôi cần kiểm chứng thêm bằng nguồn tin cậy.\n- Không bịa nguồn tham khảo.";

  function chainPrompt(c, d) {
    var lines = ["Bạn là AutoStudy AI – Gia sư học tập thông minh. Hãy tiếp tục hướng dẫn tôi theo phương pháp Socratic.", "",
      "Câu hỏi lớn: " + c.question, "", "Những gì tôi đã tự suy luận:"];
    c.steps.forEach(function (s, i) { lines.push((i + 1) + ". " + s.q, "   Tôi trả lời: " + (d.answers[i] || "")); });
    lines.push("", "Kết luận của tôi: " + d.conclusion, "",
      "Hãy giúp tôi hiểu sâu hơn: bắt đầu bằng một câu hỏi về chỗ trong kết luận mà bạn thấy còn mơ hồ hoặc chưa chính xác.", "", RULES);
    return lines.join("\n");
  }
  function ownPrompt(q, know) {
    return ["Bạn là AutoStudy AI – Gia sư học tập thông minh. Hãy hướng dẫn tôi theo phương pháp Socratic.", "",
      "Điều tôi muốn hiểu: " + q,
      "Những gì tôi đang biết / đang nghĩ: " + (know || "[Tôi chưa biết nhiều, hãy bắt đầu từ câu hỏi đơn giản nhất.]"),
      "Tôi là sinh viên năm nhất ngành Công nghệ kỹ thuật ô tô.", "", RULES].join("\n");
  }

  function tutorButtons(kind) {
    var url = AS.gptUrl();
    return '<button class="btn btn--secondary" type="button" data-copy-prompt><i data-lucide="copy"></i>Sao chép prompt</button>' +
      '<a class="btn btn--accent" data-open-tutor href="' + AS.esc(url || "https://chatgpt.com/") + '" target="_blank" rel="noopener">' +
      '<i data-lucide="bot"></i>' + (url ? "Sao chép và mở Gia sư AI" : "Sao chép và mở ChatGPT") + '<span class="sr-only"> (tab mới)</span></a>' +
      (url ? "" : '<p class="hint soc-cfg">Chưa cấu hình đường dẫn Custom GPT (<code>gptUrl</code> trong <code>js/config.js</code>), nên nút mở ChatGPT thường.</p>');
  }
  function bindTutor(box, build) {
    function copy() {
      var p = build(); if (!p) return false;
      AS.copyText(p).then(function () { AS.toast("Đã sao chép prompt Socratic. Dán vào khung chat để bắt đầu.", "ok"); },
        function () { AS.toast("Trình duyệt chặn sao chép.", "error"); });
      return true;
    }
    box.querySelector("[data-copy-prompt]").addEventListener("click", copy);
    box.querySelector("[data-open-tutor]").addEventListener("click", function (e) { if (!copy()) e.preventDefault(); });
  }

  /* =====================================================================
     History
     ===================================================================== */
  function paintHistory() {
    var list = S().sessions.slice().sort(function (a, b) { return String(b.finishedAt).localeCompare(String(a.finishedAt)); });
    $("#soc-hist-count").textContent = list.length ? list.length + " lần" : "";
    if (!list.length) { $("#soc-hist").innerHTML = '<li class="empty-line">Chưa có chuỗi câu hỏi nào được hoàn thành.</li>'; return; }
    $("#soc-hist").innerHTML = list.map(function (s) {
      var c = chain(s.chainId); if (!c) return "";
      return '<li><details><summary><span class="soc-h-q">' + AS.esc(c.question) + '</span><span class="soc-h-d mono">' + AS.fmtDate(s.finishedAt.slice(0, 10)) + "</span></summary>" +
        "<ol>" + c.steps.map(function (st, i) { return "<li><b>" + AS.esc(st.q) + "</b><span>" + AS.esc(s.answers[i] || "") + "</span></li>"; }).join("") + "</ol>" +
        '<p class="soc-h-concl"><b>Kết luận:</b> ' + AS.esc(s.conclusion) + "</p>" +
        '<button class="btn btn--quiet txt-danger" type="button" data-del-session="' + s.id + '"><i data-lucide="trash-2"></i>Xóa lần này</button></details></li>';
    }).join("");
    AS.refreshIcons();
  }
  function onHistClick(e) {
    var b = e.target.closest("[data-del-session]"); if (!b) return;
    var id = b.getAttribute("data-del-session");
    AS.confirm({ title: "Xóa phần suy luận này?", message: "Các câu trả lời và kết luận của lần này sẽ bị xóa khỏi trình duyệt. Không thể hoàn tác.", ok: "Xóa", danger: true }).then(function (yes) {
      if (!yes) return;
      S().sessions = S().sessions.filter(function (s) { return s.id !== id; });
      AS.save(); AS.toast("Đã xóa."); paintHistory(); if (!S().draft) paintPicker();
      var next = el.querySelector("#soc-hist summary"); (next || $("#soc-own-q")).focus();
    });
  }

  AS.modules["socratic"] = { title: "Socratic", render: render, destroy: function () { if (S().draft) AS.save(); el = null; } };
})();
