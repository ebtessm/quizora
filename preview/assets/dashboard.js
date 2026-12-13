/* ============================================================================
   كويزورا — لوحة المدرب (تقرأ النتائج من قاعدة البيانات مباشرة)
   ============================================================================ */
(function (root) {
  'use strict';

  /* ------------------------------- حسابات خالصة (تختبر من node) ------------- */
  function pct(score, total) {
    if (!total) return null;
    return Math.round((score / total) * 100);
  }
  function avg(values) {
    var v = values.filter(function (x) { return typeof x === 'number' && isFinite(x); });
    if (!v.length) return null;
    return v.reduce(function (a, b) { return a + b; }, 0) / v.length;
  }
  function fmtPct(x) { return x === null || x === undefined ? '—' : Math.round(x) + '%'; }
  function fmtClock(sec) {
    if (sec === null || sec === undefined) return '—';
    var s = Math.max(0, Math.round(sec));
    var m = Math.floor(s / 60);
    return (m < 10 ? '0' : '') + m + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
  }
  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 16).replace('T', ' ');
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function summarizeSessions(rows, sessionMap) {
    var by = {};
    rows.forEach(function (r) {
      var k = String(r.session_id);
      by[k] = by[k] || { sessionId: r.session_id, count: 0, pcts: [], times: [], scores: 0, totals: 0 };
      by[k].count++;
      var p = pct(r.score, r.total);
      if (p !== null) by[k].pcts.push(p);
      by[k].times.push(r.duration_seconds || 0);
      by[k].scores += r.score || 0;
      by[k].totals += r.total || 0;
    });
    return Object.keys(by).map(function (k) {
      var x = by[k];
      var s = sessionMap[k] || {};
      return {
        sessionId: x.sessionId, count: x.count,
        avgPct: avg(x.pcts), avgTime: avg(x.times),
        dayNo: s.day_no, title: s.title || ('جلسة ' + x.sessionId),
        group: s.group_id || '', subjectId: s.subject_id || '',
        date: s.session_date ? String(s.session_date).slice(0, 10) : ''
      };
    }).sort(function (a, b) {
      if (a.group !== b.group) return a.group < b.group ? -1 : 1;
      return (a.dayNo || 0) - (b.dayNo || 0);
    });
  }

  function summarizeTrainees(rows) {
    var by = {};
    rows.forEach(function (r) {
      var name = (r.trainee_name || '').trim() || 'بدون اسم';
      by[name] = by[name] || { name: name, count: 0, pcts: [], sessions: {}, times: [] };
      by[name].count++;
      var p = pct(r.score, r.total);
      if (p !== null) by[name].pcts.push(p);
      by[name].times.push(r.duration_seconds || 0);
      by[name].sessions[String(r.session_id)] = Math.max(by[name].sessions[String(r.session_id)] || 0, p || 0);
    });
    return Object.keys(by).map(function (k) {
      var x = by[k];
      return {
        name: x.name, count: x.count, avgPct: avg(x.pcts), avgTime: avg(x.times),
        distinctSessions: Object.keys(x.sessions).length
      };
    }).sort(function (a, b) { return (b.avgPct || 0) - (a.avgPct || 0); });
  }

  function toCsv(rows, sessionMap, subjectMap) {
    var head = ['المتدرب', 'المجموعة', 'اليوم', 'تاريخ الجلسة', 'المادة', 'عنوان الجلسة', 'الدرجة', 'من', 'النسبة', 'الزمن (دقيقة:ثانية)', 'الزمن (ثانية)', 'وقت التسليم', 'انتهى الوقت'];
    function q(v) {
      var s = (v === null || v === undefined) ? '' : String(v);
      return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }
    var lines = [head.map(q).join(',')];
    rows.forEach(function (r) {
      var s = sessionMap[String(r.session_id)] || {};
      var sub = subjectMap[s.subject_id] || {};
      lines.push([
        r.trainee_name, r.group_id, s.day_no, s.session_date ? String(s.session_date).slice(0, 10) : '',
        sub.name || s.subject_id || '', s.title || '', r.score, r.total, fmtPct(pct(r.score, r.total)),
        fmtClock(r.duration_seconds), r.duration_seconds, fmtDate(r.submitted_at), r.timed_out ? 'نعم' : 'لا'
      ].map(q).join(','));
    });
    return '\ufeff' + lines.join('\r\n') + '\r\n';
  }

  var PURE = {
    pct: pct, avg: avg, fmtPct: fmtPct, fmtClock: fmtClock, fmtDate: fmtDate,
    summarizeSessions: summarizeSessions, summarizeTrainees: summarizeTrainees, toCsv: toCsv
  };
  root.QUIZORA_DASH = PURE;
  if (typeof module !== 'undefined' && module.exports) module.exports = PURE;

  if (typeof document === 'undefined') return;

  /* ------------------------------- الواجهة --------------------------------- */
  var api = null;
  var cat = { groups: [], subjects: [], sessions: [] };
  var sessionMap = {};
  var subjectMap = {};
  var rows = [];
  var filter = { group: '', session: '', from: '', to: '', basis: 'submitted' };
  var sort = { key: 'submitted_at', dir: 'desc' };
  var user = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function toast(msg) {
    var t = $('dashToast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function buildMaps() {
    sessionMap = {};
    subjectMap = {};
    (cat.sessions || []).forEach(function (s) { sessionMap[String(s.id)] = s; });
    (cat.subjects || []).forEach(function (s) { subjectMap[s.id] = s; });
  }

  /* يوم/شهر/سنة للعرض */
  function dmyText(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ''));
    return m ? (m[3] + '/' + m[2] + '/' + m[1]) : '';
  }

  /* تاريخ الجلسة، وتاريخ الصف حسب الأساس المختار: التسليم (الافتراضي) أو الجلسة. */
  function sessionDateOf(r) {
    var s = sessionMap[String(r.session_id)] || {};
    return String(s.session_date || '').slice(0, 10);
  }
  function rowDate(r) {
    var sd = sessionDateOf(r);
    var sub = String(r.submitted_at || '').slice(0, 10);
    return filter.basis === 'session' ? (sd || sub) : (sub || sd);
  }
  function basisLabel() { return filter.basis === 'session' ? 'حسب الجلسة' : 'حسب التسليم'; }
  function rangeLabel() {
    if (!filter.from && !filter.to) return '';
    return ' · ' + basisLabel() + ' · من ' + (dmyText(filter.from) || 'البداية') + ' إلى ' + (dmyText(filter.to) || 'الآن');
  }

  function filtered() {
    return rows.filter(function (r) {
      if (filter.group && r.group_id !== filter.group) return false;
      if (filter.session && String(r.session_id) !== String(filter.session)) return false;
      if (filter.from || filter.to) {
        var d = rowDate(r);
        if (!d) return false;
        if (filter.from && d < filter.from) return false;
        if (filter.to && d > filter.to) return false;
      }
      return true;
    });
  }

  function sorted(list) {
    var key = sort.key, dir = sort.dir === 'asc' ? 1 : -1;
    return list.slice().sort(function (a, b) {
      var av, bv;
      if (key === 'name') { av = a.trainee_name || ''; bv = b.trainee_name || ''; }
      else if (key === 'pct') { av = pct(a.score, a.total); bv = pct(b.score, b.total); }
      else if (key === 'day') { av = (sessionMap[String(a.session_id)] || {}).day_no || 0; bv = (sessionMap[String(b.session_id)] || {}).day_no || 0; }
      else { av = a[key]; bv = b[key]; }
      if (av === bv) return 0;
      if (typeof av === 'string' || typeof bv === 'string') return String(av) < String(bv) ? -dir : dir;
      return (av < bv ? -1 : 1) * dir;
    });
  }

  function renderLogin(msg) {
    $('dashboardLogout').hidden = true;
    $('dashboardTools').hidden = true;
    $('dashApp').innerHTML =
      '<div class="dash-login">' +
        '<h1>لوحة المدرب</h1><p>يُرجى <a href="#loginEmail">تسجيل الدخول</a> لعرض النتائج.</p>' +
        '' +
        (msg ? '<div class="dash-error">' + esc(msg) + '</div>' : '') +
        '<label>البريد أو اسم المستخدم<input type="text" id="loginEmail" placeholder="البريد أو اسم المستخدم" autocomplete="username" dir="ltr"></label>' +
        '<label>كلمة المرور<input type="password" id="loginPass" autocomplete="current-password"></label>' +
        '<button class="btn btn-primary" id="loginBtn">دخول</button>' +
        '' +
      '</div>';
    var btn = $('loginBtn');
    btn.addEventListener('click', function () {
      var email = ($('loginEmail') || {}).value || '';
      var pass = ($('loginPass') || {}).value || '';
      if (!email.trim() || !pass) { renderLogin('البريد أو اسم المستخدم وكلمة المرور مطلوبان.'); return; }
      btn.disabled = true;
      btn.textContent = 'جار الدخول…';
      api.signIn(email, pass).then(function (u) {
        user = u;
        startDashboard();
      }).catch(function (e) {
        renderLogin(e && e.message ? e.message : 'تعذر الدخول');
      });
    });
    var passEl = $('loginPass');
    if (passEl) passEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') btn.click(); });
  }

  var staffScope = null;
  function startDashboard() {
    if (!api.staffScope) return startDashboardScoped();
    api.staffScope().then(function (scope) {
      staffScope = scope;
      if (!['admin', 'supervisor', 'trainer', 'viewer'].includes(scope.staff_role)) {
        renderLogin('هذا الحساب غير مصرح له بعرض النتائج.');
        return;
      }
      startDashboardScoped();
    }).catch(function () { renderLogin('تعذّر التحقق من صلاحية عرض النتائج.'); });
  }

  function startDashboardScoped() {
    $('dashApp').innerHTML = shell();
    $('dashboardTools').hidden = false;
    $('dashboardLogout').hidden = false;
    $('dashboardLogout').onclick = function () {
      api.signOut().then(function () { user = null; renderLogin(); });
    };
    $('refreshBtn').addEventListener('click', function () { load(); });
    if ($('devCsvBtn')) $('devCsvBtn').addEventListener('click', devCsv);
    $('csvBtn').addEventListener('click', function () {
      var list = sorted(filtered());
      if (!list.length) { toast('لا توجد نتائج لتصديرها'); return; }
      var csv = toCsv(list, sessionMap, subjectMap);
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'quizora-results-' + new Date().toISOString().slice(0, 10) + '.csv';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 1200);
      toast('تم تنزيل ملف CSV، ويفتح في Excel');
    });
    $('fGroup').addEventListener('change', function () {
      filter.group = this.value;
      fillSessionFilter();
      renderAll();
      loadDevStats();
    });
    $('fSession').addEventListener('change', function () {
      filter.session = this.value;
      renderAll();
    });
    /* نطاق تاريخ واحد مشترك: المدخلان في الشريط الرئيسي وفي التحكم بالجلسات
       يكتبان في نفس الحالة، وأي تغيير يعيد رسم الجدول والمؤشرات وكل الجداول. */
    /* التاريخ يوم/شهر/سنة في الحقل، وسنة-شهر-يوم في المقارنة */
    function toIsoDate(v) {
      var s = String(v === null || v === undefined ? '' : v).replace(/[^0-9\/\-]/g, '').trim();
      if (!s) return '';
      var m = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(s);
      if (!m) return null;
      var d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
      if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
      return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
    }
    function toDmy(iso) {
      var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
      return m ? (m[3] + '/' + m[2] + '/' + m[1]) : String(iso || '');
    }
    function setRange(from, to) {
      var f = toIsoDate(from), t = toIsoDate(to);
      if (f === null) f = filter.from;
      if (t === null) t = filter.to;
      filter.from = f || '';
      filter.to = t || '';
      ['fFrom', 'ctrlFrom'].forEach(function (id) {
        var el = $(id);
        if (el && el.value !== toDmy(filter.from)) el.value = toDmy(filter.from);
      });
      ['fTo', 'ctrlTo'].forEach(function (id) {
        var el = $(id);
        if (el && el.value !== toDmy(filter.to)) el.value = toDmy(filter.to);
      });
      renderAll();
      loadDevStats();
    }
    ['fFrom', 'ctrlFrom'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('change', function () { setRange(this.value, filter.to); });
    });
    ['fTo', 'ctrlTo'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('change', function () { setRange(filter.from, this.value); });
    });
    var fb = $('fBasis');
    if (fb) {
      fb.value = filter.basis;
      fb.addEventListener('change', function () { filter.basis = this.value; renderAll(); });
    }
    ['fClear', 'ctrlClear'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('click', function () { setRange('', ''); });
    });
    load();
  }

  function shell() {
    var opts = '<option value="">كل المجموعات</option>' + (cat.groups || []).map(function (g) {
      return '<option value="' + esc(g.id) + '">' + esc(g.name) + ' (' + esc(g.id) + ')</option>';
    }).join('');
    return '' +
      '<div class="dash-head">' +
        '<div><h1>لوحة المدرب</h1><p>نتائج المتدربين · <span id="whoami">' + esc((user && user.email) || '') + '</span></p></div>' +
        '<div class="dash-actions">' +
          '<button class="btn btn-quiet" id="refreshBtn">تحديث</button>' +
          '<button class="btn btn-secondary" id="csvBtn">تنزيل CSV لإكسل</button>' +
        '</div>' +
      '</div>' +
      '<div class="dash-filters">' +
        '<label>المجموعة<select id="fGroup">' + opts + '</select></label>' +
        '<label>الجلسة<select id="fSession"><option value="">كل الجلسات</option></select></label>' +
        '<label>من تاريخ<input type="text" id="fFrom" dir="ltr" inputmode="numeric" maxlength="10" placeholder="يوم/شهر/سنة"></label>' +
        '<label>إلى تاريخ<input type="text" id="fTo" dir="ltr" inputmode="numeric" maxlength="10" placeholder="يوم/شهر/سنة"></label>' +
        '<label>الأساس<select id="fBasis"><option value="submitted">حسب تاريخ التسليم</option><option value="session">حسب تاريخ الجلسة</option></select></label>' +
        '<div class="dash-filter-actions">' +
          '<button class="btn btn-quiet" id="fClear">إلغاء الفلتر</button>' +
          '<span class="dash-hint" id="dashCount"></span>' +
        '</div>' +
      '</div>' +
      '<div class="kpis" id="kpis"></div>' +
      '<div class="dash-grid">' +
        '<section class="dash-card"><h2>النتائج</h2><div id="tblResults" class="table-wrap"></div></section>' +
        '<section class="dash-card"><h2>متوسط كل جلسة</h2><div id="tblSessions" class="table-wrap"></div></section>' +
        '<section class="dash-card"><h2>متوسط كل متدرب</h2><div id="tblTrainees" class="table-wrap"></div></section>' +
        '<section class="dash-card dash-wide"><h2>إحصائية التطوير — قبل التدريب وبعده</h2>' +
          '<div id="devSummary" class="dev-sum"></div>' +
          '<div id="tblDev" class="table-wrap"></div>' +
          '<div class="dash-actions" style="margin-top:10px"><button class="btn btn-quiet" id="devCsvBtn">تنزيل CSV للإحصائية</button></div>' +
        '</section>' +
        '<section class="dash-card dash-wide"><h2>محاولات دخول بكود غير صحيح</h2>' +
          '<div class="dash-hint" id="codeCount"></div>' +
          '<div id="tblCodes" class="table-wrap"></div></section>' +
        '<section class="dash-card"><h2>التحكم في الجلسات</h2>' +
          '<div class="dash-filters dash-filters-inline">' +
            '<label>من تاريخ<input type="text" id="ctrlFrom" dir="ltr" inputmode="numeric" maxlength="10" placeholder="يوم/شهر/سنة"></label>' +
            '<label>إلى تاريخ<input type="text" id="ctrlTo" dir="ltr" inputmode="numeric" maxlength="10" placeholder="يوم/شهر/سنة"></label>' +
            '<button class="btn btn-quiet" id="ctrlClear">إلغاء الفلتر</button>' +
            '<span class="dash-hint" id="ctrlCount"></span>' +
          '</div>' +
          '<div id="tblControl" class="table-wrap"></div></section>' +
      '</div>' +
      '<div class="dash-toast" id="dashToast"></div>';
  }

  function fillSessionFilter() {
    var sel = $('fSession');
    if (!sel) return;
    var list = (cat.sessions || []).filter(function (s) { return !filter.group || s.group_id === filter.group; });
    sel.innerHTML = '<option value="">كل الجلسات</option>' + list.map(function (s) {
      return '<option value="' + esc(s.id) + '">' + esc(s.group_id) + ' · اليوم ' + esc(s.day_no) + ' · ' + esc(s.title) + '</option>';
    }).join('');
    filter.session = '';
  }

  function load() {
    Promise.all([api.catalogue(), api.attempts({})]).then(function (res) {
      cat = res[0] || { groups: [], subjects: [], sessions: [] };
      rows = res[1] || [];
      if (staffScope && staffScope.staff_role === 'trainer') {
        var owned = new Set((staffScope.session_ids || []).map(String));
        cat.sessions = cat.sessions.filter(function (s) { return owned.has(String(s.id)); });
        var groupIds = new Set(cat.sessions.map(function (s) { return s.group_id; }));
        cat.groups = cat.groups.filter(function (g) { return groupIds.has(g.id); });
        rows = rows.filter(function (r) { return owned.has(String(r.session_id)); });
      }
      buildMaps();
      /* shell() بنى قائمة المجموعات قبل ما الكتالوج يوصل، فكانت فاضية وماكانش
         فيه فلتر غير «كل المجموعات». نعيد بناءها هنا ونحافظ على أول خيار كما هو. */
      var g = $('fGroup');
      if (g) {
        var k = g.options.length ? g.options[0].outerHTML : '';
        g.innerHTML = k + (cat.groups || []).map(function (x) {
          return '<option value="' + esc(x.id) + '">' + esc(x.name) + ' (' + esc(x.id) + ')</option>';
        }).join('');
      }
      fillSessionFilter();
      renderAll();
      loadDevStats();
      loadCodeAttempts();
    }).catch(function (e) {
      toast('تعذر تحميل النتائج: ' + (e && e.message ? e.message : ''));
      if (e && e.status === 401) { user = null; renderLogin('انتهت جلسة الدخول، سجّل الدخول من جديد.'); }
    });
  }

  function renderAll() {
    var list = sorted(filtered());
    var kpi = $('kpis');
    var pcts = list.map(function (r) { return pct(r.score, r.total); });
    var names = {};
    list.forEach(function (r) { names[(r.trainee_name || '').trim()] = 1; });
    if (kpi) {
      kpi.innerHTML = [
        card('المحاولات', list.length),
        card('المتدربون', Object.keys(names).length),
        card('متوسط النسبة', fmtPct(avg(pcts))),
        card('متوسط الزمن', fmtClock(avg(list.map(function (r) { return r.duration_seconds; })))),
        card('أفضل نتيجة', list.length ? Math.max.apply(null, list.map(function (r) { return pct(r.score, r.total) || 0; })) + '%' : '—')
      ].join('');
    }
    var cnt = $('dashCount');
    if (cnt) cnt.textContent = list.length + ' محاولة' + (filter.group ? ' · ' + filter.group : '') + (filter.session ? ' · جلسة محددة' : '') + rangeLabel();

    renderResults(list);
    renderSessionAverages(list);
    renderTraineeAverages(list);
    renderCodes();
    renderControl();
  }

  /* ---------------- محاولات إدخال الكود ---------------- */
  var codeRows = [];

  function loadCodeAttempts() {
    if (!api || !api.codeAttempts) return;
    if (staffScope && staffScope.staff_role === 'trainer') {
      $('tblCodes').closest('section').hidden = true;
      return;
    }
    api.codeAttempts({ group: filter.group || '' }).then(function (list) {
      codeRows = list || [];
      renderCodes();
    }).catch(function (e) {
      var box = $('tblCodes');
      if (box) box.innerHTML = '<p class="dash-empty">' + esc((e && e.message) || 'تعذر تحميل المحاولات') + '</p>';
    });
  }

  function renderCodes() {
    var box = $('tblCodes');
    if (!box) return;
    var list = codeRows.filter(function (r) {
      if (filter.group && r.from_group !== filter.group) return false;
      if (filter.from || filter.to) {
        var d = String(r.created_at || '').slice(0, 10);
        if (!d) return false;
        if (filter.from && d < filter.from) return false;
        if (filter.to && d > filter.to) return false;
      }
      return true;
    });
    var cnt = $('codeCount');
    if (cnt) cnt.textContent = list.length + ' محاولة' + rangeLabel();
    if (!list.length) { box.innerHTML = '<p class="dash-empty">لا توجد محاولات.</p>'; return; }
    var html = '<table class="dash-table"><thead><tr><th>الوقت</th><th>الاسم</th><th>الكود المدخل</th><th>من مجموعة</th><th>مجموعة الكود</th><th>النتيجة</th></tr></thead><tbody>';
    list.slice(0, 50).forEach(function (r) {
      var res = r.result === 'wrong_group' ? 'كود مجموعة أخرى' : 'كود غير صحيح';
      html += '<tr><td data-l="الوقت">' + fmtDate(r.created_at) + '</td>' +
        '<td data-l="الاسم">' + esc(r.trainee_name || '—') + '</td>' +
        '<td data-l="الكود المدخل">' + esc(r.entered_code || '—') + '</td>' +
        '<td data-l="من مجموعة">' + esc(r.from_group || '—') + '</td>' +
        '<td data-l="مجموعة الكود">' + esc(r.code_group || '—') + '</td>' +
        '<td data-l="النتيجة">' + res + '</td></tr>';
    });
    html += '</tbody></table>';
    box.innerHTML = html;
  }

  /* ---------------- إحصائية التطوير: قبل التدريب وبعده ---------------- */
  var dev = { trainees: [], groups: [], meta: {} };

  function loadDevStats() {
    if (!api || !api.devStats) return;
    api.devStats({ group: filter.group || '', from: filter.from || '', to: filter.to || '' }).then(function (d) {
      dev = d || { trainees: [], groups: [], meta: {} };
      renderDevStats();
    }).catch(function (e) {
      var box = $('tblDev');
      if (box) box.innerHTML = '<p class="dash-empty">' + esc((e && e.message) || 'تعذر تحميل الإحصائية') + '</p>';
    });
  }

  function devNum(v, suffix) {
    if (v === null || v === undefined || v === '') return '—';
    var n = Number(v);
    if (isNaN(n)) return '—';
    return n.toFixed(1).replace(/\.0$/, '') + (suffix || '');
  }

  function renderDevStats() {
    var sum = $('devSummary');
    var box = $('tblDev');
    if (!sum || !box) return;

    var groups = (dev.groups || []).filter(function (g) { return !filter.group || g.group_id === filter.group; });
    sum.innerHTML = groups.map(function (g) {
      var missing = [];
      if (!Number(g.has_pre)) missing.push('اختبار قبل');
      if (!Number(g.has_post)) missing.push('اختبار بعد');
      var d = (g.diff_avg === null || g.diff_avg === undefined) ? null : Number(g.diff_avg);
      return '<div class="dev-group">' +
        '<div class="dev-group-head"><b>' + esc(g.group_name || g.group_id) + '</b>' +
        (missing.length ? '<span class="dev-warn">لم يُعقد اختبار بعد</span>' : '') +
        '</div>' +
        '<div class="dev-nums">' +
          '<span>قبل <b>' + devNum(g.pre_avg, '%') + '</b></span>' +
          '<span>بعد <b>' + devNum(g.post_avg, '%') + '</b></span>' +
          '<span>الفرق <b class="' + (d > 0 ? 'up' : (d < 0 ? 'down' : '')) + '">' +
            (d > 0 ? '+' : '') + devNum(d, '') + '</b></span>' +
          '<span>زاد <b>' + esc(g.improved || 0) + '</b></span>' +
          '<span>بلا تغيير <b>' + esc(g.same_score || 0) + '</b></span>' +
          '<span>قل <b>' + esc(g.declined || 0) + '</b></span>' +
          '<span class="muted">' + esc(g.paired || 0) + ' من ' + esc(g.with_pre || 0) + ' لديهم الاختباران</span>' +
        '</div>' +
      '</div>';
    }).join('');

    var rows = (dev.trainees || []).filter(function (t) { return !filter.group || t.group_id === filter.group; });
    if (!rows.length) {
      box.innerHTML = '<p class="dash-empty">لا توجد نتائج لاختبار قبل التدريب أو بعده.</p>';
      return;
    }
    var html = '<table class="dash-table"><thead><tr>' +
      '<th>المتدرب</th><th>المجموعة</th><th>قبل</th><th>بعد</th><th>الفرق</th><th>محاولات قبل / بعد</th>' +
      '</tr></thead><tbody>';
    rows.forEach(function (t) {
      var d = (t.pre_pct !== null && t.post_pct !== null) ? (Number(t.post_pct) - Number(t.pre_pct)) : null;
      var cls = d === null ? '' : (d > 0 ? 'up' : (d < 0 ? 'down' : ''));
      html += '<tr>' +
        '<td data-l="المتدرب">' + esc(t.trainee_name || 'بدون اسم') + '</td>' +
        '<td data-l="المجموعة"><span class="tag">' + esc(t.group_id) + '</span></td>' +
        '<td data-l="قبل">' + (t.pre_pct === null ? '—' : '<b>' + devNum(t.pre_pct, '%') + '</b> <span class="muted">(' + esc(t.pre_score) + '/' + esc(t.pre_total) + ')</span>') + '</td>' +
        '<td data-l="بعد">' + (t.post_pct === null ? '—' : '<b>' + devNum(t.post_pct, '%') + '</b> <span class="muted">(' + esc(t.post_score) + '/' + esc(t.post_total) + ')</span>') + '</td>' +
        '<td data-l="الفرق" class="' + cls + '">' + (d === null ? '—' : (d > 0 ? '+' : '') + devNum(d, '')) + '</td>' +
        '<td data-l="محاولات قبل / بعد">' + esc(t.pre_tries || 0) + ' / ' + esc(t.post_tries || 0) + '</td>' +
      '</tr>';
    });
    html += '</tbody></table>';
    box.innerHTML = html;
  }

  function devCsv() {
    var rows = (dev.trainees || []).filter(function (t) {
      if (filter.group && t.group_id !== filter.group) return false;
      if (!filter.from && !filter.to) return true;
      var ds = [String(t.pre_at || '').slice(0, 10), String(t.post_at || '').slice(0, 10)].filter(function (x) { return !!x; });
      if (!ds.length) return false;
      return ds.some(function (d) {
        if (filter.from && d < filter.from) return false;
        if (filter.to && d > filter.to) return false;
        return true;
      });
    });
    if (!rows.length) { toast('لا توجد نتائج لتصديرها'); return; }
    var lines = ['المجموعة,المتدرب,قبل %,درجة قبل,من,بعد %,درجة بعد,من,الفرق,محاولات قبل,محاولات بعد'];
    rows.forEach(function (t) {
      var d = (t.pre_pct !== null && t.post_pct !== null) ? (Number(t.post_pct) - Number(t.pre_pct)).toFixed(1) : '';
      lines.push([t.group_id, '"' + String(t.trainee_name || '').replace(/"/g, '""') + '"',
        t.pre_pct === null ? '' : t.pre_pct, t.pre_score === null ? '' : t.pre_score, t.pre_total === null ? '' : t.pre_total,
        t.post_pct === null ? '' : t.post_pct, t.post_score === null ? '' : t.post_score, t.post_total === null ? '' : t.post_total,
        d, t.pre_tries || 0, t.post_tries || 0].join(','));
    });
    var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'quizora-devstats-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 1200);
    toast('نزل ملف CSV للإحصائية');
  }

  function card(label, value) {
    return '<div class="kpi"><b>' + esc(value) + '</b><span>' + esc(label) + '</span></div>';
  }

  function th(key, label) {
    var arrow = sort.key === key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : '';
    return '<th data-sort="' + key + '">' + label + arrow + '</th>';
  }

  function bindSort(rootEl) {
    rootEl.querySelectorAll('th[data-sort]').forEach(function (h) {
      h.addEventListener('click', function () {
        var k = h.getAttribute('data-sort');
        if (sort.key === k) sort.dir = sort.dir === 'asc' ? 'desc' : 'asc';
        else { sort.key = k; sort.dir = k === 'name' ? 'asc' : 'desc'; }
        renderAll();
      });
    });
  }

  function renderResults(list) {
    var box = $('tblResults');
    if (!box) return;
    if (!list.length) { box.innerHTML = '<p class="dash-empty">لا توجد محاولات مسجلة بعد.</p>'; return; }
    var html = '<table class="dash-table"><thead><tr>' +
      th('name', 'المتدرب') + th('day', 'الجلسة') + th('score', 'الدرجة') + th('pct', 'النسبة') +
      th('duration_seconds', 'الزمن') + th('submitted_at', 'وقت التسليم') + '<th>تاريخ الجلسة</th>' + '<th></th>' +
      '</tr></thead><tbody>';
    list.slice(0, 500).forEach(function (r) {
      var s = sessionMap[String(r.session_id)] || {};
      var sub = subjectMap[s.subject_id] || {};
      html += '<tr>' +
        '<td data-l="المتدرب">' + esc((r.trainee_name || '').trim() || 'بدون اسم') + '</td>' +
        '<td data-l="الجلسة"><span class="tag">' + esc(r.group_id) + '</span> اليوم ' + esc(s.day_no || '?') + ' · ' + esc(sub.short_name || s.subject_id || '') + '</td>' +
        '<td data-l="الدرجة">' + esc(r.score) + ' / ' + esc(r.total) + '</td>' +
        '<td data-l="النسبة"><b>' + fmtPct(pct(r.score, r.total)) + '</b></td>' +
        '<td data-l="الزمن">' + fmtClock(r.duration_seconds) + '</td>' +
        '<td data-l="وقت التسليم">' + fmtDate(r.submitted_at) + (r.timed_out ? ' <span class="tag warn">انتهى الوقت</span>' : '') + '</td>' +
        '<td data-l="تاريخ الجلسة">' + (dmyText(sessionDateOf(r)) || '—') + '</td>' +
        '<td data-l="">' + (!staffScope || ['admin','supervisor'].includes(staffScope.staff_role) ? '<button class="linklike del" data-id="' + esc(r.id) + '">حذف</button>' : '') + '</td>' +
        '</tr>';
    });
    html += '</tbody></table>';
    if (list.length > 500) html += '<p class="dash-hint">تظهر أول 500 محاولة.</p>';
    box.innerHTML = html;
    bindSort(box);
    box.querySelectorAll('button.del').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id');
        if (!confirm('حذف هذه المحاولة نهائيا من قاعدة البيانات؟')) return;
        api.deleteAttempt(id).then(function () {
          rows = rows.filter(function (r) { return r.id !== id; });
          toast('تم حذف المحاولة');
          renderAll();
        }).catch(function (e) { toast('تعذر الحذف: ' + (e && e.message ? e.message : '')); });
      });
    });
  }

  function renderSessionAverages(list) {
    var box = $('tblSessions');
    if (!box) return;
    var sums = summarizeSessions(list, sessionMap);
    if (!sums.length) { box.innerHTML = '<p class="dash-empty">لا توجد نتائج بعد.</p>'; return; }
    var html = '<table class="dash-table"><thead><tr><th>المجموعة</th><th>الجلسة</th><th>المادة</th><th>عدد المحاولات</th><th>متوسط النسبة</th><th>متوسط الزمن</th></tr></thead><tbody>';
    sums.forEach(function (s) {
      var sub = subjectMap[s.subjectId] || {};
      html += '<tr><td data-l="المجموعة"><span class="tag">' + esc(s.group) + '</span></td>' +
        '<td data-l="الجلسة">اليوم ' + esc(s.dayNo || '?') + ' · ' + esc(s.title) + '</td>' +
        '<td data-l="المادة">' + esc(sub.short_name || s.subjectId) + '</td>' +
        '<td data-l="عدد المحاولات">' + esc(s.count) + '</td><td data-l="متوسط النسبة"><b>' + fmtPct(s.avgPct) + '</b></td><td data-l="متوسط الزمن">' + fmtClock(s.avgTime) + '</td></tr>';
    });
    html += '</tbody></table>';
    box.innerHTML = html;
  }

  function renderTraineeAverages(list) {
    var box = $('tblTrainees');
    if (!box) return;
    var sums = summarizeTrainees(list);
    if (!sums.length) { box.innerHTML = '<p class="dash-empty">لا توجد نتائج بعد.</p>'; return; }
    var html = '<table class="dash-table"><thead><tr><th>المتدرب</th><th>عدد المحاولات</th><th>جلسات مختلفة</th><th>متوسط النسبة</th><th>متوسط الزمن</th></tr></thead><tbody>';
    sums.forEach(function (t) {
      html += '<tr><td data-l="المتدرب">' + esc(t.name) + '</td><td data-l="عدد المحاولات">' + esc(t.count) + '</td><td data-l="جلسات مختلفة">' + esc(t.distinctSessions) + '</td>' +
        '<td data-l="متوسط النسبة"><b>' + fmtPct(t.avgPct) + '</b></td><td data-l="متوسط الزمن">' + fmtClock(t.avgTime) + '</td></tr>';
    });
    html += '</tbody></table>';
    box.innerHTML = html;
  }

  /* نطاق التاريخ في التحكم بالجلسات: من / إلى، ويطبق على قائمة الجلسات فقط. */
  function ctrlRange() {
    return { from: filter.from || '', to: filter.to || '' };
  }

  function renderControl() {
    var box = $('tblControl');
    if (!box) return;
    var range = ctrlRange();
    var all = (cat.sessions || []).filter(function (s) { return !filter.group || s.group_id === filter.group; });
    var list = all.filter(function (s) {
      var d = String(s.session_date || '').slice(0, 10);
      if (!d) return true;
      if (range.from && d < range.from) return false;
      if (range.to && d > range.to) return false;
      return true;
    });
    var cnt = $('ctrlCount');
    if (cnt) cnt.textContent = list.length + ' من ' + all.length + ' جلسة';
    if (!all.length) { box.innerHTML = '<p class="dash-empty">اختر مجموعة لعرض جلساتها.</p>'; return; }
    if (!list.length) { box.innerHTML = '<p class="dash-empty">لا توجد جلسات في هذا النطاق.</p>'; return; }
    var html = '<table class="dash-table"><thead><tr><th>المجموعة</th><th>الجلسة</th><th>التاريخ</th><th>حالة الفتح</th><th>المؤقت</th></tr></thead><tbody>';
    list.forEach(function (s) {
      var state = s.open_override === true ? 'مفتوحة يدويا' : s.open_override === false ? 'مقفلة يدويا' : 'تلقائي بالتاريخ';
      html += '<tr>' +
        '<td data-l="المجموعة"><span class="tag">' + esc(s.group_id) + '</span></td>' +
        '<td>اليوم ' + esc(s.day_no) + ' · ' + esc(s.title) + '</td>' +
        '<td>' + esc(toDmy(String(s.session_date || '').slice(0, 10))) + '</td>' +
        '<td>' + esc(state) + ' <button class="linklike" data-open="' + esc(s.id) + '" data-val="1">فتح</button> ' +
          '<button class="linklike" data-open="' + esc(s.id) + '" data-val="0">قفل</button> ' +
          '<button class="linklike" data-open="' + esc(s.id) + '" data-val="auto">تلقائي</button></td>' +
        '<td>' + (s.timer_enabled === false ? 'متوقف' : 'مفعل') +
          ' <button class="linklike" data-timer="' + esc(s.id) + '" data-val="1">تشغيل</button> ' +
          '<button class="linklike" data-timer="' + esc(s.id) + '" data-val="0">إيقاف</button></td>' +
        '</tr>';
    });
    html += '</tbody></table>';
    box.innerHTML = html;
    box.querySelectorAll('button[data-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-open'), val = b.getAttribute('data-val');
        var patch = { openOverride: val === 'auto' ? null : val === '1' };
        api.setControl(id, patch).then(function (row) {
          if (row) { var s = sessionMap[String(id)]; if (s) { s.open_override = row.open_override; } }
          toast('تم تحديث حالة فتح الجلسة');
          load();
        }).catch(function (e) { toast('تعذر التحديث: ' + (e && e.message ? e.message : '')); });
      });
    });
    box.querySelectorAll('button[data-timer]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-timer'), val = b.getAttribute('data-val') === '1';
        api.setControl(id, { timerEnabled: val }).then(function () {
          var s = sessionMap[String(id)]; if (s) s.timer_enabled = val;
          toast(val ? 'مؤقت الجلسة مفعل' : 'مؤقت الجلسة متوقف');
          load();
        }).catch(function (e) { toast('تعذر التحديث: ' + (e && e.message ? e.message : '')); });
      });
    });
  }

  function init() {
    var cfg = root.QUIZORA_CONFIG || {};
    api = root.QUIZORA_STORE.create(cfg, '');
    if (!root.QUIZORA_STORE || !api) { renderLogin('تعذر تحميل وصلة قاعدة البيانات.'); return; }
    if (api.mode === 'iis' && api.whoami) {
      api.whoami().then(function (u) {
        if (u) { user = u; startDashboard(); } else renderLogin();
      }).catch(function () { renderLogin(); });
      return;
    }
    var u = api.currentUser && api.currentUser();
    if (u) { user = u; startDashboard(); } else renderLogin();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
