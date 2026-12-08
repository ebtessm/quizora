/* منطق نقي بلا DOM — يمكن اختباره من node مباشرة. */
(function (root) {
  'use strict';

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* تاريخ محلي بصيغة YYYY-MM-DD */
  function isoDate(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  /* هل الجلسة مفتوحة؟ القاعدة الافتراضية: من بداية يوم الجلسة.
     rule = 'time' تفتحها من وقت المحاضرة (startTime بصيغة HH:MM). */
  function isUnlocked(session, todayISO, nowMinutes, rule) {
    if (!session || !session.date) return false;
    if (todayISO > session.date) return true;
    if (todayISO < session.date) return false;
    if (rule === 'time' && session.startTime) {
      var parts = session.startTime.split(':');
      var start = parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
      return nowMinutes >= start;
    }
    return true;
  }

  function sessionState(state, id) {
    if (!state || !state.sessions) return {};
    return state.sessions[String(id)] || {};
  }

  function materialDone(state, id) {
    return !!(sessionState(state, id).material && sessionState(state, id).material.done);
  }

  function attemptsOf(state, id) {
    var s = sessionState(state, id);
    return Array.isArray(s.attempts) ? s.attempts : [];
  }

  function bestScore(state, id) {
    var best = null;
    attemptsOf(state, id).forEach(function (a) {
      if (!best || a.score > best.score) best = a;
    });
    return best;
  }

  /* تطبيع نص الإجابة: نفس قواعد الدالة normalize_answer في قاعدة البيانات */
  function normalizeAnswer(t) {
    return String(t === null || t === undefined ? '' : t)
      .toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/\s+/g, ' ')
      .replace(/^ | $/g, '');
  }

  function toInts(v) {
    if (!Array.isArray(v)) return [];
    return v.map(Number).filter(function (n) { return isFinite(n) && Math.floor(n) === n; });
  }

  /* هل إجابة المتدرب صحيحة؟ نفس منطق قاعدة البيانات: درجة كاملة أو لا شيء */
  function isCorrect(q, given) {
    var type = q.type || 'single';
    if (type === 'fill') {
      var got = normalizeAnswer(given);
      if (!got) return false;
      var list = [q.answer].concat(q.accepted || []);
      return list.some(function (a) { return normalizeAnswer(a) === got; });
    }
    if (type === 'multi') {
      var a = toInts(given).slice().sort(function (x, y) { return x - y; });
      var b = toInts(q.answer).slice().sort(function (x, y) { return x - y; });
      if (!b.length || a.length !== b.length) return false;
      return a.every(function (x, i) { return x === b[i]; });
    }
    if (type === 'order') {
      var x1 = toInts(given), y1 = toInts(q.answer);
      if (!y1.length || x1.length !== y1.length) return false;
      return x1.every(function (x, i) { return x === y1[i]; });
    }
    if (given === null || given === undefined || given === '') return false;
    return Number(given) === Number(q.answer);
  }

  function scoreQuiz(quiz, answers) {
    var correct = 0;
    quiz.forEach(function (q, i) { if (isCorrect(q, answers[i])) correct++; });
    return correct;
  }

  /* التقدم = نصف لكل جلسة عند إتمام المادة، ونصف عند أداء الاختبار */
  function computeProgress(course, state) {
    var all = course.sessions || [];
    /* الجلسات التي لها اختبار فقط تدخل في حساب التقدم
       (جلسة بلا كتاب لا مادة لها ولا أسئلة، فلا تحسب) */
    var sessions = all.filter(function (s) { return (s.quiz && s.quiz.length > 0) || s.hasTest; });
    var total = sessions.length;
    var units = 0, materialCount = 0, testCount = 0, sumScores = 0, sumTotals = 0, fullDone = 0;
    sessions.forEach(function (s) {
      var m = materialDone(state, s.id);
      var at = attemptsOf(state, s.id);
      if (m) { units += 1; materialCount++; }
      if (at.length) { units += 1; testCount++; }
      if (m && at.length) fullDone++;
      var b = bestScore(state, s.id);
      if (b) { sumScores += b.score; sumTotals += b.total; }
    });
    var pct = total ? Math.round((units / (total * 2)) * 100) : 0;
    return {
      pct: pct,
      doneSessions: fullDone,
      totalSessions: total,
      materialCount: materialCount,
      testCount: testCount,
      remaining: total - fullDone,
      average: sumTotals ? Math.round((sumScores / sumTotals) * 100) : null
    };
  }

  function fmtClock(totalSeconds) {
    var s = Math.max(0, Math.floor(totalSeconds));
    return pad(Math.floor(s / 60)) + ':' + pad(s % 60);
  }

  var api = {
    isoDate: isoDate,
    isUnlocked: isUnlocked,
    materialDone: materialDone,
    attemptsOf: attemptsOf,
    bestScore: bestScore,
    scoreQuiz: scoreQuiz,
    isCorrect: isCorrect,
    normalizeAnswer: normalizeAnswer,
    computeProgress: computeProgress,
    fmtClock: fmtClock
  };

  root.QUIZORA_LOGIC = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
