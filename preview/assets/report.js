/* ============================================================================
   مواهب — تقرير نقاط القوة والضعف لكل متدرب في كل مادة
   يقرأ المحاولات من نفس وصلة قاعدة البيانات المستخدمة في لوحة النتائج
   (سوبابيز أو سيرفر العمل) — لا يضيف أي جدول ولا أي إجراء في القاعدة.
   ============================================================================ */
(function (root) {
  'use strict';

  /* ------------------------------- حسابات خالصة ---------------------------- */
  function round1(x) { return Math.round(x * 10) / 10; }
  function pct(correct, total) {
    if (!total) return null;
    return round1((correct / total) * 100);
  }
  function fmtPct(p) { return (p === null || p === undefined) ? '—' : (round1(p) + '%'); }

  /* تقدير المستوى من النسبة */
  function level(p) {
    if (p === null || p === undefined) return { key: 'none', label: 'لا توجد نتائج' };
    if (p >= 85) return { key: 'strong', label: 'قوي' };
    if (p >= 70) return { key: 'good', label: 'جيد' };
    if (p >= 50) return { key: 'mid', label: 'متوسط' };
    return { key: 'weak', label: 'ضعيف' };
  }

  var MIN_Q = 5;      /* أقل عدد أسئلة يُعتمد عليه في وصف القوة أو الضعف */
  var GAP = 10;       /* فرق النقاط الذي يجعل الفرق بين القوة والضعف واضحًا */

  function normName(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }

  /* مرحلة الجلسة: من الحقل phase لو موجود، وإلا من العنوان أو رقم اليوم
     (اختبارات قبل التدريب وبعده رقم يومها 900 وما بعده في النسختين). */
  function phaseOf(se) {
    if (!se) return 'session';
    if (se.phase) return String(se.phase);
    var t = String(se.title || '');
    if (t.indexOf('قبل التدريب') > -1) return 'pre';
    if (t.indexOf('بعد التدريب') > -1) return 'post';
    var d = Number(se.day_no);
    if (isFinite(d) && d >= 950) return 'post';
    if (isFinite(d) && d >= 900) return 'pre';
    return 'session';
  }

  /* محاولات المتدرب الواحد: الكود هو الهوية لو موجود، وإلا الاسم مع المجموعة */
  function traineeKey(a) {
    var code = normName(a.code);
    if (code) return 'c:' + code;
    return 'n:' + normName(a.trainee_name).toLowerCase() + '|' + (a.group_id || '');
  }

  /* بناء التقرير: attempts + sessions + subjects → صفوف لكل متدرب ولكل مادة */
  function build(attempts, sessions, subjects, opt, finals) {
    opt = opt || {};
    var sessionMap = {}, subjectMap = {}, subjectOrder = [];
    (subjects || []).forEach(function (s) {
      subjectMap[s.id] = s;
      subjectOrder.push(s.id);
    });
    (sessions || []).forEach(function (s) { sessionMap[String(s.id)] = s; });

    /* المواد التي لها جلسات فعلية فقط، بترتيب الجلسات (ويندوز، وورد، إكسل…) */
    var used = [];
    (sessions || []).forEach(function (s) {
      if (phaseOf(s) !== 'session') return;
      if (s.subject_id && used.indexOf(s.subject_id) < 0) used.push(s.subject_id);
    });
    var subjList = used.map(function (id) {
      var s = subjectMap[id] || {};
      return { id: id, name: s.name || id, short: s.short_name || s.name || id };
    });

    var byTrainee = {};
    var finalTotals = { correct: 0, total: 0 };
    var subjTotals = {};
    subjList.forEach(function (s) { subjTotals[s.id] = { correct: 0, total: 0 }; });

    (attempts || []).forEach(function (a) {
      var se = sessionMap[String(a.session_id)];
      if (!se) return;
      var phase = phaseOf(se);
      if (phase === 'pre' || phase === 'post' || phase === 'premat') return;   /* لا تدخل في حساب المواد */
      if (opt.group && (a.group_id || se.group_id) !== opt.group) return;
      var day = String(se.session_date || '').slice(0, 10);
      if (opt.from && (!day || day < opt.from)) return;
      if (opt.to && (!day || day > opt.to)) return;

      var k = traineeKey(a);
      var t = byTrainee[k];
      if (!t) {
        t = byTrainee[k] = {
          key: k,
          name: normName(a.trainee_name) || 'بدون اسم',
          code: normName(a.code),
          group: a.group_id || se.group_id || '',
          cells: {}, final: { correct: 0, total: 0, count: 0 },
          overall: { correct: 0, total: 0, count: 0, times: [] },
          rows: []
        };
      }
      var score = Number(a.score) || 0, total = Number(a.total) || 0;
      t.overall.correct += score; t.overall.total += total; t.overall.count++;
      t.overall.times.push(Number(a.duration_seconds) || 0);

      var row = {
        sessionId: se.id, day: se.day_no, date: day, phase: phase,
        subjectId: se.subject_id, subject: (subjectMap[se.subject_id] || {}).name || se.subject_id || '',
        score: score, total: total, pct: pct(score, total),
        at: a.submitted_at || '', seconds: Number(a.duration_seconds) || 0
      };
      t.rows.push(row);

      if (phase === 'final') {
        t.final.correct += score; t.final.total += total; t.final.count++;
        finalTotals.correct += score; finalTotals.total += total;
        return;
      }
      var cell = t.cells[se.subject_id];
      if (!cell) cell = t.cells[se.subject_id] = { correct: 0, total: 0, count: 0, best: null };
      cell.correct += score; cell.total += total; cell.count++;
      var p = pct(score, total);
      if (p !== null && (cell.best === null || p > cell.best)) cell.best = p;
      if (subjTotals[se.subject_id]) {
        subjTotals[se.subject_id].correct += score;
        subjTotals[se.subject_id].total += total;
      }
    });

    /* نسبة كل مادة، والقوة والضعف */
    var trainees = Object.keys(byTrainee).map(function (k) {
      var t = byTrainee[k];
      var cells = {};
      var eligible = [];
      subjList.forEach(function (s) {
        var c = t.cells[s.id];
        var p = c ? pct(c.correct, c.total) : null;
        cells[s.id] = {
          pct: p, correct: c ? c.correct : 0, total: c ? c.total : 0,
          count: c ? c.count : 0, best: c ? c.best : null,
          level: level(p).key, label: level(p).label
        };
        if (c && c.total >= MIN_Q) eligible.push({ id: s.id, name: s.name, pct: p });
      });
      eligible.sort(function (a, b) { return b.pct - a.pct; });
      var strength = eligible.length ? eligible[0] : null;
      var weakness = eligible.length ? eligible[eligible.length - 1] : null;
      var spread = (strength && weakness) ? round1(strength.pct - weakness.pct) : null;
      t.cells = cells;
      t.overall.pct = pct(t.overall.correct, t.overall.total);
      t.overall.seconds = t.overall.times.length ? Math.round(t.overall.times.reduce(function (x, y) { return x + y; }, 0) / t.overall.times.length) : 0;
      delete t.overall.times;
      t.final.pct = pct(t.final.correct, t.final.total);
      t.strength = strength;
      t.weakness = weakness;
      t.spread = spread;
      t.note = noteFor(strength, weakness, spread, t.overall.pct);
      t.rows.sort(function (a, b) { return String(a.date) < String(b.date) ? -1 : 1; });
      return t;
    });

    trainees.sort(function (a, b) {
      if (a.group !== b.group) return a.group < b.group ? -1 : 1;
      return (b.overall.pct || 0) - (a.overall.pct || 0);
    });

    /* الاختبار المجمع: أفضل محاولة لكل متدرب (بالكود، وإلا بالاسم مع المجموعة) */
    var finalsByCode = {}, finalsByName = {};
    (finals || []).forEach(function (f) {
      if (opt.group && f.group_id && f.group_id !== opt.group) return;
      var score = Number(f.score) || 0, total = Number(f.total) || 0;
      var p = pct(score, total);
      if (p === null) return;
      var c = normName(f.code).toUpperCase();
      if (c) {
        if (!finalsByCode[c] || p > finalsByCode[c].pct) finalsByCode[c] = { pct: p, score: score, total: total, at: f.submitted_at || '' };
      }
      var nk = normName(f.trainee_name).toLowerCase() + '|' + (f.group_id || '');
      if (!finalsByName[nk] || p > finalsByName[nk].pct) finalsByName[nk] = { pct: p, score: score, total: total, at: f.submitted_at || '' };
    });

    trainees.forEach(function (t) {
      var f = t.code ? finalsByCode[String(t.code).toUpperCase()] : null;
      if (!f) f = finalsByName[normName(t.name).toLowerCase() + '|' + t.group];
      t.finalExam = f || null;
    });

    var finalPcts = trainees.map(function (t) { return t.finalExam ? t.finalExam.pct : null; })
      .filter(function (x) { return x !== null; });
    var finalAvg = finalPcts.length
      ? Math.round((finalPcts.reduce(function (a, b) { return a + b; }, 0) / finalPcts.length) * 10) / 10
      : null;

    var subjectsOut = subjList.map(function (s) {
      var tt = subjTotals[s.id] || { correct: 0, total: 0 };
      return { id: s.id, name: s.name, short: s.short, pct: pct(tt.correct, tt.total), correct: tt.correct, total: tt.total };
    });

    var allCorrect = 0, allTotal = 0;
    trainees.forEach(function (t) { allCorrect += t.overall.correct; allTotal += t.overall.total; });

    return {
      subjects: subjectsOut,
      trainees: trainees,
      subjectTotals: subjTotals,
      overall: { pct: pct(allCorrect, allTotal), correct: allCorrect, total: allTotal },
      final: { pct: pct(finalTotals.correct, finalTotals.total), correct: finalTotals.correct, total: finalTotals.total },
      finalExam: { count: finalPcts.length, avg: finalAvg, has: finalPcts.length > 0 },
      count: trainees.length,
      attempts: (attempts || []).length
    };
  }

  /* جملة عربية مختصرة تشرح حالة المتدرب */
  function noteFor(strength, weakness, spread, overall) {
    if (!strength) return 'لا توجد نتائج كافية للحكم على مستواه في المواد.';
    var strong = 'نقطة القوة: ' + strength.name + ' (' + fmtPct(strength.pct) + ')';
    var weak = 'نقطة الضعف: ' + weakness.name + ' (' + fmtPct(weakness.pct) + ')';
    if (spread !== null && spread < GAP) {
      return 'مستوى متقارب في كل المواد، وأعلاها ' + strength.name + ' (' + fmtPct(strength.pct) + ') وأدناها ' + weakness.name + ' (' + fmtPct(weakness.pct) + ').';
    }
    if (weakness.pct >= 70) return strong + '، ولا يوجد ضعف واضح (أقل مادة ' + weakness.name + ' ' + fmtPct(weakness.pct) + ').';
    if (strength.pct < 50) return 'يحتاج دعمًا في كل المواد، وأقلها ' + weakness.name + ' (' + fmtPct(weakness.pct) + ').';
    return strong + ' · ' + weak + '.';
  }

  var PURE = { build: build, pct: pct, fmtPct: fmtPct, level: level, noteFor: noteFor, traineeKey: traineeKey, phaseOf: phaseOf };
  root.QZ_STRENGTH = PURE;
  if (typeof module !== 'undefined' && module.exports) module.exports = PURE;

  if (typeof document === 'undefined') return;

  /* ------------------------------- الواجهة --------------------------------- */
  var api = null;
  var cat = { groups: [], subjects: [], sessions: [] };
  var attempts = [];
  var finals = [];
  var rep = null;
  var state = { group: '', from: '', to: '', open: '' };
  var user = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function toast(msg) {
    var t = $('repToast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function dmy(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return m ? (m[3] + '/' + m[2] + '/' + m[1]) : '';
  }
  function toIso(v) {
    var s = String(v || '').replace(/[^0-9\/\-]/g, '').trim();
    if (!s) return '';
    var m = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(s);
    if (!m) return null;
    var d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
  }
  function issued() {
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function groupName(id) {
    var g = (cat.groups || []).filter(function (x) { return x.id === id; })[0];
    return g ? g.name : id;
  }

  /* -------------------------------- الدخول --------------------------------- */
  function renderLogin(msg) {
    var out = $('repApp');
    out.innerHTML =
      '<div class="dash-login">' +
        '<h1>نقاط القوة والضعف</h1>' +
        '<p>صفحة المدرب. يُرجى تسجيل الدخول لعرض التقرير.</p>' +
        (msg ? '<div class="dash-error">' + esc(msg) + '</div>' : '') +
        '<label>البريد أو اسم المستخدم<input type="text" id="repEmail" autocomplete="username" dir="ltr"></label>' +
        '<label>كلمة المرور<input type="password" id="repPass" autocomplete="current-password"></label>' +
        '<button class="btn btn-primary" id="repLogin">دخول</button>' +
        '<p class="dash-note"><a href="dashboard.html">الرجوع إلى إدارة المواهب</a></p>' +
      '</div>';
    var btn = $('repLogin');
    btn.addEventListener('click', function () {
      var em = ($('repEmail') || {}).value || '';
      var pw = ($('repPass') || {}).value || '';
      if (!em.trim() || !pw) { renderLogin('البريد وكلمة المرور مطلوبان.'); return; }
      btn.disabled = true; btn.textContent = 'جار الدخول…';
      api.signIn(em, pw).then(function (u) { user = u; start(); })
        .catch(function (e) { renderLogin(e && e.message ? e.message : 'تعذر الدخول'); });
    });
    var pe = $('repPass');
    if (pe) pe.addEventListener('keydown', function (e) { if (e.key === 'Enter') btn.click(); });
  }

  function start() {
    var gate = function () { boot(); };
    if (api.staffScope) {
      api.staffScope().then(function (scope) {
        var role = String((scope && scope.staff_role) || '');
        if (['admin', 'supervisor', 'trainer', 'viewer'].indexOf(role) < 0) {
          renderLogin('هذا الحساب غير مصرح له بعرض التقرير.');
          return;
        }
        gate();
      }).catch(function () { renderLogin('تعذّر التحقق من صلاحية الحساب.'); });
      return;
    }
    gate();
  }

  /* --------------------------------- الهيكل -------------------------------- */
  function shell() {
    var opts = '<option value="">كل المجموعات</option>' + (cat.groups || []).map(function (g) {
      return '<option value="' + esc(g.id) + '">' + esc(g.name) + ' (' + esc(g.id) + ')</option>';
    }).join('');
    $('repApp').innerHTML =
      '<div class="dash-head">' +
        '<div><h1>نقاط القوة والضعف</h1><p>مستوى كل متدرب في كل مادة · <span id="repWho">' + esc((user && user.email) || '') + '</span></p></div>' +
        '<div class="dash-actions">' +
          '<button class="btn btn-quiet" id="repRefresh">تحديث</button>' +
          '<button class="btn btn-quiet" id="repXlsx">إكسل منسّق</button>' +
          '<button class="btn btn-secondary" id="repPrint">طباعة / PDF</button>' +
        '</div>' +
      '</div>' +
      '<div class="dash-filters">' +
        '<label>المجموعة<select id="repGroup">' + opts + '</select></label>' +
        '<label>من تاريخ<input type="text" id="repFrom" dir="ltr" inputmode="numeric" maxlength="10" placeholder="يوم/شهر/سنة"></label>' +
        '<label>إلى تاريخ<input type="text" id="repTo" dir="ltr" inputmode="numeric" maxlength="10" placeholder="يوم/شهر/سنة"></label>' +
        '<div class="dash-filter-actions">' +
          '<button class="btn btn-quiet" id="repClear">إلغاء الفلتر</button>' +
          '<span class="dash-hint" id="repCount"></span>' +
        '</div>' +
      '</div>' +
      '<div id="repBody"></div>';
    $('repGroup').value = state.group;
    $('repGroup').addEventListener('change', function () { state.group = this.value; load(); });
    $('repFrom').addEventListener('change', function () { setRange(this.value, $('repTo').value); });
    $('repTo').addEventListener('change', function () { setRange($('repFrom').value, this.value); });
    $('repClear').addEventListener('click', function () { setRange('', ''); });
    $('repRefresh').addEventListener('click', load);
    $('repXlsx').addEventListener('click', exportXlsx);
    $('repPrint').addEventListener('click', printReport);
  }

  function setRange(from, to) {
    var f = toIso(from), t = toIso(to);
    state.from = (f === null ? state.from : (f || ''));
    state.to = (t === null ? state.to : (t || ''));
    $('repFrom').value = dmy(state.from);
    $('repTo').value = dmy(state.to);
    render();
  }

  /* --------------------------------- البيانات ------------------------------ */
  function boot() {
    shell();
    api.catalogue().then(function (c) {
      cat = c || cat;
      return load();
    }).catch(function (e) { toast('تعذر تحميل البيانات: ' + (e && e.message ? e.message : '')); });
  }

  function load() {
    var box = $('repBody');
    if (box) box.innerHTML = '<p class="dash-empty">جار التحميل…</p>';
    var finalsPromise = api.finalResults ? api.finalResults().catch(function () { return []; }) : Promise.resolve([]);
    return Promise.all([api.attempts({ group: state.group }), finalsPromise]).then(function (res) {
      attempts = res[0] || [];
      finals = res[1] || [];
      render();
    }).catch(function (e) {
      if (box) box.innerHTML = '<div class="dash-error">تعذر تحميل النتائج: ' + esc(e && e.message ? e.message : '') + '</div>';
    });
  }

  function render() {
    rep = build(attempts, cat.sessions, cat.subjects, { group: state.group, from: state.from, to: state.to }, finals);
    var box = $('repBody');
    if (!box) return;
    $('repCount').textContent = rep.trainees.length
      ? (rep.trainees.length + ' متدرب · ' + rep.attempts + ' محاولة' + (state.group ? ' · ' + groupName(state.group) : ' · كل المجموعات'))
      : '';
    if (!rep.trainees.length) {
      box.innerHTML = '<div class="dash-card"><p class="dash-empty">لا توجد محاولات في النطاق المختار. اختر مجموعة أخرى أو ألغِ فلتر التاريخ.</p></div>';
      return;
    }
    box.innerHTML = kpisHtml() + matrixHtml() + detailHtml() + groupsHtml();
    bindRows();
  }

  function kpisHtml() {
    var best = rep.subjects.filter(function (s) { return s.pct !== null; }).sort(function (a, b) { return b.pct - a.pct; });
    var strong = best[0], weak = best[best.length - 1];
    var html = '<div class="kpis">' +
      '<div class="kpi"><b>' + rep.trainees.length + '</b><span>عدد المتدربين</span></div>' +
      '<div class="kpi"><b><span dir="ltr">' + fmtPct(rep.overall.pct) + '</span></b><span>المتوسط العام</span></div>' +
      '<div class="kpi"><b>' + (strong ? '<span class="kpi-name">' + esc(strong.name) + '</span> <span dir="ltr">' + fmtPct(strong.pct) + '</span>' : '—') + '</b><span>أقوى مادة في المجموعة</span></div>' +
      '<div class="kpi"><b>' + (weak ? '<span class="kpi-name">' + esc(weak.name) + '</span> <span dir="ltr">' + fmtPct(weak.pct) + '</span>' : '—') + '</b><span>أضعف مادة في المجموعة</span></div>';
    if (rep.finalExam.has) html += '<div class="kpi"><b><span dir="ltr">' + fmtPct(rep.finalExam.avg) + '</span></b><span>متوسط الاختبار المجمع</span></div>';
    html += '</div>';
    return html;
  }

  /* ---------- مستوى المتدرب ورسم الأعمدة (SVG بدون أي مكتبة) ---------- */
  function levelOf(p) {
    if (p === null || p === undefined || isNaN(Number(p))) return { key: 'none', label: '—' };
    var n = Number(p);
    if (n >= 85) return { key: 'strong', label: 'قوي' };
    if (n >= 70) return { key: 'good', label: 'جيد' };
    if (n >= 50) return { key: 'mid', label: 'متوسط' };
    return { key: 'weak', label: 'ضعيف' };
  }
  function levelColor(p) {
    var k = levelOf(p).key;
    return k === 'strong' ? '#1e8e3e' : k === 'good' ? '#3b6ea8' : k === 'mid' ? '#e08a00' : k === 'weak' ? '#c5342b' : '#cbd5e1';
  }
  function chartCols(series, opts) {
    opts = opts || {};
    var list = series || [];
    if (!list.length) return '';
    var h = opts.height || 170, barW = opts.barW || 30, gap = opts.gap || 14, pad = 30;
    var n = list.length;
    var w = pad * 2 + n * barW + (n - 1) * gap;
    var out = [];
    out.push('<line x1="' + pad + '" y1="' + (h - 22) + '" x2="' + (w - pad) + '" y2="' + (h - 22) + '" stroke="#e3eaf4" stroke-width="1"></line>');
    list.forEach(function (it, i) {
      var v = (it.value === null || it.value === undefined || isNaN(Number(it.value))) ? null : Math.max(0, Math.min(100, Number(it.value)));
      var bh = v === null ? 2 : Math.round((h - 52) * v / 100);
      var x = w - pad - (i + 1) * barW - i * gap;   /* ترتيب من اليمين لليسار */
      var y = h - 22 - bh;
      out.push('<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + bh + '" rx="4" fill="' + (it.color || levelColor(v)) + '"></rect>');
      out.push('<text x="' + (x + barW / 2) + '" y="' + (y - 6) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#132340">' + (v === null ? '—' : Math.round(v) + '%') + '</text>');
      out.push('<text x="' + (x + barW / 2) + '" y="' + (h - 7) + '" text-anchor="middle" font-size="10" fill="#64748b">' + esc(it.label) + '</text>');
    });
    return '<div class="qz-chart" style="margin:8px 0 4px"><svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + esc(opts.title || 'رسم بياني') + '">' + out.join('') + '</svg></div>';
  }

  function matrixHtml() {
    var head = '<tr><th>المتدرب</th><th>الكود</th><th>المجموعة</th>' +
      rep.subjects.map(function (s) { return '<th>' + esc(s.name) + '</th>'; }).join('') +
      (rep.finalExam.has ? '<th>المجمع</th>' : '') +
      '<th>المتوسط</th><th>نقطة القوة</th><th>نقطة الضعف</th><th></th></tr>';
    var body = rep.trainees.map(function (t, i) {
      var cells = rep.subjects.map(function (s) {
        var c = t.cells[s.id];
        return '<td class="st-cell st-' + c.level + '" data-sort="' + (c.pct === null ? -1 : c.pct) + '">' + fmtPct(c.pct) + '</td>';
      }).join('');
      return '<tr class="rep-row' + (state.open === t.key ? ' is-open' : '') + '" data-key="' + esc(t.key) + '">' +
        '<td><b>' + esc(t.name) + '</b></td>' +
        '<td>' + (t.code ? '<span class="tag" dir="ltr">' + esc(t.code) + '</span>' : '—') + '</td>' +
        '<td>' + esc(groupName(t.group)) + '</td>' +
        cells +
        (rep.finalExam.has ? '<td class="st-cell st-' + level(t.finalExam ? t.finalExam.pct : null).key + '">' + (t.finalExam ? fmtPct(t.finalExam.pct) : '—') + '</td>' : '') +
        '<td class="st-cell st-' + level(t.overall.pct).key + '"><b>' + fmtPct(t.overall.pct) + '</b></td>' +
        '<td>' + (t.strength ? esc(t.strength.name) + ' <span class="st-badge st-strong">' + fmtPct(t.strength.pct) + '</span>' : '—') + '</td>' +
        '<td>' + (t.weakness ? esc(t.weakness.name) + ' <span class="st-badge st-weak">' + fmtPct(t.weakness.pct) + '</span>' : '—') + '</td>' +
        '<td><button class="linklike" data-open="' + esc(t.key) + '">تفاصيل</button></td>' +
      '</tr>';
    }).join('');
    return '<div class="dash-card dash-wide"><h2>نقاط القوة والضعف لكل متدرب</h2>' +
      '<p class="dash-hint">النسبة محسوبة من مجموع إجابات المتدرب في اختبارات الجلسات (لا تدخل فيها اختبارات قبل التدريب وبعده). اضغط «تفاصيل» لعرض كل جلسة على حدة.</p>' +
      '<div class="table-wrap"><table class="dash-table rep-table"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="st-legend">' +
        '<span class="st-badge st-strong">قوي 85% وأكثر</span>' +
        '<span class="st-badge st-good">جيد 70–84%</span>' +
        '<span class="st-badge st-mid">متوسط 50–69%</span>' +
        '<span class="st-badge st-weak">ضعيف أقل من 50%</span>' +
      '</div></div>';
  }

  function detailHtml() {
    var t = rep.trainees.filter(function (x) { return x.key === state.open; })[0];
    if (!t) return '';
    var subjRows = rep.subjects.map(function (s) {
      var c = t.cells[s.id];
      return '<tr>' +
        '<td>' + esc(s.name) + '</td>' +
        '<td class="st-cell st-' + c.level + '">' + fmtPct(c.pct) + '</td>' +
        '<td>' + (c.total ? (c.correct + ' من ' + c.total) : '—') + '</td>' +
        '<td>' + c.count + '</td>' +
        '<td>' + (c.best === null ? '—' : fmtPct(c.best)) + '</td>' +
        '<td><div class="bar"><i class="st-' + c.level + '" style="width:' + (c.pct || 0) + '%"></i></div></td>' +
        '<td>' + esc(c.label) + '</td>' +
      '</tr>';
    }).join('');
    var sessRows = t.rows.map(function (r) {
      return '<tr>' +
        '<td>' + (r.phase === 'final' ? 'المجمع' : (r.day || '')) + '</td>' +
        '<td>' + dmy(r.date) + '</td>' +
        '<td>' + esc(r.subject || '') + '</td>' +
        '<td>' + r.score + ' / ' + r.total + '</td>' +
        '<td class="st-cell st-' + level(r.pct).key + '">' + fmtPct(r.pct) + '</td>' +
        '<td>' + esc(dmy(String(r.at).slice(0, 10))) + '</td>' +
      '</tr>';
    }).join('');
    return '<div class="dash-card dash-wide rep-detail">' +
      '<h2>تفاصيل ' + esc(t.name) + (t.code ? ' — ' + esc(t.code) : '') + '</h2>' +
      '<p class="rep-note">' + esc(t.note) + '</p>' +
      (function () {
        var series = rep.subjects.map(function (s) {
          var c = t.cells[s.id];
          return { label: s.name, value: c.pct, color: levelColor(c.pct) };
        });
        return '<div class="rep-chart"><div class="dash-hint" style="margin:10px 0 0"><b>رسم بياني: نسبة ' + esc(t.name) + ' في كل مادة</b></div>' +
          chartCols(series, { height: 190, barW: 40, gap: 16, title: 'نسبة المتدرب في كل مادة' }) + '</div>';
      })() +
      '<div class="rep-cols">' +
        '<div class="table-wrap"><table class="dash-table"><thead><tr><th>المادة</th><th>النسبة</th><th>الصحيح</th><th>المحاولات</th><th>أفضل نتيجة</th><th>المستوى</th><th>التقدير</th></tr></thead><tbody>' + subjRows + '</tbody></table></div>' +
        '<div class="table-wrap"><table class="dash-table"><thead><tr><th>اليوم</th><th>التاريخ</th><th>المادة</th><th>الدرجة</th><th>النسبة</th><th>التسليم</th></tr></thead><tbody>' + sessRows + '</tbody></table></div>' +
      '</div></div>';
  }

  function groupsHtml() {
    if (state.group) return '';
    var ids = [];
    rep.trainees.forEach(function (t) { if (ids.indexOf(t.group) < 0) ids.push(t.group); });
    if (ids.length < 2) return '';
    var rows = ids.sort().map(function (g) {
      var mine = rep.trainees.filter(function (t) { return t.group === g; });
      var cells = rep.subjects.map(function (s) {
        var c = 0, tt = 0;
        mine.forEach(function (t) { c += t.cells[s.id].correct; tt += t.cells[s.id].total; });
        var p = pct(c, tt);
        return '<td class="st-cell st-' + level(p).key + '">' + fmtPct(p) + '</td>';
      }).join('');
      var c = 0, tt = 0;
      mine.forEach(function (t) { c += t.overall.correct; tt += t.overall.total; });
      return '<tr><td><b>' + esc(groupName(g)) + '</b></td>' + cells +
        '<td class="st-cell st-' + level(pct(c, tt)).key + '"><b>' + fmtPct(pct(c, tt)) + '</b></td>' +
        '<td>' + mine.length + '</td></tr>';
    }).join('');
    var gseries = ids.sort().map(function (g) {
      var mine = rep.trainees.filter(function (t) { return t.group === g; });
      var c = 0, tt = 0;
      mine.forEach(function (t) { c += t.overall.correct; tt += t.overall.total; });
      var p = pct(c, tt);
      return { label: groupName(g), value: p, color: levelColor(p) };
    });
    return '<div class="dash-card dash-wide"><h2>متوسط المواد لكل مجموعة</h2>' +
      '<div class="dash-hint" style="margin:4px 0 0"><b>رسم بياني: متوسط كل مجموعة</b></div>' +
      chartCols(gseries, { height: 190, barW: 40, gap: 16, title: 'متوسط كل مجموعة' }) +
      '<div class="table-wrap"><table class="dash-table"><thead><tr><th>المجموعة</th>' +
      rep.subjects.map(function (s) { return '<th>' + esc(s.name) + '</th>'; }).join('') +
      '<th>المتوسط</th><th>عدد المتدربين</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  function bindRows() {
    Array.prototype.forEach.call(document.querySelectorAll('button[data-open]'), function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-open');
        state.open = (state.open === k) ? '' : k;
        render();
        var d = document.querySelector('.rep-detail');
        if (d && state.open) d.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  /* --------------------------------- التصدير ------------------------------- */
  function reportSections() {
    var head = ['المتدرب', 'الكود', 'المجموعة'].concat(rep.subjects.map(function (s) { return s.name; }));
    if (rep.finalExam.has) head.push('الاختبار المجمع');
    head = head.concat(['المتوسط', 'نقطة القوة', 'نقطة الضعف', 'ملاحظة']);

    var columns = head.map(function (h, i) {
      return { label: h, align: i < 3 || i >= head.length - 2 ? 'right' : 'center' };
    });

    var rows = rep.trainees.map(function (t) {
      var cells = [t.name, t.code || '', groupName(t.group)];
      rep.subjects.forEach(function (s) { cells.push(fmtPct(t.cells[s.id].pct)); });
      if (rep.finalExam.has) cells.push(t.finalExam ? fmtPct(t.finalExam.pct) : '—');
      cells.push(fmtPct(t.overall.pct));
      cells.push(t.strength ? (t.strength.name + ' ' + fmtPct(t.strength.pct)) : '—');
      cells.push(t.weakness ? (t.weakness.name + ' ' + fmtPct(t.weakness.pct)) : '—');
      cells.push(t.note);
      return { cells: cells };
    });

    var totals = ['المتوسط العام', '', ''].concat(rep.subjects.map(function (s) { return fmtPct(s.pct); }));
    if (rep.finalExam.has) totals.push(fmtPct(rep.finalExam.avg));
    totals = totals.concat([fmtPct(rep.overall.pct), '', '', '']);
    while (totals.length < columns.length) totals.push('');

    return [{
      title: 'نقاط القوة والضعف لكل متدرب',
      sheetName: 'نقاط القوة والضعف',
      columns: columns,
      rows: rows,
      totals: totals
    }];
  }

  var PRINT_CSS = '@page{size:A4 landscape;margin:10mm}' +
    '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    'body{font-family:"Noto Sans Arabic","Segoe UI",sans-serif;color:#1b2430;font-size:11px;margin:0}' +
    '.top{display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #13315c;padding-bottom:8px}' +
    '.brand b{font-size:19px;color:#13315c;display:block;line-height:1.1}.brand small{color:#5c6b80;font-size:10px}' +
    '.side{text-align:left;color:#5c6b80;font-size:10px}' +
    'h1{font-size:15px;color:#13315c;margin:10px 0 6px}' +
    '.meta{background:#f2f5fa;border:1px solid #dbe3ee;border-radius:6px;padding:6px 9px;margin-bottom:8px;font-size:10px}' +
    'table{width:100%;border-collapse:collapse;font-size:9.5px}' +
    'thead{display:table-header-group}thead th{background:#13315c;color:#fff;padding:4px 3px;border:1px solid #13315c;font-weight:600}' +
    'tbody td{padding:3px;border:1px solid #dbe3ee;text-align:center}tbody tr:nth-child(even) td{background:#f7f9fc}' +
    'tbody td.r{text-align:right}tfoot td{background:#e8eef6;font-weight:700;border:1px solid #b9c6da;padding:5px;text-align:center}' +
    '.st-strong{background:#e6f4ea!important;color:#137333;font-weight:700}.st-good{background:#e8f0fe!important;color:#174ea6}' +
    '.st-mid{background:#fff4e5!important;color:#a15c00}.st-weak{background:#fce8e6!important;color:#b3261e;font-weight:700}' +
    '.st-none{color:#94a3b8}.foot{margin-top:10px;border-top:1px solid #dbe3ee;padding-top:5px;color:#5c6b80;font-size:9px;display:flex;justify-content:space-between}' +
    'tr,td,th{page-break-inside:avoid;break-inside:avoid}';

  function printHtml() {
    var sec = reportSections()[0];
    var head = sec.columns.map(function (c) { return '<th>' + esc(c.label) + '</th>'; }).join('');
    var body = sec.rows.map(function (row) {
      return '<tr>' + row.cells.map(function (v, i) {
        var txt = String(v === null || v === undefined ? '' : v);
        var cls = (i < 3 || i >= row.cells.length - 2) ? ' class="r"' : '';
        if (/^[\d.]+%$/.test(txt)) {
          var n = parseFloat(txt);
          cls = ' class="st-' + level(n).key + '"';
        }
        return '<td' + cls + '>' + esc(txt) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    var foot = '<tr>' + sec.totals.map(function (v) { return '<td>' + esc(v === null || v === undefined ? '' : v) + '</td>'; }).join('') + '</tr>';
    var period = (state.from || state.to)
      ? ('من ' + (dmy(state.from) || 'البداية') + ' إلى ' + (dmy(state.to) || 'الآن'))
      : 'كل الفترات';
    return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>تقرير نقاط القوة والضعف — مواهب</title>' +
      '<style>' + PRINT_CSS + '</style></head><body>' +
      '<div class="top"><div class="brand"><b>مواهب</b><small>بوابة التدريب</small></div>' +
      '<div class="side">تقرير نقاط القوة والضعف<br>تاريخ الإصدار: <span dir="ltr">' + issued() + '</span></div></div>' +
      '<h1>نقاط القوة والضعف لكل متدرب في كل مادة</h1>' +
      '<div class="meta">' + esc((state.group ? ('المجموعة: ' + groupName(state.group)) : 'كل المجموعات') + ' · ' + period +
        ' · عدد المتدربين: ' + rep.trainees.length + ' · عدد المحاولات: ' + rep.attempts) + '</div>' +
      '<table><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody><tfoot>' + foot + '</tfoot></table>' +
      '<div class="foot"><span>مواهب — تقرير آلي من قاعدة البيانات</span><span>أُصدر في <span dir="ltr">' + issued() + '</span></span></div>' +
      '</body></html>';
  }

  function printReport() {
    if (!rep || !rep.trainees.length) { toast('لا توجد نتائج للطباعة'); return; }
    var w = window.open('', '_blank');
    if (!w) { toast('المتصفح منع فتح نافذة الطباعة'); return; }
    w.document.open();
    w.document.write(printHtml());
    w.document.close();
    setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 500);
  }

  function exportXlsx() {
    if (!rep || !rep.trainees.length) { toast('لا توجد نتائج للتصدير'); return; }
    var X = root.QZ_REPORT;
    if (!X || !X.build) { toast('تعذر تحميل كاتب الإكسل'); return; }
    var sheets = reportSections().map(function (sec) {
      return {
        sheetName: sec.sheetName,
        title: 'مواهب — ' + sec.title,
        meta: (state.group ? ('المجموعة: ' + groupName(state.group)) : 'كل المجموعات') +
          ((state.from || state.to) ? (' · من ' + (dmy(state.from) || 'البداية') + ' إلى ' + (dmy(state.to) || 'الآن')) : ''),
        issuedLabel: 'تاريخ الإصدار: ' + issued(),
        logo: root.QZ_LOGO || null,
        columns: sec.columns,
        rows: sec.rows,
        totals: sec.totals
      };
    });
    try {
      var blob = X.build({ sheets: sheets });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'mawaheb-strengths-' + new Date().toISOString().slice(0, 10) + '.xlsx';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 1500);
      toast('تم تنزيل ملف الإكسل');
    } catch (e) { toast('تعذر إنشاء ملف الإكسل'); }
  }

  function init() {
    var cfg = root.QUIZORA_CONFIG || {};
    if (!root.QUIZORA_STORE || !root.QUIZORA_STORE.create) { renderLogin('تعذر تحميل وصلة قاعدة البيانات.'); return; }
    api = root.QUIZORA_STORE.create(cfg, '');
    if (!api) { renderLogin('تعذر تحميل وصلة قاعدة البيانات.'); return; }
    if (api.mode === 'iis' && api.whoami) {
      api.whoami().then(function (u) { if (u) { user = u; start(); } else renderLogin(); })
        .catch(function () { renderLogin(); });
      return;
    }
    var u = api.currentUser && api.currentUser();
    if (u) { user = u; start(); } else renderLogin();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
