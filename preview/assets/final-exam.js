/* ============================================================================
   مواهب — الاختبار المجمع الشخصي
   كل متدرب يأخذ أسئلة من أخطائه هو في المواد كلها.
   التصحيح في قاعدة البيانات (السيرفر)، والصفحة تعرض الدرجة والنتيجة فقط.
   ============================================================================ */
(function (root) {
  'use strict';
  var L = root.QUIZORA_LOGIC;
  var MINUTES = 25;          /* مدة الاختبار */
  var LIMIT = 20;            /* عدد الأسئلة المطلوب */
  var LAST_KEY = 'qz-final-last';

  var api = null;
  var exam = null;           /* {stats, questions} */
  var answers = [];
  var state = { code: '', running: false, deadline: null, submitted: null, timer: null };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function escAttr(s) { return esc(s).replace(/'/g, '&#39;'); }
  function toast(msg) {
    var t = $('feToast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(function () { t.classList.remove('show'); }, 2800);
  }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function loadJSON(k) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  function fmtClock(sec) {
    var s = Math.max(0, Math.round(sec));
    var m = Math.floor(s / 60);
    return (m < 10 ? '0' : '') + m + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
  }

  /* ------------------------------ العرض ------------------------------ */
  function optionsHtml(q, v, rev) {
    var t = L.qType(q);
    var letters = ['أ', 'ب', 'ج', 'د', 'ه', 'و', 'ز', 'ح'];
    function mark(k) {
      if (!rev) return '';
      var right = L.correctSet(q).indexOf(Number(k)) >= 0;
      var chosen = Array.isArray(v) ? v.map(Number).indexOf(Number(k)) >= 0 : (v !== null && v !== undefined && Number(v) === Number(k));
      if (chosen) return right ? ' correct picked' : ' wrong picked';
      return right ? ' correct' : '';
    }
    if (t === 'tf') {
      var labels = (q.options && q.options.length === 2) ? q.options : ['صح', 'خطأ'];
      return '<div class="options tf-options">' + labels.map(function (o, k) {
        return '<button type="button" class="option' + (v === k ? ' selected' : '') + mark(k) + '" data-opt="' + k + '"' + (rev ? ' disabled' : '') + '>' +
          '<span class="letter">' + (k === 0 ? '✓' : '✗') + '</span><span>' + esc(o) + '</span></button>';
      }).join('') + '</div>';
    }
    if (t === 'fill') {
      return '<div class="fill-box"><input type="text" class="fe-fill" autocomplete="off" spellcheck="false" dir="auto"' +
        ' placeholder="اكتب إجابتك"' + (rev ? ' readonly' : '') + ' value="' + escAttr(typeof v === 'string' ? v : '') + '"></div>';
    }
    if (t === 'multi') {
      var chosen = Array.isArray(v) ? v : [];
      return '<div class="options multi-options">' + (q.options || []).map(function (o, k) {
        var sel = chosen.indexOf(k) >= 0;
        return '<button type="button" class="option' + (sel ? ' selected' : '') + mark(k) + '" data-multi="' + k + '"' + (rev ? ' disabled' : '') + '>' +
          '<span class="letter">' + (sel ? '✓' : '') + '</span><span>' + esc(o) + '</span></button>';
      }).join('') + '</div>';
    }
    if (t === 'order') {
      var seq = L.orderSeq(q, v);
      return '<ol class="order-list' + (rev ? (L.isCorrect(q, v) ? ' right' : ' wrong') : '') + '">' + seq.map(function (idx, pos) {
        return '<li class="order-item">' +
          '<span class="order-no">' + (pos + 1) + '</span>' +
          '<span class="order-text">' + esc(q.options[idx]) + '</span>' +
          '<span class="order-btns">' +
            '<button type="button" class="order-btn" data-move="up" data-pos="' + pos + '"' + (rev || pos === 0 ? ' disabled' : '') + ' aria-label="أعلى">▲</button>' +
            '<button type="button" class="order-btn" data-move="down" data-pos="' + pos + '"' + (rev || pos === seq.length - 1 ? ' disabled' : '') + ' aria-label="أسفل">▼</button>' +
          '</span></li>';
      }).join('') + '</ol>';
    }
    if (t === 'drag') return dragBoard(q, v, rev);
    return '<div class="options">' + (q.options || []).map(function (o, k) {
      return '<button type="button" class="option' + (v === k ? ' selected' : '') + mark(k) + '" data-opt="' + k + '"' + (rev ? ' disabled' : '') + '>' +
        '<span class="letter">' + (letters[k] || (k + 1)) + '</span><span>' + esc(o) + '</span></button>';
    }).join('') + '</div>';
  }

  function dragBoard(q, v, rev) {
    var items = q.items || [];
    var placed = Array.isArray(v) ? v : [];
    var pool = [];
    for (var i = 0; i < items.length; i++) {
      if (placed[i] === null || placed[i] === undefined) pool.push(i);
    }
    function inZone(idx, gi) { var g = placed[idx]; return g !== null && g !== undefined && Number(g) === Number(gi); }
    function chip(idx) {
      var it = items[idx];
      var cls = 'drag-item';
      if (rev) cls += inZone(idx, it.g) ? ' ok' : ' no';
      return '<button type="button" class="' + cls + '" data-item="' + idx + '"' + (rev ? ' disabled' : '') + '>' + esc(it.t) + '</button>';
    }
    var poolHtml = pool.length ? pool.map(chip).join('') : '<span class="dz-empty">لا عناصر متبقية</span>';
    var zones = (q.groups || []).map(function (g, gi) {
      var inside = [];
      for (var k = 0; k < items.length; k++) if (inZone(k, gi)) inside.push(k);
      return '<div class="dz" data-zone="' + gi + '">' +
        '<div class="dz-head">' + esc(g) + '</div>' +
        '<div class="dz-body">' + (inside.length ? inside.map(chip).join('') : '<span class="dz-empty">—</span>') + '</div></div>';
    }).join('');
    return '<div class="drag-wrap" id="dragBoard">' +
      '<div class="drag-pool">' + poolHtml + '</div>' +
      '<div class="drag-zones">' + zones + '</div>' +
      (!rev ? '<div class="drag-hint">اسحب العنصر إلى مجموعته، أو اختر العنصر ثم اضغط المجموعة.</div>' : '') + '</div>';
  }

  /* ------------------------------ الشاشات ------------------------------ */
  function renderGate(msg) {
    $('feApp').innerHTML =
      '<div class="fe-card fe-gate">' +
        '<h1>الاختبار المجمع النهائي</h1>' +
        '<p>اختبار شخصي يُبنى من الأسئلة التي أخطأت فيها أنت في اختبارات الجلسات، موزّعة على كل المواد.</p>' +
        (msg ? '<div class="fe-error">' + esc(msg) + '</div>' : '') +
        '<label>كود المتدرب<input type="text" id="feCode" dir="ltr" maxlength="6" autocomplete="off" placeholder="XXXXXX"></label>' +
        '<button class="btn btn-primary" id="feStart">ابدأ الاختبار</button>' +
        '<p class="fe-hint"><a href="index.html">الرجوع إلى البوابة</a></p>' +
      '</div>';
    var btn = $('feStart');
    btn.addEventListener('click', function () {
      var c = ($('feCode').value || '').trim().toUpperCase();
      if (c.length < 4) { renderGate('اكتب كود المتدرب أولًا.'); return; }
      state.code = c;
      btn.disabled = true; btn.textContent = 'جار التجهيز…';
      loadExam();
    });
    var inp = $('feCode');
    if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') btn.click(); });
  }

  function loadExam() {
    api.finalExam(LIMIT).then(function (res) {
      if (!res || res.ok === false) {
        renderGate(res && res.reason === 'invalid' ? 'الكود غير صحيح أو موقوف. راجع الكود مع المدرب.' : 'تعذر تجهيز الاختبار.');
        return;
      }
      exam = { stats: res.stats || {}, questions: (res.questions || []) };
      if (!exam.questions.length) {
        $('feApp').innerHTML = '<div class="fe-card"><h1>لا توجد أسئلة متاحة الآن</h1>' +
          '<p>لم نجد أسئلة كافية في بنك أسئلتك. راجع المدرب.</p><p><a class="btn btn-quiet" href="index.html">الرجوع إلى البوابة</a></p></div>';
        return;
      }
      exam.questions = exam.questions.map(function (q) { return mapQ(q); });
      renderIntro();
    }).catch(function (e) {
      renderGate('تعذر الاتصال بقاعدة البيانات: ' + (e && e.message ? e.message : ''));
    });
  }

  /* تحويل صف القاعدة إلى شكل الأسئلة المستخدم في المحرك */
  function mapQ(row) {
    if (!row) return row;
    /* القاعدة ترجع النوع باسم qtype، والمحرك يقرأ question_type */
    if (!row.question_type && row.qtype) row.question_type = row.qtype;
    if (root.QUIZORA_STORE && root.QUIZORA_STORE.mapQuestions) {
      return root.QUIZORA_STORE.mapQuestions([row])[0];
    }
    return row;
  }

  function statsLine() {
    var st = exam.stats || {};
    var parts = [];
    if (st.picked_mistakes) parts.push('من أخطائك: ' + st.picked_mistakes + ' سؤالًا');
    if (st.topped_up) parts.push('وأكملنا ' + st.topped_up + ' من المواد الأخرى');
    if (!st.picked_mistakes && st.total) parts.push('لا توجد أخطاء سابقة كافية، فالأسئلة عشوائية من المواد كلها');
    return parts.join(' · ');
  }

  function renderIntro() {
    var last = loadJSON(LAST_KEY);
    var lastHtml = (last && last.code === state.code)
      ? '<div class="fe-last">آخر محاولة لك: <b>' + last.score + ' من ' + last.total + '</b> · ' +
        Math.round((last.score / Math.max(1, last.total)) * 100) + '% · ' + esc(last.at || '') + '</div>'
      : '';
    $('feApp').innerHTML =
      '<div class="fe-card">' +
        '<h1>الاختبار المجمع النهائي</h1>' +
        '<p class="fe-sub">' + esc(statsLine()) + '</p>' +
        '<div class="fe-rules">' +
          '<div><b>' + exam.questions.length + '</b><span>سؤالًا</span></div>' +
          '<div><b>' + MINUTES + ' دقيقة</b><span>مدة الاختبار</span></div>' +
          '<div><b>كل المواد</b><span>الأسئلة موزّعة</span></div>' +
        '</div>' +
        lastHtml +
        '<p class="fe-hint">الأسئلة من أخطائك أنت، فاختبارك يختلف عن اختبار أي متدرب آخر. التصحيح يتم في قاعدة البيانات بعد التسليم.</p>' +
        '<button class="btn btn-primary" id="feGo">ابدأ الآن</button>' +
        '<p class="fe-hint"><a href="index.html">الرجوع إلى البوابة</a></p>' +
      '</div>';
    $('feGo').addEventListener('click', startExam);
  }

  function startExam() {
    answers = exam.questions.map(function (q) {
      return L.qType(q) === 'multi' || L.qType(q) === 'drag' ? [] : null;
    });
    state.running = true;
    state.deadline = Date.now() + MINUTES * 60 * 1000;
    renderExam();
    state.timer = setInterval(tick, 1000);
    tick();
  }

  function tick() {
    if (!state.running) return;
    var left = Math.max(0, Math.round((state.deadline - Date.now()) / 1000));
    var el = $('feClock');
    if (el) el.textContent = fmtClock(left);
    if (left <= 0) {
      clearInterval(state.timer);
      toast('انتهى الوقت — جار تسليم إجاباتك');
      submit();
    }
  }

  function renderExam() {
    var html = '<div class="fe-bar">' +
      '<span class="fe-timer">الوقت المتبقي <b id="feClock">' + fmtClock((state.deadline - Date.now()) / 1000) + '</b></span>' +
      '<span class="fe-count">' + answeredCount() + ' من ' + exam.questions.length + ' مُجابة</span>' +
    '</div>' +
    '<div class="fe-list">' + exam.questions.map(function (q, i) {
      return '<article class="fe-q" data-i="' + i + '">' +
        '<div class="fe-qhead"><span class="fe-num">' + (i + 1) + '</span>' +
          '<span class="fe-type">' + esc(L.QTYPE_NAMES[L.qType(q)] || '') + '</span></div>' +
        '<p class="fe-body">' + esc(q.body) + '</p>' +
        '<div class="fe-ctrl" data-ctrl="' + i + '">' + optionsHtml(q, answers[i], false) + '</div>' +
      '</article>';
    }).join('') + '</div>' +
    '<div class="fe-submit"><button class="btn btn-primary" id="feSubmit">تسليم الاختبار</button>' +
      '<span class="fe-hint">لن تُقبل الدرجة إلا بعد التسليم والتصحيح في القاعدة.</span></div>';
    $('feApp').innerHTML = html;
    bindExam();
  }

  function answeredCount() {
    return exam.questions.filter(function (q, i) { return L.isAnswered(q, answers[i]); }).length;
  }

  function refreshCard(i) {
    var box = document.querySelector('.fe-ctrl[data-ctrl="' + i + '"]');
    if (!box) return;
    box.innerHTML = optionsHtml(exam.questions[i], answers[i], false);
    bindCard(i);
    var cnt = document.querySelector('.fe-count');
    if (cnt) cnt.textContent = answeredCount() + ' من ' + exam.questions.length + ' مُجابة';
  }

  function bindCard(i) {
    var card = document.querySelector('.fe-q[data-i="' + i + '"]');
    if (!card) return;
    var q = exam.questions[i];
    card.querySelectorAll('button[data-opt]').forEach(function (b) {
      b.addEventListener('click', function () { answers[i] = Number(b.getAttribute('data-opt')); refreshCard(i); });
    });
    card.querySelectorAll('button[data-multi]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = Number(b.getAttribute('data-multi'));
        var arr = Array.isArray(answers[i]) ? answers[i].slice() : [];
        var at = arr.indexOf(k);
        if (at >= 0) arr.splice(at, 1); else arr.push(k);
        answers[i] = arr; refreshCard(i);
      });
    });
    var fill = card.querySelector('.fe-fill');
    if (fill) fill.addEventListener('input', function () { answers[i] = fill.value; });
    card.querySelectorAll('button[data-move]').forEach(function (b) {
      b.addEventListener('click', function () {
        var pos = Number(b.getAttribute('data-pos'));
        var dir = b.getAttribute('data-move');
        var seq = L.orderSeq(q, answers[i]).slice();
        var to = dir === 'up' ? pos - 1 : pos + 1;
        if (to < 0 || to >= seq.length) return;
        var t = seq[pos]; seq[pos] = seq[to]; seq[to] = t;
        answers[i] = seq; refreshCard(i);
      });
    });
    card.__picked = card.__picked || null;
    card.querySelectorAll('button[data-item]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var idx = Number(b.getAttribute('data-item'));
        var placed = Array.isArray(answers[i]) ? answers[i].slice() : new Array((q.items || []).length).fill(null);
        if (placed[idx] === null || placed[idx] === undefined) {
          card.__picked = idx;
          b.classList.add('is-picked');
          return;
        }
        placed[idx] = null; card.__picked = null; answers[i] = placed; refreshCard(i);
      });
    });
    card.querySelectorAll('.dz').forEach(function (z) {
      z.addEventListener('click', function (e) {
        if (e.target.closest('button[data-item]')) return;
        if (card.__picked === null || card.__picked === undefined) return;
        var gi = Number(z.getAttribute('data-zone'));
        var placed = Array.isArray(answers[i]) ? answers[i].slice() : new Array((q.items || []).length).fill(null);
        placed[card.__picked] = gi;
        card.__picked = null;
        answers[i] = placed;
        refreshCard(i);
      });
    });
  }

  function bindExam() {
    exam.questions.forEach(function (_, i) { bindCard(i); });
    var sb = $('feSubmit');
    if (sb) sb.addEventListener('click', function () {
      var missing = exam.questions.length - answeredCount();
      if (missing > 0 && !window.confirm('لديك ' + missing + ' سؤالًا بدون إجابة. هل تريد التسليم الآن؟')) return;
      submit();
    });
  }

  function submit() {
    if (!state.running) return;
    state.running = false;
    clearInterval(state.timer);
    var sb = $('feSubmit');
    if (sb) { sb.disabled = true; sb.textContent = 'جار التصحيح…'; }
    var payload = exam.questions.map(function (q, i) { return L.answerPayload(q, answers[i]); });
    var seconds = Math.round((MINUTES * 60 * 1000 - Math.max(0, state.deadline - Date.now())) / 1000);
    api.finalExamSubmit({ answers: payload, seconds: seconds }).then(function (r) {
      if (!r || r.ok === false) { toast('تعذر التسليم، حاول مرة أخرى'); state.running = true; return; }
      var now = new Date();
      var stamp = ('0' + now.getDate()).slice(-2) + '/' + ('0' + (now.getMonth() + 1)).slice(-2) + '/' + now.getFullYear() +
        ' ' + ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
      saveJSON(LAST_KEY, { code: state.code, score: r.score, total: r.total, at: stamp });
      renderResult(r);
    }).catch(function () {
      toast('تعذر التسليم، تحقق من الاتصال وحاول مرة أخرى');
      state.running = true;
    });
  }

  function renderResult(r) {
    var pct = r.total ? Math.round((r.score / r.total) * 100) : 0;
    var cls = pct >= 85 ? 'strong' : pct >= 70 ? 'good' : pct >= 50 ? 'mid' : 'weak';
    $('feApp').innerHTML =
      '<div class="fe-card fe-result">' +
        '<div class="fe-score st-' + cls + '"><b>' + r.score + '</b><span>من ' + r.total + '</span></div>' +
        '<h1>' + (pct >= 70 ? 'أحسنت — اجتزت الاختبار' : 'تحتاج مراجعة') + '</h1>' +
        '<p class="fe-sub">نسبتك ' + pct + '% · تم التصحيح والتخزين في قاعدة البيانات.</p>' +
        '<p class="fe-hint">راجع المواضيع التي أخطأت فيها مع المدرب قبل نهاية البرنامج.</p>' +
        '<button class="btn btn-quiet" id="feAgain">إعادة الاختبار</button>' +
        '<p class="fe-hint"><a href="index.html">الرجوع إلى البوابة</a></p>' +
      '</div>';
    $('feAgain').addEventListener('click', function () { loadExam(); });
  }

  function init() {
    var cfg = root.QUIZORA_CONFIG || {};
    if (!root.QUIZORA_STORE || !root.QUIZORA_STORE.create) { renderGate('تعذر تحميل وصلة قاعدة البيانات.'); return; }
    api = root.QUIZORA_STORE.create(cfg, '');
    var code = '';
    try { code = root.QUIZORA_STORE.traineeCode ? (root.QUIZORA_STORE.traineeCode() || '') : ''; } catch (e) {}
    if (code) { state.code = String(code).toUpperCase(); loadExam(); }
    else renderGate();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
