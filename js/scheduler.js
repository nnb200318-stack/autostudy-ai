/*
 * AutoStudy AI — công cụ lập lịch tự động.
 * ĐÂY LÀ THUẬT TOÁN DỰA TRÊN QUY TẮC, KHÔNG PHẢI AI.
 *
 * Quy tắc:
 *  1. Chỉ xếp nhiệm vụ chưa xong, còn hạn, có thời gian dự kiến.
 *  2. Thứ tự: hạn gần nhất trước → ưu tiên cao trước → tạo sớm trước.
 *  3. Chỉ dùng khung giờ rảnh sinh viên đã nhập; bỏ qua phần giờ đã trôi qua của hôm nay.
 *  4. Mỗi khối học tối đa 50 phút, tối thiểu 15 phút; nghỉ 10 phút giữa hai khối liền nhau.
 *  5. Không xếp sau hạn của nhiệm vụ; không bao giờ xếp hai khối trùng giờ.
 *  6. Phần không xếp kịp được báo lại, không tự ép vào giờ khác.
 */
(function () {
  "use strict";
  var MAX_BLOCK = 50, MIN_BLOCK = 15, BREAK = 10, HORIZON_DAYS = 90;

  function plan(data, now) {
    var AS = window.AS;
    now = now || new Date();
    var start = AS.parseDate(now);
    var nowMin = now.getHours() * 60 + now.getMinutes();

    var tasks = data.tasks.filter(function (t) {
      return !t.done && AS.parseDate(t.due) && Number(t.estimate) > 0 && AS.parseDate(t.due) >= start;
    }).sort(function (a, b) {
      var d = AS.parseDate(a.due) - AS.parseDate(b.due);
      if (d) return d;
      var p = AS.PRIORITY[a.priority].rank - AS.PRIORITY[b.priority].rank;
      if (p) return p;
      return String(a.createdAt).localeCompare(String(b.createdAt));
    });

    var lastDue = tasks.reduce(function (m, t) { var d = AS.parseDate(t.due); return d > m ? d : m; }, start);
    var days = Math.min(AS.diffDays(start, lastDue), HORIZON_DAYS);

    // build the free-slot timeline: [{date, start, end, cursor}]
    var slots = [];
    for (var i = 0; i <= days; i++) {
      var date = AS.addDays(start, i);
      var dayKey = AS.weekday(date);
      (data.availability[dayKey] || []).slice().sort(function (a, b) { return AS.toMin(a.start) - AS.toMin(b.start); })
        .forEach(function (s) {
          var s0 = AS.toMin(s.start), s1 = AS.toMin(s.end);
          if (i === 0) s0 = Math.max(s0, Math.ceil(nowMin / 5) * 5); // skip time already passed today
          if (s1 - s0 >= MIN_BLOCK) slots.push({ date: date, iso: AS.toISODate(date), start: s0, end: s1, cursor: s0 });
        });
    }

    var totalFree = slots.reduce(function (s, x) { return s + (x.end - x.start); }, 0);
    var blocks = [], unplaced = [], totalNeeded = 0;

    tasks.forEach(function (t) {
      var remaining = Math.round(Number(t.estimate));
      totalNeeded += remaining;
      var due = AS.parseDate(t.due);
      for (var k = 0; k < slots.length && remaining > 0; k++) {
        var s = slots[k];
        if (s.date > due) break;
        while (remaining > 0) {
          var free = s.end - s.cursor;
          if (free < MIN_BLOCK) break;
          var len = Math.min(remaining, MAX_BLOCK, free);
          // don't leave a useless remainder smaller than MIN_BLOCK when it can be avoided
          if (remaining - len > 0 && remaining - len < MIN_BLOCK && len - MIN_BLOCK >= MIN_BLOCK) len -= MIN_BLOCK;
          if (len < MIN_BLOCK && remaining >= MIN_BLOCK) break;
          blocks.push({
            id: AS.uid("b"), taskId: t.id, date: s.iso,
            start: AS.fromMin(s.cursor), end: AS.fromMin(s.cursor + len)
          });
          remaining -= len;
          s.cursor += len + BREAK;
        }
      }
      if (remaining > 0) unplaced.push({ taskId: t.id, minutes: remaining });
    });

    var skippedOverdue = data.tasks.filter(function (t) { return !t.done && AS.parseDate(t.due) && AS.parseDate(t.due) < start; })
      .map(function (t) { return t.id; });

    return {
      blocks: blocks,
      meta: {
        generatedAt: new Date().toISOString(),
        unplaced: unplaced,
        overdue: skippedOverdue,
        totalFree: totalFree,
        totalNeeded: totalNeeded
      }
    };
  }

  window.AutoScheduler = { plan: plan, rules: { MAX_BLOCK: MAX_BLOCK, MIN_BLOCK: MIN_BLOCK, BREAK: BREAK } };
})();
