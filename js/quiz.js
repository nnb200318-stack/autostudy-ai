/*
 * AutoStudy AI — Kiểm tra kiến thức.
 * Bộ câu hỏi LUYỆN TẬP (data/questions.js), không phải đề thi chính thức của trường.
 * Chấm điểm tự động theo đáp án có sẵn (quy tắc, không phải AI). Lịch sử lưu trên trình duyệt.
 */
(function () {
  "use strict";
  var AS = window.AS;
  var Q = window.AUTOSTUDY_QUESTIONS || [];
  var TOPICS = window.AUTOSTUDY_TOPICS || [];
  var el = null, chart = null;
  var ui = { topic: "", count: 10, reviewFilter: "all" };

  function $(s) { return el.querySelector(s); }
  function qById(id) { return Q.filter(function (q) { return q.id === id; })[0]; }
  function topicLabel(id) { if (!id) return "Tổng hợp 5 chủ đề"; var t = TOPICS.filter(function (x) { return x.id === id; })[0]; return t ? t.label : id; }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function hist() { if (!Array.isArray(AS.data.quizHistory)) AS.data.quizHistory = []; return AS.data.quizHistory; }
  function score10(c, n) { return n ? Math.round(c / n * 100) / 10 : 0; }
  function attemptLabel(h) { return topicLabel(h.topic) + (h.mode === "wrong" ? " · làm lại câu sai" : ""); }
  function fmt10(x) { return String(x).replace(".", ","); }
  function fmtDur(s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + " phút " + AS.pad(s % 60) + " giây"; }
  function pool(topic) { return Q.filter(function (q) { return !topic || q.topic === topic; }); }

  var DISCLAIMER = '<p class="notice notice--info qz-disclaimer"><i data-lucide="info"></i><span><strong>Bộ câu hỏi luyện tập</strong> do nhóm thực hiện biên soạn để tự ôn, <strong>không phải đề thi chính thức</strong> của Đại học Bà Rịa – Vũng Tàu. Điểm ở đây chỉ để bạn tự đánh giá.</span></p>';

  /* =====================================================================
     Layout
     ===================================================================== */
  function render(container) {
    el = container;
    container.innerHTML =
      '<div class="page qz-page">' +
      '<header class="page-head"><div><p class="eyebrow">Tự đánh giá</p>' +
      '<h1 class="page-title" tabindex="-1">Kiểm tra kiến thức</h1>' +
      '<p class="page-sub">Làm bài trắc nghiệm theo chủ đề, nộp bài để được chấm ngay, xem giải thích từng câu và theo dõi điểm qua các lần làm.</p></div></header>' +
      DISCLAIMER +
      '<div id="qz-main"></div>' +
      '<section class="panel" aria-labelledby="qz-hist-h"><div class="panel-head"><h2 id="qz-hist-h">Lịch sử kiểm tra</h2>' +
      '<div class="btn-group"><button class="btn btn--secondary btn--sm" type="button" id="qz-csv"><i data-lucide="file-spreadsheet"></i>Xuất CSV</button>' +
      '<button class="btn btn--quiet txt-danger" type="button" id="qz-clear"><i data-lucide="trash-2"></i>Xóa lịch sử</button></div></div>' +
      '<div id="qz-hist"></div></section>' +
      '<p class="sr-only" id="qz-live" role="status" aria-live="polite"></p>' +
      "</div>";
    $("#qz-csv").addEventListener("click", exportCSV);
    $("#qz-clear").addEventListener("click", clearHistory);
    var d = AS.data.quizDraft;
    if (d && d.ids && d.ids.length) paintTest(); else paintSetup();
    paintHistory();
    AS.refreshIcons();
  }
  function announce(t) { var l = $("#qz-live"); if (l) l.textContent = t; }

  /* =====================================================================
     Setup
     ===================================================================== */
  function countOptions(topic) {
    var n = pool(topic).length;
    var opts = topic ? [5, n] : [10, 20, n];
    return opts.filter(function (x, i, a) { return x <= n && a.indexOf(x) === i; });
  }

  function paintSetup() {
    var counts = countOptions(ui.topic);
    if (counts.indexOf(ui.count) === -1) ui.count = counts[0];
    $("#qz-main").innerHTML =
      '<section class="panel" aria-labelledby="qz-setup-h"><div class="panel-head"><h2 id="qz-setup-h">Tạo bài kiểm tra</h2></div>' +
      '<form id="qz-setup" novalidate>' +
      '<fieldset class="field"><legend>Chủ đề</legend><div class="qz-topics">' +
      [{ id: "", label: "Tổng hợp 5 chủ đề" }].concat(TOPICS).map(function (t) {
        var n = pool(t.id).length, best = bestScore(t.id);
        return '<label class="qz-topic"><input type="radio" name="topic" value="' + t.id + '"' + (t.id === ui.topic ? " checked" : "") + ">" +
          '<span class="qz-topic-box"><b>' + AS.esc(t.label) + "</b><small>" + n + " câu" + (best !== null ? " · Cao nhất " + fmt10(best) + "/10" : "") + "</small></span></label>";
      }).join("") + "</div></fieldset>" +
      '<fieldset class="field"><legend>Số câu</legend><div class="seg-radio">' + counts.map(function (c) {
        return '<label><input type="radio" name="count" value="' + c + '"' + (c === ui.count ? " checked" : "") + "><span>" + (c === pool(ui.topic).length ? "Tất cả " + c : c) + "</span></label>";
      }).join("") + "</div></fieldset>" +
      '<div class="form-actions"><button class="btn btn--primary" type="submit"><i data-lucide="play"></i>Bắt đầu làm bài</button></div>' +
      "</form></section>";
    Array.prototype.forEach.call(el.querySelectorAll('[name="topic"]'), function (r) {
      r.addEventListener("change", function () { ui.topic = r.value; paintSetup(); el.querySelector('[name="topic"][value="' + ui.topic + '"]').focus(); });
    });
    $("#qz-setup").addEventListener("submit", function (e) {
      e.preventDefault();
      var c = el.querySelector('[name="count"]:checked');
      ui.count = c ? Number(c.value) : counts[0];
      startTest(pickQuestions(ui.topic, ui.count), ui.topic);
    });
    AS.refreshIcons();
  }

  function bestScore(topic) {
    var list = hist().filter(function (h) { return (h.topic || "") === topic && h.mode !== "wrong"; }); // retries of wrong answers don't count
    if (!list.length) return null;
    return Math.max.apply(null, list.map(function (h) { return score10(h.correct, h.total); }));
  }

  // balanced pick: with "all topics", spread questions evenly across topics
  function pickQuestions(topic, n) {
    if (topic) return shuffle(pool(topic)).slice(0, n).map(function (q) { return q.id; });
    var buckets = TOPICS.map(function (t) { return shuffle(pool(t.id)); }), out = [], i = 0;
    while (out.length < n && buckets.some(function (b) { return b.length; })) {
      var b = buckets[i % buckets.length]; if (b.length) out.push(b.shift().id); i++;
    }
    return shuffle(out);
  }

  function startTest(ids, topic, mode) {
    AS.data.quizDraft = {
      ids: ids, topic: topic || "", mode: mode || "full",
      orders: ids.map(function (id) { return shuffle(qById(id).options.map(function (_, i) { return i; })); }),
      answers: {}, startedAt: new Date().toISOString()
    };
    AS.save();
    paintTest();
    var first = el.querySelector(".qz-q legend"); if (first) { first.setAttribute("tabindex", "-1"); first.focus(); }
    announce("Bắt đầu bài kiểm tra " + ids.length + " câu.");
  }

  /* =====================================================================
     Test
     ===================================================================== */
  function paintTest() {
    var d = AS.data.quizDraft;
    $("#qz-main").innerHTML =
      '<section class="panel qz-test" aria-labelledby="qz-test-h">' +
      '<div class="panel-head"><div><h2 id="qz-test-h">' + AS.esc(topicLabel(d.topic)) + " · " + d.ids.length + ' câu</h2>' +
      '<p class="panel-sub">Chọn một đáp án cho mỗi câu. Đáp án và giải thích chỉ hiện sau khi nộp bài.</p></div>' +
      '<button class="btn btn--quiet" type="button" id="qz-cancel">Hủy bài</button></div>' +
      '<form id="qz-form" novalidate><ol class="qz-list">' + d.ids.map(function (id, i) {
        var q = qById(id);
        return '<li class="qz-item"><fieldset class="rc-q qz-q"><legend><span class="qz-num mono">Câu ' + (i + 1) + '</span><span class="subject-tag">' + AS.esc(topicLabel(q.topic)) + "</span>" + AS.esc(q.q) + "</legend>" +
          '<div class="opts">' + d.orders[i].map(function (oi, k) {
            return '<label class="opt"><input type="radio" name="q-' + id + '" value="' + oi + '"' + (d.answers[id] === oi ? " checked" : "") + ">" +
              '<span class="opt-key">' + "ABCD"[k] + '</span><span class="opt-text">' + AS.esc(q.options[oi]) + "</span></label>";
          }).join("") + "</div></fieldset></li>";
      }).join("") + "</ol>" +
      '<div class="qz-bar"><span id="qz-progress" class="mono"></span><span class="rc-bar" aria-hidden="true"><i id="qz-progress-bar"></i></span>' +
      '<button class="btn btn--primary" type="submit"><i data-lucide="send"></i>Nộp bài</button></div>' +
      "</form></section>";
    $("#qz-form").addEventListener("change", function (e) {
      if (!e.target.name || e.target.name.indexOf("q-") !== 0) return;
      AS.data.quizDraft.answers[e.target.name.slice(2)] = Number(e.target.value);
      AS.save(); paintProgress();
    });
    $("#qz-form").addEventListener("submit", onSubmit);
    $("#qz-cancel").addEventListener("click", function () {
      var answered = Object.keys(AS.data.quizDraft.answers).length;
      var go = function () { AS.data.quizDraft = null; AS.save(); paintSetup(); $("#qz-setup-h").setAttribute("tabindex", "-1"); $("#qz-setup-h").focus(); };
      if (!answered) return go();
      AS.confirm({ title: "Hủy bài đang làm?", message: "Bạn đã trả lời " + answered + " câu. Bài chưa nộp sẽ không được chấm và không lưu vào lịch sử.", ok: "Hủy bài", danger: true })
        .then(function (yes) { if (yes) go(); });
    });
    paintProgress();
    AS.refreshIcons();
  }

  function paintProgress() {
    var d = AS.data.quizDraft, n = d.ids.length, a = Object.keys(d.answers).length;
    $("#qz-progress").textContent = "Đã trả lời " + a + "/" + n;
    $("#qz-progress-bar").style.width = (a / n * 100) + "%";
  }

  function onSubmit(e) {
    e.preventDefault();
    var d = AS.data.quizDraft;
    var missing = d.ids.filter(function (id) { return d.answers[id] === undefined; });
    if (missing.length) {
      AS.confirm({ title: "Còn " + missing.length + " câu chưa trả lời", message: "Câu chưa trả lời được tính là sai. Bạn muốn nộp bài luôn hay quay lại làm tiếp?", ok: "Vẫn nộp bài", cancel: "Làm tiếp" })
        .then(function (yes) {
          if (yes) grade();
          else { var idx = d.ids.indexOf(missing[0]); var lg = el.querySelectorAll(".qz-q legend")[idx]; if (lg) { lg.setAttribute("tabindex", "-1"); lg.focus(); } }
        });
      return;
    }
    grade();
  }

  function grade() {
    var d = AS.data.quizDraft;
    var correct = d.ids.filter(function (id) { return d.answers[id] === qById(id).answer; }).length;
    var byTopic = {};
    d.ids.forEach(function (id) {
      var t = qById(id).topic; byTopic[t] = byTopic[t] || { c: 0, n: 0 };
      byTopic[t].n++; if (d.answers[id] === qById(id).answer) byTopic[t].c++;
    });
    var result = {
      id: AS.uid("q"), date: new Date().toISOString(), topic: d.topic, mode: d.mode || "full", total: d.ids.length, correct: correct,
      durationSec: Math.round((Date.now() - new Date(d.startedAt).getTime()) / 1000),
      ids: d.ids.slice(), orders: d.orders, answers: Object.assign({}, d.answers), byTopic: byTopic
    };
    hist().push(result);
    AS.data.quizDraft = null;
    AS.save();
    ui.reviewFilter = "all";
    paintResult(result);
    paintHistory();
    var h = $("#qz-res-h"); if (h) h.focus();
    announce("Đã nộp bài. Đúng " + correct + " trên " + result.total + " câu, điểm " + fmt10(score10(correct, result.total)) + " trên 10.");
  }

  /* =====================================================================
     Result
     ===================================================================== */
  function verdict(s) {
    if (s >= 8) return "Rất tốt. Hãy ôn lại sau vài ngày để kiểm tra trí nhớ dài hạn.";
    if (s >= 6.5) return "Khá. Xem lại các câu sai và tạo flashcard cho chúng.";
    if (s >= 5) return "Đạt mức trung bình. Nên ôn lại chủ đề yếu nhất trước khi làm lại.";
    return "Chưa đạt. Đọc giải thích từng câu, ôn bằng Active Recall rồi làm lại bài.";
  }

  function paintResult(r) {
    var s = score10(r.correct, r.total), wrong = r.ids.filter(function (id) { return r.answers[id] !== qById(id).answer; });
    var gauge = AS.gaugeSVG ? AS.gaugeSVG(s / 10, fmt10(s), "ĐIỂM / 10") : "";
    var topicsRows = Object.keys(r.byTopic).map(function (t) {
      var b = r.byTopic[t], lit = Math.round(b.c / b.n * 10);
      return '<li><span class="rc-subj">' + AS.esc(topicLabel(t)) + '</span><span class="fuel fuel--inline" aria-hidden="true">' +
        Array.apply(null, Array(10)).map(function (_, i) { return "<i" + (i < lit ? ' class="on"' : "") + "></i>"; }).join("") +
        '</span><span class="rc-frac mono">' + b.c + "/" + b.n + '</span><span class="sr-only"> câu đúng</span></li>';
    }).join("");

    $("#qz-main").innerHTML =
      '<section class="panel qz-result" aria-labelledby="qz-res-h">' +
      '<div class="qz-score">' +
      '<div class="qz-dial" role="img" aria-label="Điểm ' + fmt10(s) + ' trên 10">' + gauge + "</div>" +
      '<div class="qz-score-text"><p class="eyebrow">Kết quả · ' + AS.esc(attemptLabel(r)) + "</p>" +
      '<h2 id="qz-res-h" tabindex="-1">Đúng ' + r.correct + "/" + r.total + " câu</h2>" +
      "<p>" + verdict(s) + "</p>" +
      '<p class="qz-meta">Thời gian làm bài: ' + fmtDur(r.durationSec) + "</p></div></div>" +
      (Object.keys(r.byTopic).length > 1 ? '<ul class="rc-subjects qz-topic-res" aria-label="Kết quả theo chủ đề">' + topicsRows + "</ul>" : "") +
      '<div class="btn-row qz-actions">' +
      (wrong.length ? '<button class="btn btn--primary" type="button" id="qz-retry-wrong"><i data-lucide="rotate-ccw"></i>Làm lại ' + wrong.length + " câu sai</button>" : "") +
      '<button class="btn btn--secondary" type="button" id="qz-retry"><i data-lucide="repeat"></i>Làm lại bài này</button>' +
      '<button class="btn btn--secondary" type="button" id="qz-new"><i data-lucide="plus"></i>Bài mới</button>' +
      (wrong.length ? '<button class="btn btn--secondary" type="button" id="qz-cards"><i data-lucide="layers"></i>Tạo flashcard từ câu sai</button>' +
        '<button class="btn btn--secondary" type="button" id="qz-tutor"><i data-lucide="bot"></i>Sao chép prompt hỏi Gia sư AI</button>' : "") +
      "</div></section>" +

      '<section class="panel" aria-labelledby="qz-rev-h"><div class="panel-head"><h2 id="qz-rev-h">Xem lại bài làm</h2>' +
      '<div class="seg-ctl" role="group" aria-label="Lọc câu hỏi"><button type="button" data-rf="all">Tất cả (' + r.total + ')</button><button type="button" data-rf="wrong">Câu sai (' + wrong.length + ")</button></div></div>" +
      '<ol class="qz-list qz-review" id="qz-review"></ol></section>';

    paintReview(r);
    Array.prototype.forEach.call(el.querySelectorAll("[data-rf]"), function (b) {
      b.addEventListener("click", function () { ui.reviewFilter = b.getAttribute("data-rf"); paintReview(r); });
    });
    if ($("#qz-retry-wrong")) $("#qz-retry-wrong").addEventListener("click", function () { startTest(shuffle(wrong), r.topic, "wrong"); });
    $("#qz-retry").addEventListener("click", function () { startTest(shuffle(r.ids), r.topic, r.mode); });
    $("#qz-new").addEventListener("click", function () { paintSetup(); $("#qz-setup-h").setAttribute("tabindex", "-1"); $("#qz-setup-h").focus(); });
    if ($("#qz-cards")) $("#qz-cards").addEventListener("click", function (e) { cardsFromWrong(wrong); e.currentTarget.disabled = true; });
    if ($("#qz-tutor")) $("#qz-tutor").addEventListener("click", function () { tutorPrompt(r, wrong); });
    AS.refreshIcons();
  }

  function paintReview(r) {
    Array.prototype.forEach.call(el.querySelectorAll("[data-rf]"), function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-rf") === ui.reviewFilter)); });
    var html = r.ids.map(function (id, i) {
      var q = qById(id); if (!q) return "";
      var chosen = r.answers[id], ok = chosen === q.answer;
      if (ui.reviewFilter === "wrong" && ok) return "";
      var order = (r.orders && r.orders[i]) || q.options.map(function (_, k) { return k; });
      return '<li class="qz-item is-' + (ok ? "right" : "wrong") + '"><div class="rc-q qz-q">' +
        '<p class="qz-legend"><span class="qz-num mono">Câu ' + (i + 1) + '</span><span class="qz-flag qz-flag--' + (ok ? "ok" : "bad") + '"><i data-lucide="' + (ok ? "check-circle-2" : "x-circle") + '"></i>' +
        (ok ? "Đúng" : chosen === undefined ? "Chưa trả lời" : "Sai") + "</span>" + AS.esc(q.q) + "</p>" +
        '<div class="opts">' + order.map(function (oi, k) {
          var cls = oi === q.answer ? " is-right" : oi === chosen ? " is-wrong" : "";
          var flag = oi === q.answer ? '<span class="opt-flag"><i data-lucide="check"></i>Đáp án đúng</span>' : oi === chosen ? '<span class="opt-flag"><i data-lucide="x"></i>Bạn chọn</span>' : "";
          return '<div class="opt opt--static' + cls + '"><span class="opt-key">' + "ABCD"[k] + '</span><span class="opt-text">' + AS.esc(q.options[oi]) + "</span>" + flag + "</div>";
        }).join("") + "</div>" +
        '<p class="qz-explain"><b>Giải thích:</b> ' + AS.esc(q.explain) + "</p></div></li>";
    }).join("");
    $("#qz-review").innerHTML = html || '<li class="empty-line">Không có câu sai. Làm tốt lắm!</li>';
    AS.refreshIcons();
  }

  function cardsFromWrong(wrong) {
    var existing = {}; AS.data.flashcards.forEach(function (c) { existing[c.front] = true; });
    var added = 0, now = new Date().toISOString();
    wrong.forEach(function (id) {
      var q = qById(id); if (existing[q.q]) return;
      AS.data.flashcards.push({ id: AS.uid("c"), subject: topicLabel(q.topic), front: q.q, back: q.options[q.answer] + ". " + q.explain, sample: false, status: "new", known: 0, unknown: 0, lastReviewedAt: null, createdAt: now, updatedAt: now });
      added++;
    });
    AS.save();
    AS.toast(added ? "Đã tạo " + added + " flashcard từ câu sai. Ôn chúng ở trang Active Recall." : "Các câu sai này đã có flashcard.", added ? "ok" : "");
  }

  function tutorPrompt(r, wrong) {
    var lines = ["Bạn là AutoStudy AI – Gia sư học tập thông minh. Tôi vừa làm bài trắc nghiệm luyện tập (chủ đề: " + topicLabel(r.topic) + ") và sai " + wrong.length + "/" + r.total + " câu.", "",
      "Các câu tôi làm sai:"];
    wrong.forEach(function (id, i) {
      var q = qById(id), ch = r.answers[id];
      lines.push((i + 1) + ". " + q.q, "   Tôi chọn: " + (ch === undefined ? "(không trả lời)" : q.options[ch]), "   Đáp án đúng: " + q.options[q.answer]);
    });
    lines.push("", "Hãy giúp tôi hiểu vì sao mình sai:",
      "- Với từng câu, trước tiên hỏi tôi vì sao tôi chọn như vậy, rồi dùng câu hỏi gợi mở để tôi tự nhận ra chỗ hiểu nhầm.",
      "- Sau đó giải thích ngắn gọn bằng ví dụ gần với ngành Công nghệ kỹ thuật ô tô.",
      "- Cuối cùng tạo 3 câu hỏi Active Recall để tôi tự kiểm tra lại. Không bịa nguồn tham khảo.");
    AS.copyText(lines.join("\n")).then(function () {
      AS.toast("Đã sao chép prompt. Dán vào Gia sư AI" + (AS.gptUrl() ? "." : " (hoặc ChatGPT, vì chưa cấu hình đường dẫn GPT)."), "ok");
    }, function () { AS.toast("Trình duyệt chặn sao chép.", "error"); });
  }

  /* =====================================================================
     History
     ===================================================================== */
  function paintHistory() {
    var list = hist().slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var box = $("#qz-hist");
    if (chart) { chart.destroy(); chart = null; }
    if (!list.length) { box.innerHTML = '<p class="empty-line">Chưa có lần kiểm tra nào. Điểm của bạn sẽ xuất hiện ở đây sau khi nộp bài.</p>'; return; }
    var recent = list.slice(0, 10).reverse();
    box.innerHTML =
      (recent.length >= 2 ? '<div class="chart-box qz-chart"><canvas id="qz-canvas" role="img" aria-label="Biểu đồ điểm ' + recent.length + ' lần kiểm tra gần nhất: ' +
        recent.map(function (h) { return fmt10(score10(h.correct, h.total)); }).join(", ") + '"></canvas></div>' : "") +
      '<div class="table-wrap" tabindex="0" role="region" aria-labelledby="qz-hist-h"><table class="data-table qz-table"><caption class="sr-only">Các lần kiểm tra, mới nhất trước</caption><thead><tr>' +
      '<th scope="col">Ngày</th><th scope="col">Chủ đề</th><th scope="col">Đúng</th><th scope="col">Điểm /10</th><th scope="col">Thời gian (phút:giây)</th><th scope="col"><span class="sr-only">Thao tác</span></th></tr></thead><tbody>' +
      list.map(function (h) {
        var d = new Date(h.date);
        return "<tr><td class=\"mono\">" + AS.pad(d.getDate()) + "/" + AS.pad(d.getMonth() + 1) + " " + AS.pad(d.getHours()) + ":" + AS.pad(d.getMinutes()) + "</td>" +
          "<td>" + AS.esc(attemptLabel(h)) + '</td><td class="mono">' + h.correct + "/" + h.total + '</td><td class="mono"><b>' + fmt10(score10(h.correct, h.total)) + "</b></td>" +
          '<td class="mono">' + Math.floor(h.durationSec / 60) + ":" + AS.pad(h.durationSec % 60) + "</td>" +
          '<td class="qz-row-actions"><button class="btn btn--quiet" type="button" data-view-result="' + h.id + '">Xem lại</button>' +
          '<button class="icon-btn icon-btn--danger" type="button" data-del-result="' + h.id + '" aria-label="Xóa lần kiểm tra ngày ' + AS.pad(d.getDate()) + "/" + AS.pad(d.getMonth() + 1) + '"><i data-lucide="x"></i></button></td></tr>';
      }).join("") + "</tbody></table></div>";
    box.onclick = function (e) {
      var b;
      if ((b = e.target.closest("[data-view-result]"))) {
        var r = hist().filter(function (h) { return h.id === b.getAttribute("data-view-result"); })[0];
        if (AS.data.quizDraft) { AS.toast("Bạn đang làm dở một bài. Nộp hoặc hủy bài đó trước khi xem lại.", "error"); return; }
        ui.reviewFilter = "all"; paintResult(r); $("#qz-res-h").focus(); return;
      }
      if ((b = e.target.closest("[data-del-result]"))) {
        var id = b.getAttribute("data-del-result");
        AS.confirm({ title: "Xóa lần kiểm tra này?", message: "Điểm và bài làm của lần này sẽ bị xóa khỏi lịch sử. Không thể hoàn tác.", ok: "Xóa", danger: true }).then(function (yes) {
          if (!yes) return;
          AS.data.quizHistory = hist().filter(function (h) { return h.id !== id; });
          AS.save(); AS.toast("Đã xóa một lần kiểm tra."); paintHistory(); $("#qz-hist-h").setAttribute("tabindex", "-1"); $("#qz-hist-h").focus();
        });
      }
    };
    if (recent.length >= 2) drawChart(recent);
    AS.refreshIcons();
  }

  function cssVar(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  function drawChart(recent) {
    if (!window.Chart) return;
    var text = cssVar("--text-muted"), grid = cssVar("--border"), blue = cssVar("--primary");
    chart = new window.Chart($("#qz-canvas"), {
      type: "line",
      data: {
        labels: recent.map(function (h) { var d = new Date(h.date); return AS.pad(d.getDate()) + "/" + AS.pad(d.getMonth() + 1); }),
        datasets: [{ label: "Điểm", data: recent.map(function (h) { return score10(h.correct, h.total); }), borderColor: blue, backgroundColor: blue, borderWidth: 2, pointRadius: 4, pointHoverRadius: 6, tension: 0 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        animation: matchMedia("(prefers-reduced-motion: reduce)").matches ? false : { duration: 300 },
        interaction: { mode: "index", intersect: false },
        plugins: { legend: { display: false }, tooltip: { displayColors: false, callbacks: {
          title: function (c) { var h = recent[c[0].dataIndex]; return attemptLabel(h) + " · " + c[0].label; },
          label: function (c) { var h = recent[c.dataIndex]; return fmt10(c.parsed.y) + "/10 (đúng " + h.correct + "/" + h.total + ")"; } } } },
        scales: {
          x: { grid: { display: false }, ticks: { color: text, maxRotation: 0, autoSkip: true }, border: { color: grid } },
          y: { min: 0, max: 10, ticks: { stepSize: 2, color: text, font: { family: "JetBrains Mono", size: 11 } }, grid: { color: grid }, border: { display: false } }
        }
      }
    });
  }
  window.addEventListener("autostudy:theme", function () {
    if (el && el.isConnected && $("#qz-canvas")) paintHistory();
  });

  function exportCSV() {
    if (!hist().length) { AS.toast("Chưa có lần kiểm tra nào để xuất.", "error"); return; }
    var rows = [["Ngày giờ", "Chủ đề", "Số câu", "Số câu đúng", "Điểm /10", "Thời gian (giây)", "Câu sai (mã câu)"]];
    hist().forEach(function (h) {
      var d = new Date(h.date);
      rows.push([AS.fmtDate(AS.toISODate(d)) + " " + AS.pad(d.getHours()) + ":" + AS.pad(d.getMinutes()), attemptLabel(h), h.total, h.correct, fmt10(score10(h.correct, h.total)), h.durationSec,
        h.ids.filter(function (id) { return h.answers[id] !== (qById(id) || {}).answer; }).join(" ")]);
    });
    AS.download("autostudy-kiem-tra-" + AS.toISODate(new Date()) + ".csv", AS.toCSV(rows), "text/csv;charset=utf-8");
    AS.toast("Đã xuất " + hist().length + " lần kiểm tra ra tệp CSV.", "ok");
  }
  function clearHistory() {
    if (!hist().length) { AS.toast("Lịch sử đang trống."); return; }
    AS.confirm({ title: "Xóa toàn bộ lịch sử kiểm tra?", message: hist().length + " lần kiểm tra sẽ bị xóa khỏi trình duyệt này. Không thể hoàn tác.", ok: "Xóa lịch sử", danger: true }).then(function (yes) {
      if (!yes) return; AS.data.quizHistory = []; AS.save(); AS.toast("Đã xóa lịch sử kiểm tra."); paintHistory(); if (!AS.data.quizDraft) paintSetup();
    });
  }

  AS.modules["kiem-tra"] = { title: "Kiểm tra kiến thức", render: render, destroy: function () { if (chart) { chart.destroy(); chart = null; } el = null; } };
})();
