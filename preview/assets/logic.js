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

  function scoreQuiz(quiz, answers) {
    var correct = 0;
    quiz.forEach(function (q, i) { if (answers[i] === q.answer) correct++; });
    return correct;
  }

  /* التقدم = نصف لكل جلسة عند إتمام المادة، ونصف عند أداء الاختبار */
  function computeProgress(course, state) {
    var all = course.sessions || [];
    /* الجلسات التي لها اختبار فقط تدخل في حساب التقدم
       (جلسة بلا كتاب لا مادة لها ولا أسئلة، فلا تحسب) */
    var sessions = all.filter(function (s) { return (s.phase !== 'pre' && s.phase !== 'post' && s.phase !== 'premat') && ((s.quiz && s.quiz.length > 0) || s.hasTest); });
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
    computeProgress: computeProgress,
    fmtClock: fmtClock
  };

  root.QUIZORA_LOGIC = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
