/* AutoStudy AI — Active Recall: flashcards, quick practice questions, card management */
(function () {
  "use strict";
  var AS = window.AS;
  var SAMPLES = window.AUTOSTUDY_SAMPLE_CARDS || [];
  var QUESTIONS = window.AUTOSTUDY_QUESTIONS || [];
  var TOPICS = window.AUTOSTUDY_TOPICS || [];
  var STATUS = { "new": "Chưa ôn", known: "Đã nhớ", unknown: "Chưa nhớ" };

  var ui = { view: "study" };
  var study = null;       // {queue:[ids], i, flipped, results:{known, unknown}}
  var quiz = null;        // {pool:[ids], current:{q, order:[]}, checked, right, total}
  var editing = null;
  var el = null;

  function $(s) { return el.querySelector(s); }
  function cards() { return AS.data.flashcards; }
  function byId(id) { return cards().filter(function (c) { return c.id === id; })[0]; }
  function subjects() {
    var s = {};
    cards().forEach(function (c) { s[c.subject] = true; });
    return Object.keys(s).sort(function (a, b) { return a.localeCompare(b, "vi"); });
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function hasSamples() { return cards().some(function (c) { return c.sample; }); }

  /* =====================================================================
     Layout
     ===================================================================== */
  function render(container) {
    el = container;
    study = null; quiz = null; editing = null;
    // ?subject=<name> (from Spaced Repetition) preselects that subject for a study round
    var sm = /[?&]subject=([^&]+)/.exec(location.hash);
    if (sm) { ui.subj = decodeURIComponent(sm[1]); ui.view = "study"; ui.set = "all"; }
    container.innerHTML =
      '<div class="page recall">' +
      '<header class="page-head"><div><p class="eyebrow">Phương pháp học</p>' +
      '<h1 class="page-title" tabindex="-1">Active Recall</h1>' +
      '<p class="page-sub">Tự trả lời từ trí nhớ trước, rồi mới xem đáp án. Việc cố nhớ lại chính là lúc kiến thức được củng cố, kể cả khi bạn trả lời sai.</p></div></header>' +
      '<div class="seg-ctl rc-tabs" role="group" aria-label="Chế độ">' +
      '<button type="button" data-view="study"><i data-lucide="layers"></i>Ôn flashcard</button>' +
      '<button type="button" data-view="quiz"><i data-lucide="list-checks"></i>Câu hỏi nhanh</button>' +
      '<button type="button" data-view="manage"><i data-lucide="folder-pen"></i>Quản lý thẻ</button></div>' +
      '<div id="rc-view"></div>' +
      '<section class="panel" aria-labelledby="rc-stats-h"><div class="panel-head"><h2 id="rc-stats-h">Mức độ ghi nhớ</h2><span class="panel-count" id="rc-rate"></span></div>' +
      '<div id="rc-stats"></div></section>' +
      '<p class="sr-only" id="rc-live" role="status" aria-live="polite"></p>' +
      "</div>";
    Array.prototype.forEach.call(container.querySelectorAll("[data-view]"), function (b) {
      b.addEventListener("click", function () { ui.view = b.getAttribute("data-view"); show(); });
    });
    container.addEventListener("keydown", onKey);
    paintStats();
    show();
  }

  function show() {
    Array.prototype.forEach.call(el.querySelectorAll("[data-view]"), function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-view") === ui.view));
    });
    if (ui.view === "study") renderStudy();
    else if (ui.view === "quiz") renderQuiz();
    else renderManage();
    AS.refreshIcons();
  }
  function announce(t) { var l = $("#rc-live"); if (l) l.textContent = t; }

  /* =====================================================================
     Stats
     ===================================================================== */
  function paintStats() {
    var all = cards(), known = 0, unknown = 0, fresh = 0;
    all.forEach(function (c) { if (c.status === "known") known++; else if (c.status === "unknown") unknown++; else fresh++; });
    var reviewed = known + unknown;
    $("#rc-rate").textContent = reviewed ? "Đã nhớ " + Math.round(known / reviewed * 100) + "% số thẻ đã ôn" : "";
    if (!all.length) {
      $("#rc-stats").innerHTML = '<p class="empty-line">Chưa có thẻ nào. Thêm bộ thẻ mẫu hoặc tự tạo thẻ ở mục <strong>Quản lý thẻ</strong>.</p>';
      return;
    }
    var rows = subjects().map(function (s) {
      var list = all.filter(function (c) { return c.subject === s; });
      var k = list.filter(function (c) { return c.status === "known"; }).length;
      var lit = Math.round(k / list.length * 10);
      return '<li><span class="rc-subj">' + AS.esc(s) + '</span>' +
        '<span class="fuel fuel--inline" aria-hidden="true">' + Array.apply(null, Array(10)).map(function (_, i) { return "<i" + (i < lit ? ' class="on"' : "") + "></i>"; }).join("") + "</span>" +
        '<span class="rc-frac mono">' + k + "/" + list.length + "</span><span class=\"sr-only\"> thẻ đã nhớ</span></li>";
    }).join("");
    $("#rc-stats").innerHTML =
      '<ul class="rc-tiles">' +
      tile("Tổng số thẻ", all.length) + tile("Đã nhớ", known, "ok") + tile("Chưa nhớ", unknown, "bad") + tile("Chưa ôn", fresh) +
      "</ul>" +
      '<ul class="rc-subjects" aria-label="Thẻ đã nhớ theo môn">' + rows + "</ul>";
  }
  function tile(label, n, kind) {
    return '<li class="rc-tile' + (kind ? " rc-tile--" + kind : "") + '"><span>' + label + '</span><b class="mono">' + n + "</b></li>";
  }

  /* =====================================================================
     Study
     ===================================================================== */
  function subjectOptions(selected, allLabel) {
    return '<option value="">' + (allLabel || "Tất cả môn") + "</option>" + subjects().map(function (s) {
      return '<option value="' + AS.esc(s) + '"' + (s === selected ? " selected" : "") + ">" + AS.esc(s) + "</option>";
    }).join("");
  }

  function renderStudy() {
    var v = $("#rc-view");
    if (!cards().length) { v.innerHTML = emptyDeck(); bindEmpty(); return; }
    if (!study) {
      v.innerHTML =
        '<section class="panel rc-setup" aria-labelledby="rc-setup-h"><div class="panel-head"><h2 id="rc-setup-h">Bắt đầu một lượt ôn</h2></div>' +
        '<form id="rc-setup" class="rc-setup-form">' +
        '<div class="field"><label for="rc-subj">Môn học</label><select id="rc-subj">' + subjectOptions(ui.subj) + "</select></div>" +
        '<div class="field"><label for="rc-set">Thẻ cần ôn</label><select id="rc-set">' +
        '<option value="due">Chưa ôn và chưa nhớ</option><option value="unknown">Chỉ thẻ chưa nhớ</option><option value="new">Chỉ thẻ chưa ôn</option><option value="all">Tất cả thẻ</option></select></div>' +
        '<label class="check"><input type="checkbox" id="rc-shuffle" checked> Trộn thứ tự</label>' +
        '<button class="btn btn--primary" type="submit"><i data-lucide="play"></i>Bắt đầu ôn</button>' +
        "</form>" +
        '<p class="hint" id="rc-setup-count"></p>' +
        '<p class="field-error" id="rc-setup-err" hidden></p></section>';
      var setEl = $("#rc-set"); if (ui.set) setEl.value = ui.set;
      function count() { $("#rc-setup-count").textContent = pickCards().length + " thẻ phù hợp."; }
      $("#rc-subj").addEventListener("change", count); setEl.addEventListener("change", count); count();
      $("#rc-setup").addEventListener("submit", function (e) {
        e.preventDefault();
        ui.subj = $("#rc-subj").value; ui.set = setEl.value;
        var list = pickCards();
        if (!list.length) {
          var err = $("#rc-setup-err");
          err.textContent = ui.set === "due" ? "Không còn thẻ chưa ôn hay chưa nhớ. Chọn “Tất cả thẻ” để ôn lại toàn bộ." : "Không có thẻ nào phù hợp với lựa chọn này.";
          err.hidden = false; return;
        }
        startSession(list.map(function (c) { return c.id; }), $("#rc-shuffle").checked);
      });
      return;
    }
    paintCard();
  }

  function pickCards() {
    var subj = $("#rc-subj") ? $("#rc-subj").value : ui.subj, set = $("#rc-set") ? $("#rc-set").value : ui.set || "due";
    return cards().filter(function (c) {
      if (subj && c.subject !== subj) return false;
      if (set === "due") return c.status !== "known";
      if (set === "all") return true;
      return c.status === set;
    });
  }

  function startSession(ids, mix) {
    study = { queue: mix ? shuffle(ids) : ids, i: 0, flipped: false, results: { known: [], unknown: [] } };
    paintCard();
    var front = $("#rc-front"); if (front) front.focus();
  }

  function paintCard() {
    var v = $("#rc-view");
    if (study.i >= study.queue.length) { paintSummary(); return; }
    var c = byId(study.queue[study.i]);
    if (!c) { study.i++; paintCard(); return; }
    var n = study.queue.length;
    v.innerHTML =
      '<section class="panel rc-card-wrap" aria-labelledby="rc-front">' +
      '<div class="rc-progress"><span class="subject-tag">' + AS.esc(c.subject) + '</span><span class="mono">Thẻ ' + (study.i + 1) + "/" + n + "</span>" +
      '<span class="rc-bar" aria-hidden="true"><i style="width:' + (study.i / n * 100) + '%"></i></span>' +
      '<button class="btn btn--quiet" type="button" id="rc-quit">Kết thúc lượt</button></div>' +
      '<article class="rc-card' + (study.flipped ? " is-flipped" : "") + '">' +
      '<p class="rc-side-label">Mặt trước · Câu hỏi</p>' +
      '<h2 class="rc-front" id="rc-front" tabindex="-1">' + AS.esc(c.front) + "</h2>" +
      (study.flipped
        ? '<div class="rc-answer"><p class="rc-side-label">Mặt sau · Đáp án</p><p class="rc-back">' + AS.esc(c.back) + "</p>" +
          (study.typed ? '<div class="rc-yours"><p class="rc-side-label">Câu trả lời của bạn</p><p>' + AS.esc(study.typed) + "</p></div>" : "") + "</div>"
        : '<div class="field rc-try"><label for="rc-typed">Viết câu trả lời của bạn trước (không bắt buộc)</label>' +
          '<textarea id="rc-typed" rows="3" maxlength="600" placeholder="Cố nhớ lại trước khi xem đáp án…">' + AS.esc(study.typed || "") + "</textarea></div>") +
      "</article>" +
      '<div class="rc-actions">' +
      (study.flipped
        ? '<p class="rc-ask">Bạn đã nhớ được ý chính chưa?</p>' +
          '<button class="btn rc-btn-bad" type="button" id="rc-unknown"><i data-lucide="x-circle"></i>Chưa nhớ <kbd>1</kbd></button>' +
          '<button class="btn rc-btn-ok" type="button" id="rc-known"><i data-lucide="check-circle-2"></i>Đã nhớ <kbd>2</kbd></button>'
        : '<button class="btn btn--primary" type="button" id="rc-flip"><i data-lucide="rotate-3d"></i>Lật thẻ xem đáp án</button>') +
      "</div>" +
      '<p class="hint rc-keys">' + (study.flipped ? "Phím tắt: 1 = chưa nhớ, 2 = đã nhớ." : "Đáp án chỉ hiện khi bạn bấm lật thẻ.") + "</p>" +
      "</section>";
    $("#rc-quit").addEventListener("click", function () {
      study.queue = study.queue.slice(0, study.i); paintCard();
      var next = $("#rc-again") || $("#rc-new"); if (next) next.focus();
    });
    if (study.flipped) {
      $("#rc-unknown").addEventListener("click", function () { mark("unknown"); });
      $("#rc-known").addEventListener("click", function () { mark("known"); });
    } else {
      $("#rc-typed").addEventListener("input", function (e) { study.typed = e.target.value; });
      $("#rc-flip").addEventListener("click", flip);
    }
    AS.refreshIcons();
  }

  function flip() {
    study.flipped = true;
    paintCard();
    announce("Đáp án: " + byId(study.queue[study.i]).back);
    $("#rc-unknown").focus();
  }

  function mark(result) {
    var c = byId(study.queue[study.i]);
    c.status = result;
    c[result === "known" ? "known" : "unknown"] = (c[result === "known" ? "known" : "unknown"] || 0) + 1;
    c.lastReviewedAt = new Date().toISOString();
    AS.save();
    study.results[result].push(c.id);
    study.i++; study.flipped = false; study.typed = "";
    paintStats();
    paintCard();
    announce(result === "known" ? "Đã ghi: đã nhớ." : "Đã ghi: chưa nhớ. Thẻ này sẽ được ưu tiên ôn lại.");
    var f = $("#rc-front"); if (f) f.focus(); else { var s = $("#rc-again") || $("#rc-new"); if (s) s.focus(); }
  }

  function paintSummary() {
    var r = study.results, done = r.known.length + r.unknown.length;
    $("#rc-view").innerHTML =
      '<section class="panel rc-summary" aria-labelledby="rc-sum-h">' +
      '<h2 id="rc-sum-h">' + (done ? "Xong lượt ôn" : "Đã kết thúc lượt ôn") + "</h2>" +
      (done ? '<ul class="rc-tiles"><li class="rc-tile rc-tile--ok"><span>Đã nhớ</span><b class="mono">' + r.known.length + '</b></li><li class="rc-tile rc-tile--bad"><span>Chưa nhớ</span><b class="mono">' + r.unknown.length + "</b></li></ul>" +
        "<p>" + (r.unknown.length ? "Ôn lại ngay các thẻ chưa nhớ, rồi xếp lịch ôn ngắt quãng để nhớ lâu hơn." : "Tốt lắm. Hãy ôn lại các thẻ này sau vài ngày để kiểm tra trí nhớ dài hạn.") + "</p>"
        : "<p>Bạn chưa đánh giá thẻ nào trong lượt này.</p>") +
      '<div class="btn-row">' +
      (r.unknown.length ? '<button class="btn btn--primary" type="button" id="rc-again"><i data-lucide="repeat"></i>Ôn lại ' + r.unknown.length + " thẻ chưa nhớ</button>" : "") +
      '<button class="btn btn--secondary" type="button" id="rc-new"><i data-lucide="layers"></i>Lượt ôn mới</button></div></section>';
    if ($("#rc-again")) $("#rc-again").addEventListener("click", function () { startSession(study.results.unknown.slice(), true); });
    $("#rc-new").addEventListener("click", function () { study = null; renderStudy(); AS.refreshIcons(); var s = $("#rc-subj"); if (s) s.focus(); });
    AS.refreshIcons();
  }

  function onKey(e) {
    if (ui.view !== "study" || !study || !study.flipped) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "1") { e.preventDefault(); mark("unknown"); }
    else if (e.key === "2") { e.preventDefault(); mark("known"); }
  }

  /* =====================================================================
     Quick questions (practice, not an official exam)
     ===================================================================== */
  function renderQuiz() {
    var v = $("#rc-view");
    if (!QUESTIONS.length) { v.innerHTML = '<p class="panel empty-line">Không tải được ngân hàng câu hỏi (data/questions.js).</p>'; return; }
    if (!quiz) quiz = { topic: "", pool: [], right: 0, total: 0, current: null, checked: false };
    v.innerHTML =
      '<section class="panel rc-quiz" aria-labelledby="rc-q-h">' +
      '<div class="panel-head"><div><h2 id="rc-q-h">Câu hỏi nhanh</h2><p class="panel-sub">Câu hỏi luyện tập, không phải đề thi chính thức của trường. Đáp án chỉ hiện sau khi bạn bấm Kiểm tra.</p></div>' +
      '<span class="panel-count" id="rc-q-score"></span></div>' +
      '<div class="field field--inline rc-q-topic"><label for="rc-q-topic">Chủ đề</label><select id="rc-q-topic"><option value="">Tất cả chủ đề</option>' +
      TOPICS.map(function (t) { return '<option value="' + t.id + '"' + (quiz.topic === t.id ? " selected" : "") + ">" + AS.esc(t.label) + "</option>"; }).join("") +
      "</select></div>" +
      '<form id="rc-q-form" novalidate></form></section>';
    $("#rc-q-topic").addEventListener("change", function (e) {
      quiz = { topic: e.target.value, pool: [], right: 0, total: 0, current: null, checked: false };
      nextQuestion(); paintQuestion();
    });
    $("#rc-q-form").addEventListener("submit", onCheck);
    if (!quiz.current) nextQuestion();
    paintQuestion();
  }

  function nextQuestion() {
    if (!quiz.pool.length) {
      quiz.pool = shuffle(QUESTIONS.filter(function (q) { return !quiz.topic || q.topic === quiz.topic; }).map(function (q) { return q.id; }));
    }
    var id = quiz.pool.shift();
    var q = QUESTIONS.filter(function (x) { return x.id === id; })[0];
    quiz.current = { q: q, order: shuffle(q.options.map(function (_, i) { return i; })) };
    quiz.checked = false; quiz.choice = null;
  }

  function topicLabel(id) { var t = TOPICS.filter(function (x) { return x.id === id; })[0]; return t ? t.label : ""; }

  function paintQuestion() {
    var q = quiz.current.q, form = $("#rc-q-form");
    $("#rc-q-score").textContent = quiz.total ? "Đúng " + quiz.right + "/" + quiz.total + " câu" : "";
    var opts = quiz.current.order.map(function (oi, k) {
      var cls = "";
      if (quiz.checked) cls = oi === q.answer ? " is-right" : oi === quiz.choice ? " is-wrong" : "";
      var mark = quiz.checked && oi === q.answer ? '<span class="opt-flag"><i data-lucide="check"></i>Đáp án đúng</span>'
        : quiz.checked && oi === quiz.choice ? '<span class="opt-flag"><i data-lucide="x"></i>Bạn chọn</span>' : "";
      return '<label class="opt' + cls + '"><input type="radio" name="opt" value="' + oi + '"' + (quiz.choice === oi ? " checked" : "") + (quiz.checked ? " disabled" : "") + ">" +
        '<span class="opt-key">' + "ABCD"[k] + '</span><span class="opt-text">' + AS.esc(q.options[oi]) + "</span>" + mark + "</label>";
    }).join("");
    var ok = quiz.checked && quiz.choice === q.answer;
    form.innerHTML =
      '<fieldset class="rc-q"><legend><span class="subject-tag">' + AS.esc(topicLabel(q.topic)) + "</span>" + AS.esc(q.q) + "</legend>" +
      '<div class="opts">' + opts + "</div></fieldset>" +
      '<p class="field-error" id="rc-q-err" hidden></p>' +
      (quiz.checked
        ? '<div class="notice ' + (ok ? "notice--ok" : "notice--danger") + '" id="rc-q-result" tabindex="-1"><i data-lucide="' + (ok ? "check-circle-2" : "x-circle") + '"></i><div><strong>' + (ok ? "Chính xác." : "Chưa đúng.") + "</strong> " + AS.esc(q.explain) + "</div></div>" +
          '<div class="btn-row"><button class="btn btn--primary" type="button" id="rc-q-next"><i data-lucide="arrow-right"></i>Câu tiếp theo</button>' +
          (ok ? "" : '<button class="btn btn--secondary" type="button" id="rc-q-card"><i data-lucide="layers"></i>Tạo flashcard từ câu này</button>') + "</div>"
        : '<button class="btn btn--primary" type="submit"><i data-lucide="check"></i>Kiểm tra</button>');
    if (quiz.checked) {
      $("#rc-q-next").addEventListener("click", function () { nextQuestion(); paintQuestion(); var f = el.querySelector('#rc-q-form input[name="opt"]'); if (f) f.focus(); });
      if ($("#rc-q-card")) $("#rc-q-card").addEventListener("click", function (e) { cardFromQuestion(q); e.target.closest("button").disabled = true; });
    }
    AS.refreshIcons();
  }

  function onCheck(e) {
    e.preventDefault();
    var picked = el.querySelector('#rc-q-form input[name="opt"]:checked');
    if (!picked) { var err = $("#rc-q-err"); err.textContent = "Chọn một đáp án trước khi kiểm tra."; err.hidden = false; el.querySelector('#rc-q-form input[name="opt"]').focus(); return; }
    quiz.choice = Number(picked.value);
    quiz.checked = true;
    quiz.total++;
    if (quiz.choice === quiz.current.q.answer) quiz.right++;
    paintQuestion();
    $("#rc-q-result").focus();
  }

  function cardFromQuestion(q) {
    var subject = topicLabel(q.topic);
    var exists = cards().some(function (c) { return c.front === q.q; });
    if (exists) { AS.toast("Đã có flashcard cho câu hỏi này."); return; }
    cards().push(newCard(subject, q.q, q.options[q.answer] + ". " + q.explain));
    AS.save(); paintStats();
    AS.toast("Đã tạo flashcard trong môn “" + subject + "”. Ôn nó ở mục Ôn flashcard.", "ok");
  }

  /* =====================================================================
     Manage
     ===================================================================== */
  function newCard(subject, front, back, sample) {
    var now = new Date().toISOString();
    return { id: AS.uid("c"), subject: subject, front: front, back: back, sample: !!sample, status: "new", known: 0, unknown: 0, lastReviewedAt: null, createdAt: now, updatedAt: now };
  }

  function emptyDeck() {
    return '<section class="panel empty-panel"><h2>Chưa có flashcard nào</h2>' +
      "<p>Bắt đầu bằng bộ " + SAMPLES.length + " thẻ mẫu về Công nghệ số, Trí tuệ nhân tạo và kỹ thuật ô tô cơ bản, hoặc tự tạo thẻ theo bài học của bạn.</p>" +
      '<div class="btn-row"><button class="btn btn--primary" type="button" data-add-samples><i data-lucide="package-plus"></i>Thêm ' + SAMPLES.length + ' thẻ mẫu</button>' +
      '<button class="btn btn--secondary" type="button" data-go-manage><i data-lucide="plus"></i>Tự tạo thẻ</button></div></section>';
  }
  function bindEmpty() {
    var a = el.querySelector("[data-add-samples]"); if (a) a.addEventListener("click", addSamples);
    var m = el.querySelector("[data-go-manage]"); if (m) m.addEventListener("click", function () { ui.view = "manage"; show(); $("#rc-front-in").focus(); });
  }
  function addSamples() {
    var existing = {};
    cards().forEach(function (c) { existing[c.front] = true; });
    var added = 0;
    SAMPLES.forEach(function (s) { if (!existing[s.front]) { cards().push(newCard(s.subject, s.front, s.back, true)); added++; } });
    AS.save();
    AS.toast(added ? "Đã thêm " + added + " thẻ mẫu. Bạn có thể sửa hoặc xóa từng thẻ." : "Bộ thẻ mẫu đã có đủ.", added ? "ok" : "");
    paintStats(); show();
  }

  function renderManage() {
    var v = $("#rc-view");
    var subjList = subjects().concat(["Công nghệ số", "Trí tuệ nhân tạo", "Kỹ thuật ô tô cơ bản"]).filter(function (x, i, a) { return a.indexOf(x) === i; });
    v.innerHTML =
      '<div class="rc-manage">' +
      '<section class="panel" aria-labelledby="rc-form-h"><div class="panel-head"><h2 id="rc-form-h">Tạo flashcard</h2></div>' +
      '<form id="rc-form" novalidate>' +
      '<div class="field"><label for="rc-subject-in">Môn học <span class="req" aria-hidden="true">*</span></label><input id="rc-subject-in" list="rc-subj-list" maxlength="60" autocomplete="off" required>' +
      '<datalist id="rc-subj-list">' + subjList.map(function (s) { return '<option value="' + AS.esc(s) + '">'; }).join("") + "</datalist>" +
      '<p class="field-error" id="rc-subject-in-err" hidden></p></div>' +
      '<div class="field"><label for="rc-front-in">Mặt trước: câu hỏi <span class="req" aria-hidden="true">*</span></label><textarea id="rc-front-in" rows="2" maxlength="300" placeholder="VD: CAN bus trên ô tô là gì?"></textarea><p class="field-error" id="rc-front-in-err" hidden></p></div>' +
      '<div class="field"><label for="rc-back-in">Mặt sau: đáp án <span class="req" aria-hidden="true">*</span></label><textarea id="rc-back-in" rows="3" maxlength="600" placeholder="Ngắn gọn, đủ ý chính"></textarea><p class="field-error" id="rc-back-in-err" hidden></p></div>' +
      '<p class="hint">Mẹo: mỗi thẻ một ý; đặt câu hỏi “vì sao”, “khác nhau thế nào” thay vì chỉ hỏi định nghĩa.</p>' +
      '<div class="form-actions"><button class="btn btn--primary" type="submit" id="rc-save"><i data-lucide="plus"></i><span>Thêm thẻ</span></button>' +
      '<button class="btn btn--secondary" type="button" id="rc-cancel" hidden>Hủy sửa</button></div></form></section>' +

      '<section class="panel" aria-labelledby="rc-bulk-h"><div class="panel-head"><h2 id="rc-bulk-h">Nhập nhanh nhiều thẻ</h2></div>' +
      '<p class="panel-sub">Mỗi dòng một thẻ theo dạng <code>Mặt trước | Mặt sau</code>. Bạn có thể nhờ Gia sư AI tạo thẻ đúng định dạng này rồi dán vào đây, nhưng hãy đọc lại và kiểm chứng nội dung trước khi lưu.</p>' +
      '<form id="rc-bulk" novalidate>' +
      '<div class="field"><label for="rc-bulk-subj">Môn học cho các thẻ này</label><input id="rc-bulk-subj" list="rc-subj-list" maxlength="60" autocomplete="off"><p class="field-error" id="rc-bulk-subj-err" hidden></p></div>' +
      '<div class="field"><label for="rc-bulk-text">Danh sách thẻ</label><textarea id="rc-bulk-text" rows="5" placeholder="ECU là gì? | Bộ điều khiển điện tử trên xe…&#10;OBD-II dùng để làm gì? | Đọc mã lỗi…"></textarea><p class="field-error" id="rc-bulk-text-err" hidden></p></div>' +
      '<div class="form-actions"><button class="btn btn--primary btn--sm" type="submit"><i data-lucide="list-plus"></i>Thêm các thẻ</button>' +
      '<button class="btn btn--secondary btn--sm" type="button" id="rc-ai-prompt"><i data-lucide="bot"></i>Sao chép prompt nhờ Gia sư AI tạo thẻ</button></div>' +
      '<p class="hint" id="rc-bulk-report"></p></form></section>' +
      "</div>" +

      '<section class="panel" aria-labelledby="rc-list-h"><div class="panel-head"><h2 id="rc-list-h">Danh sách thẻ</h2>' +
      '<div class="btn-group">' +
      (hasSamples() ? '<button class="btn btn--quiet txt-danger" type="button" id="rc-del-samples"><i data-lucide="trash-2"></i>Xóa thẻ mẫu</button>'
        : '<button class="btn btn--secondary btn--sm" type="button" data-add-samples><i data-lucide="package-plus"></i>Thêm ' + SAMPLES.length + " thẻ mẫu</button>") +
      '<button class="btn btn--secondary btn--sm" type="button" id="rc-csv"><i data-lucide="file-spreadsheet"></i>Xuất CSV</button></div></div>' +
      '<div class="toolbar"><div class="field field--search"><label for="rc-search" class="sr-only">Tìm thẻ</label><i data-lucide="search"></i><input type="search" id="rc-search" placeholder="Tìm trong câu hỏi…" autocomplete="off"></div>' +
      '<div class="field field--inline"><label for="rc-filter-subj">Môn</label><select id="rc-filter-subj">' + subjectOptions("") + "</select></div>" +
      '<div class="field field--inline"><label for="rc-filter-st">Trạng thái</label><select id="rc-filter-st"><option value="">Tất cả</option><option value="new">Chưa ôn</option><option value="unknown">Chưa nhớ</option><option value="known">Đã nhớ</option></select></div></div>' +
      '<ul class="rc-list" id="rc-list"></ul></section>';

    $("#rc-form").addEventListener("submit", onSaveCard);
    $("#rc-cancel").addEventListener("click", cancelEdit);
    $("#rc-bulk").addEventListener("submit", onBulk);
    $("#rc-ai-prompt").addEventListener("click", copyAIPrompt);
    $("#rc-csv").addEventListener("click", exportCSV);
    var addS = el.querySelector("[data-add-samples]"); if (addS) addS.addEventListener("click", addSamples);
    var delS = $("#rc-del-samples"); if (delS) delS.addEventListener("click", deleteSamples);
    ["#rc-search", "#rc-filter-subj", "#rc-filter-st"].forEach(function (s) { $(s).addEventListener(s === "#rc-search" ? "input" : "change", paintList); });
    $("#rc-list").addEventListener("click", onListClick);
    paintList();
  }

  function setErr(id, msg) {
    var inp = $("#" + id), err = $("#" + id + "-err");
    err.textContent = msg || ""; err.hidden = !msg;
    if (msg) { inp.setAttribute("aria-invalid", "true"); inp.setAttribute("aria-describedby", id + "-err"); }
    else { inp.removeAttribute("aria-invalid"); inp.removeAttribute("aria-describedby"); }
    return !msg;
  }

  function onSaveCard(e) {
    e.preventDefault();
    var s = $("#rc-subject-in").value.trim(), f = $("#rc-front-in").value.trim(), b = $("#rc-back-in").value.trim();
    var ok = setErr("rc-subject-in", s ? "" : "Nhập môn học.");
    ok = setErr("rc-front-in", f ? "" : "Nhập câu hỏi.") && ok;
    ok = setErr("rc-back-in", b ? "" : "Nhập đáp án.") && ok;
    if (ok && cards().some(function (c) { return c.front.toLowerCase() === f.toLowerCase() && c.id !== editing; })) ok = setErr("rc-front-in", "Đã có thẻ với câu hỏi này.");
    if (!ok) { el.querySelector('#rc-form [aria-invalid="true"]').focus(); return; }
    if (editing) {
      var c = byId(editing);
      var changed = c.front !== f || c.back !== b;
      c.subject = s; c.front = f; c.back = b; c.updatedAt = new Date().toISOString();
      AS.save(); AS.toast("Đã lưu thay đổi cho thẻ." + (changed && c.status !== "new" ? " Bạn có thể đặt lại trạng thái nếu nội dung đổi nhiều." : ""), "ok");
      var id = editing; cancelEdit();
      paintStats(); refreshSubjectFilters(); paintList();
      var b2 = $('[data-edit-card="' + id + '"]'); if (b2) b2.focus(); // after the list is redrawn
      return;
    }
    cards().push(newCard(s, f, b));
    AS.save(); AS.toast("Đã thêm thẻ vào môn “" + s + "”.", "ok");
    $("#rc-front-in").value = ""; $("#rc-back-in").value = ""; $("#rc-front-in").focus();
    paintStats(); refreshSubjectFilters(); paintList();
  }

  function startEdit(id) {
    var c = byId(id); if (!c) return;
    editing = id;
    $("#rc-subject-in").value = c.subject; $("#rc-front-in").value = c.front; $("#rc-back-in").value = c.back;
    $("#rc-form-h").textContent = "Sửa flashcard"; $("#rc-save span").textContent = "Lưu thay đổi"; $("#rc-cancel").hidden = false;
    $("#rc-form").scrollIntoView({ behavior: "smooth", block: "center" });
    $("#rc-front-in").focus({ preventScroll: true });
  }
  function cancelEdit() {
    editing = null;
    $("#rc-form").reset();
    ["rc-subject-in", "rc-front-in", "rc-back-in"].forEach(function (i) { setErr(i, ""); });
    $("#rc-form-h").textContent = "Tạo flashcard"; $("#rc-save span").textContent = "Thêm thẻ"; $("#rc-cancel").hidden = true;
  }

  function refreshSubjectFilters() {
    var sel = $("#rc-filter-subj"); if (!sel) return;
    var cur = sel.value; sel.innerHTML = subjectOptions(cur);
  }

  function paintList() {
    var q = $("#rc-search").value.trim().toLowerCase(), subj = $("#rc-filter-subj").value, st = $("#rc-filter-st").value;
    var list = cards().filter(function (c) {
      if (subj && c.subject !== subj) return false;
      if (st && c.status !== st) return false;
      if (q && (c.front + " " + c.subject).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
    var ul = $("#rc-list");
    if (!cards().length) { ul.innerHTML = '<li class="empty-state"><i data-lucide="layers"></i><p>Chưa có thẻ nào.</p></li>'; AS.refreshIcons(); return; }
    if (!list.length) { ul.innerHTML = '<li class="empty-state"><i data-lucide="search-x"></i><p>Không có thẻ khớp bộ lọc.</p></li>'; AS.refreshIcons(); return; }
    ul.innerHTML = list.map(function (c) {
      var badge = c.status === "known" ? "badge--ok" : c.status === "unknown" ? "badge--danger" : "badge--wip";
      return '<li class="rc-item">' +
        '<div class="rc-item-main"><p class="rc-item-meta"><span class="subject-tag">' + AS.esc(c.subject) + "</span>" +
        '<span class="badge ' + badge + '">' + STATUS[c.status] + "</span>" + (c.sample ? '<span class="badge badge--rule">Mẫu</span>' : "") +
        (c.known || c.unknown ? '<span class="rc-counts">Nhớ ' + (c.known || 0) + " · Quên " + (c.unknown || 0) + "</span>" : "") + "</p>" +
        '<p class="rc-item-front">' + AS.esc(c.front) + "</p>" +
        '<details><summary>Xem đáp án</summary><p>' + AS.esc(c.back) + "</p></details></div>" +
        '<div class="task-actions">' +
        (c.status !== "new" ? '<button class="icon-btn" type="button" data-reset-card="' + c.id + '" aria-label="Đặt lại trạng thái thẻ: ' + AS.esc(c.front) + '" title="Đặt lại trạng thái"><i data-lucide="rotate-ccw"></i></button>' : "") +
        '<button class="icon-btn" type="button" data-edit-card="' + c.id + '" aria-label="Sửa thẻ: ' + AS.esc(c.front) + '"><i data-lucide="pencil"></i></button>' +
        '<button class="icon-btn icon-btn--danger" type="button" data-del-card="' + c.id + '" aria-label="Xóa thẻ: ' + AS.esc(c.front) + '"><i data-lucide="trash-2"></i></button>' +
        "</div></li>";
    }).join("");
    AS.refreshIcons();
  }

  function onListClick(e) {
    var b;
    if ((b = e.target.closest("[data-edit-card]"))) return startEdit(b.getAttribute("data-edit-card"));
    if ((b = e.target.closest("[data-reset-card]"))) {
      var c = byId(b.getAttribute("data-reset-card"));
      c.status = "new"; c.known = 0; c.unknown = 0; c.lastReviewedAt = null;
      AS.save(); AS.toast("Đã đặt lại trạng thái thẻ về “Chưa ôn”."); paintStats(); paintList();
      var ed = $('[data-edit-card="' + c.id + '"]'); if (ed) ed.focus();
      return;
    }
    if ((b = e.target.closest("[data-del-card]"))) {
      var id = b.getAttribute("data-del-card"), card = byId(id);
      AS.confirm({ title: "Xóa flashcard?", message: "“" + card.front + "” sẽ bị xóa khỏi trình duyệt này. Không thể hoàn tác.", ok: "Xóa thẻ", danger: true }).then(function (yes) {
        if (!yes) { var bb = $('[data-del-card="' + id + '"]'); if (bb) bb.focus(); return; }
        AS.data.flashcards = cards().filter(function (x) { return x.id !== id; });
        if (editing === id) cancelEdit();
        AS.save(); AS.toast("Đã xóa thẻ."); paintStats(); refreshSubjectFilters(); paintList(); $("#rc-search").focus();
      });
    }
  }

  function deleteSamples() {
    var n = cards().filter(function (c) { return c.sample; }).length;
    AS.confirm({ title: "Xóa " + n + " thẻ mẫu?", message: "Chỉ xóa các thẻ có nhãn “Mẫu”, kể cả trạng thái ôn tập của chúng. Thẻ bạn tự tạo được giữ nguyên.", ok: "Xóa thẻ mẫu", danger: true }).then(function (yes) {
      if (!yes) return;
      AS.data.flashcards = cards().filter(function (c) { return !c.sample; });
      AS.save(); AS.toast("Đã xóa " + n + " thẻ mẫu."); paintStats(); show();
    });
  }

  function onBulk(e) {
    e.preventDefault();
    var subj = $("#rc-bulk-subj").value.trim(), text = $("#rc-bulk-text").value;
    var ok = setErr("rc-bulk-subj", subj ? "" : "Nhập môn học cho các thẻ.");
    ok = setErr("rc-bulk-text", text.trim() ? "" : "Dán ít nhất một dòng dạng “Mặt trước | Mặt sau”.") && ok;
    if (!ok) { el.querySelector('#rc-bulk [aria-invalid="true"]').focus(); return; }
    var existing = {}; cards().forEach(function (c) { existing[c.front.toLowerCase()] = true; });
    var added = 0, bad = [], dup = 0;
    text.split(/\r?\n/).forEach(function (line, i) {
      if (!line.trim()) return;
      var cleaned = line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, ""); // tolerate list bullets from AI output
      var idx = cleaned.indexOf("|");
      var f = idx > -1 ? cleaned.slice(0, idx).trim() : "", b = idx > -1 ? cleaned.slice(idx + 1).trim() : "";
      if (!f || !b || f.length > 300 || b.length > 600) { bad.push(i + 1); return; }
      if (existing[f.toLowerCase()]) { dup++; return; }
      existing[f.toLowerCase()] = true;
      cards().push(newCard(subj, f, b)); added++;
    });
    if (added) AS.save();
    var report = "Đã thêm " + added + " thẻ." + (dup ? " Bỏ qua " + dup + " thẻ trùng câu hỏi." : "") + (bad.length ? " Dòng sai định dạng: " + bad.join(", ") + "." : "");
    $("#rc-bulk-report").textContent = report;
    AS.toast(report, added ? "ok" : "error");
    if (added && !bad.length) $("#rc-bulk-text").value = "";
    paintStats(); refreshSubjectFilters(); paintList();
  }

  function copyAIPrompt() {
    var subj = $("#rc-bulk-subj").value.trim() || "[tên môn / chủ đề]";
    var prompt = "Bạn là AutoStudy AI – Gia sư học tập thông minh. Hãy tạo 10 flashcard Active Recall cho sinh viên năm nhất về chủ đề: " + subj + ".\n" +
      "Yêu cầu:\n- Mỗi thẻ một ý, ưu tiên câu hỏi “vì sao”, “khác nhau thế nào”, “dùng để làm gì”.\n- Đáp án ngắn gọn (1–3 câu), chính xác; nếu không chắc chắn thì không đưa vào.\n" +
      "- Trả về đúng định dạng, mỗi dòng một thẻ, không đánh số, không thêm lời dẫn:\nMặt trước | Mặt sau";
    AS.copyText(prompt).then(function () { AS.toast("Đã sao chép prompt. Dán vào Gia sư AI, rồi dán kết quả vào ô Danh sách thẻ.", "ok"); },
      function () { AS.toast("Trình duyệt chặn sao chép.", "error"); });
  }

  function exportCSV() {
    if (!cards().length) { AS.toast("Chưa có thẻ để xuất.", "error"); return; }
    var rows = [["Môn học", "Mặt trước", "Mặt sau", "Trạng thái", "Số lần nhớ", "Số lần quên", "Ôn lần cuối", "Thẻ mẫu"]];
    cards().forEach(function (c) {
      rows.push([c.subject, c.front, c.back, STATUS[c.status], c.known || 0, c.unknown || 0, c.lastReviewedAt ? AS.fmtDate(c.lastReviewedAt.slice(0, 10)) : "", c.sample ? "Có" : ""]);
    });
    AS.download("autostudy-flashcard-" + AS.toISODate(new Date()) + ".csv", AS.toCSV(rows), "text/csv;charset=utf-8");
    AS.toast("Đã xuất " + cards().length + " thẻ ra tệp CSV.", "ok");
  }

  AS.modules["active-recall"] = {
    title: "Active Recall",
    render: render,
    destroy: function () { if (el) el.removeEventListener("keydown", onKey); el = null; }
  };
})();
