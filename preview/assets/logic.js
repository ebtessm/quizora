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

  /* ------------------------------- أنواع الأسئلة ------------------------------- */
  var QTYPE_NAMES = {
    single: 'اختيار من متعدد',
    tf: 'صح أم خطأ',
    fill: 'أكمل الفراغ',
    order: 'رتب الخطوات',
    multi: 'اختيار متعدد الإجابات',
    drag: 'السحب والإفلات'
  };
  var QTYPE_ORDER = ['single', 'tf', 'fill', 'multi', 'order', 'drag'];

  function qType(q) {
    var t = q && q.type ? String(q.type) : 'single';
    return QTYPE_NAMES[t] ? t : 'single';
  }

  /* توحيد النص قبل مقارنة إجابة «أكمل الفراغ»: التشكيل والتطويل والهمزات
     والتاء المربوطة والياء والألف المقصورة وحالة الحروف والمسافات الزائدة.
     نفس القواعد مطبقة في قاعدة البيانات داخل الدالة dbo.qz_NormAnswer. */
  function normText(v) {
    var s = String(v === null || v === undefined ? '' : v);
    /* علامات الاتجاه والمحارف الصفرية التي تصل مع النسخ من صفحة أو مستند */
    s = s.replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '');
    /* أي وسم HTML وصل مع النص لا يدخل في المقارنة */
    s = s.replace(/<[a-zA-Z\/][^>]*>/g, ' ');
    s = s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
    s = s.replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627');
    s = s.replace(/\u0649/g, '\u064A');
    s = s.replace(/\u0626/g, '\u064A');
    s = s.replace(/\u0624/g, '\u0648');
    s = s.replace(/\u0629/g, '\u0647');
    s = s.replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); });
    s = s.replace(/\s+/g, ' ').replace(/^ | $/g, '');
    return s.toLowerCase();
  }

  /* مفتاح مقارنة «أكمل الفراغ»: بعد التوحيد نتجاهل + و - و _ والمسافات،
     فيتساوى ctrl+c و Ctrl+C و ctrl + c و ctrl c. */
  function fillKey(v) {
    return normText(v).replace(/[+\-_\s]/g, '');
  }

  /* أكثر من صيغة مقبولة للإجابة النصية تفصل بينها علامة | */
  function fillAccepted(q) {
    return String(q && q.answer === null || q && q.answer === undefined ? '' : (q && q.answer))
      .split('|').map(normText).filter(function (x) { return x !== ''; });
  }

  function isBlank(v) {
    if (v === null || v === undefined) return true;
    if (typeof v === 'string' && v.replace(/\s+/g, '') === '') return true;
    if (Array.isArray(v) && v.length === 0) return true;
    return false;
  }

  function isAnswered(q, v) {
    var t = qType(q);
    if (t === 'fill') return !isBlank(v);
    if (t === 'multi') return Array.isArray(v) && v.length > 0;
    if (t === 'order') return Array.isArray(v) && v.length === (q.options || []).length;
    if (t === 'drag') return Array.isArray(v) && v.length === (q.items || []).length;
    return v !== null && v !== undefined;
  }

  function sameSet(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b)) return false;
    if (a.length !== b.length) return false;
    var x = a.map(Number).sort(function (m, n) { return m - n; });
    var y = b.map(Number).sort(function (m, n) { return m - n; });
    for (var i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
    return true;
  }

  function sameSeq(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b)) return false;
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (Number(a[i]) !== Number(b[i])) return false;
    return true;
  }

  /* هل إجابة المتدرب صحيحة؟ q.answer شكلها: رقم (single/tf)، نص (fill)،
     مصفوفة أرقام (multi/order)، ومصفوفة مجموعات بمحاذاة q.items (drag). */
  function isCorrect(q, v) {
    var t = qType(q);
    if (t === 'fill') {
      var given = normText(v);
      if (given === '') return false;
      var givenKey = fillKey(v);
      var ok = String(q.answer === null || q.answer === undefined ? '' : q.answer)
        .split('|').map(normText);
      for (var i = 0; i < ok.length; i++) {
        if (ok[i] === '') continue;
        if (ok[i] === given) return true;
        if (givenKey !== '' && fillKey(ok[i]) === givenKey) return true;
      }
      return false;
    }
    if (t === 'multi') return sameSet(v, q.answer);
    if (t === 'order') return sameSeq(v, q.answer);
    if (t === 'drag') return dragResult(q, v).ok;
    if (isBlank(v)) return false;
    return Number(v) === Number(q.answer);
  }

  /* نتيجة السحب: عدد العناصر التي وصلت إلى مجموعتها */
  function dragResult(q, v) {
    var items = q.items || [];
    var placed = Array.isArray(v) ? v : [];
    var right = 0, total = items.length;
    items.forEach(function (it, i) {
      if (placed[i] !== null && placed[i] !== undefined && Number(placed[i]) === Number(it.g)) right++;
    });
    return { right: right, total: total, ok: total > 0 && right === total };
  }

  /* ترتيب الخطوات: ما اختاره المتدرب، أو الترتيب المعروض كما هو */
  function orderSeq(q, v) {
    var n = (q.options || []).length;
    if (Array.isArray(v) && v.length === n) return v.slice();
    var base = [];
    for (var i = 0; i < n; i++) base.push(i);
    return base;
  }

  function correctSet(q) {
    var t = qType(q);
    if (t === 'multi' || t === 'order') return (Array.isArray(q.answer) ? q.answer : []).map(Number);
    return [Number(q.answer)];
  }

  function letters() { return ['أ', 'ب', 'ج', 'د', 'ه', 'و', 'ز', 'ح']; }

  /* نص مقروء لإجابة (إجابة المتدرب أو الإجابة الصحيحة) بأي نوع */
  function answerText(q, v) {
    var t = qType(q);
    var L = letters();
    if (isBlank(v) && t !== 'drag') return 'لم يجب';
    if (t === 'fill') return String(v);
    if (t === 'multi') {
      return (Array.isArray(v) ? v : []).map(function (k) { return q.options[k]; }).filter(Boolean).join(' · ');
    }
    if (t === 'order') {
      return (Array.isArray(v) ? v : []).map(function (k, i) { return (i + 1) + ') ' + q.options[k]; }).join('   ');
    }
    if (t === 'drag') {
      var placed = Array.isArray(v) ? v : [];
      var out = (q.items || []).map(function (it, i) {
        var g = placed[i];
        var name = (g === null || g === undefined) ? 'بدون مجموعة' : (q.groups[g] || 'بدون مجموعة');
        return it.t + ' ← ' + name;
      });
      return out.length ? out.join(' · ') : 'لم يجب';
    }
    if (v === null || v === undefined) return 'لم يجب';
    return (L[v] || (Number(v) + 1)) + ' — ' + q.options[v];
  }

  function correctText(q) {
    /* نص المفتاح الجاهز من السيرفر (كل الأنواع) — بيمنع «لم يجب» المضلّلة */
    if (q && q.keyMissing) return 'مفتاح هذا السؤال غير مسجل في بنك الأسئلة — بلّغي المدربة';
    if (q && q.keyText) return String(q.keyText);
    var t = qType(q);
    if (t === 'drag') {
      return (q.items || []).map(function (it) { return it.t + ' ← ' + (q.groups[it.g] || ''); }).join(' · ');
    }
    return answerText(q, q.answer);
  }

  /* الأنواع التي تحتاج تأكيدا قبل كشف الإجابة */
  function needsConfirm(q) {
    var t = qType(q);
    return t === 'multi' || t === 'fill' || t === 'order' || t === 'drag';
  }

  /* شكل الإجابة المرسل إلى الخادم — نفس شكل النسخة القديمة:
     single/tf: {chosen: رقم} · fill: {text: نص} · multi/order/drag: {chosen: [أرقام]} */
  function answerPayload(q, v) {
    var t = qType(q);
    if (t === 'fill') return { question_id: q.id, text: typeof v === 'string' ? v : '' };
    if (t === 'multi' || t === 'order' || t === 'drag') {
      return { question_id: q.id, chosen: Array.isArray(v) ? v : [] };
    }
    return { question_id: q.id, chosen: (v === null || v === undefined) ? null : Number(v) };
  }

  function scoreQuiz(quiz, answers) {
    var correct = 0;
    (quiz || []).forEach(function (q, i) { if (isCorrect(q, answers[i])) correct++; });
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

  /* أقصى زمن منطقي للمحاولة: ٤ ساعات. بيمنع تسجيل زمن مستحيل لو المسودة
     اترجعت بعد يوم أو ساعة الجهاز اتغيّرت. */
  var MAX_ATTEMPT_SECONDS = 4 * 60 * 60;
  function clampSeconds(sec) {
    var s = Math.round(Number(sec) || 0);
    if (s < 0) s = 0;
    return s > MAX_ATTEMPT_SECONDS ? MAX_ATTEMPT_SECONDS : s;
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
    fmtClock: fmtClock,
    clampSeconds: clampSeconds,
    MAX_ATTEMPT_SECONDS: MAX_ATTEMPT_SECONDS,
    QTYPE_NAMES: QTYPE_NAMES,
    QTYPE_ORDER: QTYPE_ORDER,
    qType: qType,
    normText: normText,
    fillKey: fillKey,
    fillAccepted: fillAccepted,
    isAnswered: isAnswered,
    isCorrect: isCorrect,
    dragResult: dragResult,
    orderSeq: orderSeq,
    correctSet: correctSet,
    answerText: answerText,
    correctText: correctText,
    needsConfirm: needsConfirm,
    answerPayload: answerPayload
  };

  root.QUIZORA_LOGIC = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
