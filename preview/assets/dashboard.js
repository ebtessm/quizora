/* ============================================================================
   مواهب — إدارة المواهب (تقرأ النتائج من قاعدة البيانات مباشرة)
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

  /* زمن المحاولة: أقصى ٤ ساعات. أي زمن أكبر من كده بيتعرض «—» ويتحسب بالسقف. */
  var MAX_ATTEMPT_SECONDS = 4 * 60 * 60;
  function cappedSeconds(sec) {
    var v = Number(sec) || 0;
    if (v < 0) v = 0;
    return v > MAX_ATTEMPT_SECONDS ? MAX_ATTEMPT_SECONDS : v;
  }
  function durationCell(sec) {
    var v = Number(sec) || 0;
    return v > MAX_ATTEMPT_SECONDS ? '—' : fmtClock(v);
  }

  function summarizeSessions(rows, sessionMap) {
    var by = {};
    rows.forEach(function (r) {
      var k = String(r.session_id);
      by[k] = by[k] || { sessionId: r.session_id, count: 0, pcts: [], times: [], scores: 0, totals: 0 };
      by[k].count++;
      var p = pct(r.score, r.total);
      if (p !== null) by[k].pcts.push(p);
      by[k].times.push(cappedSeconds(r.duration_seconds));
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
      by[name].times.push(cappedSeconds(r.duration_seconds));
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
    var head = ['المتدرب', 'كود المتدرب', 'المجموعة', 'اليوم', 'تاريخ الجلسة', 'المادة', 'عنوان الجلسة', 'الدرجة', 'من', 'النسبة', 'الزمن (دقيقة:ثانية)', 'الزمن (ثانية)', 'وقت التسليم', 'انتهى الوقت'];
    function q(v) {
      var s = (v === null || v === undefined) ? '' : String(v);
      return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    }
    var lines = [head.map(q).join(',')];
    rows.forEach(function (r) {
      var s = sessionMap[String(r.session_id)] || {};
      var sub = subjectMap[s.subject_id] || {};
      lines.push([
        r.trainee_name, r.code || '', r.group_id, s.day_no, s.session_date ? String(s.session_date).slice(0, 10) : '',
        sub.name || s.subject_id || '', s.title || '', r.score, r.total, fmtPct(pct(r.score, r.total)),
        durationCell(r.duration_seconds), cappedSeconds(r.duration_seconds), fmtDate(r.submitted_at), r.timed_out ? 'نعم' : 'لا'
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


  /* ============================ تقرير PDF ====================================
     الأنماط والدالة على مستوى الملف حتى تُختبر من صفحة مستقلة:
     رأس الجدول يتكرر في أول كل صفحة، والصف لا يُقطع بين صفحتين،
     ولا يوجد أي تقسيم يدوي للصفوف (كل قسم جدول واحد). */
  var REPORT_CSS = '@page{size:A4;margin:12mm 10mm 14mm}' +
    '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
    'html,body{margin:0;padding:0}' +
    'body{font-family:"Noto Sans Arabic","Segoe UI",sans-serif;color:#1b2430;font-size:9.6px}' +
    '.top{display:flex;align-items:center;gap:10px;border-bottom:3px solid #13315c;padding-bottom:10px}' +
    '.brand{display:flex;align-items:center;gap:8px}.brand img{width:44px;height:44px;display:block}' +
    '.brand b{font-size:20px;color:#13315c;display:block;line-height:1.1}' +
    '.brand small{display:block;color:#5c6b80;font-size:10px}' +
    'h1{font-size:15px;color:#13315c;margin:10px 0 6px}' +
    'h2{font-size:12px;color:#13315c;margin:14px 0 5px;page-break-after:avoid;break-after:avoid}' +
    '.meta{background:#f2f5fa;border:1px solid #dbe3ee;border-radius:6px;padding:6px 9px;margin-bottom:8px}' +
    '.totals{display:flex;gap:8px;margin:8px 0 4px}' +
    '.card{flex:1;border:1px solid #dbe3ee;border-radius:6px;padding:8px;text-align:center}' +
    '.card b{display:block;color:#13315c;font-size:15px}.card span{color:#5c6b80;font-size:9px}' +
    '.foot{margin-top:14px;border-top:1px solid #dbe3ee;padding-top:6px;color:#5c6b80;font-size:9px;display:flex;justify-content:space-between}' +
    '.sec{page-break-inside:auto;break-inside:auto}' +
    'table{width:100%;border-collapse:collapse;font-size:9px;margin:0 0 6px}' +
    'thead{display:table-header-group}' +
    'tfoot{display:table-row-group}' +
    'thead th{background:#13315c;color:#fff;font-weight:600;padding:4px 3px;border:1px solid #13315c}' +
    'thead tr.secrow th{background:#fff;color:#13315c;text-align:right;font-size:11px;padding:5px 6px}' +
    'tbody td{padding:3px;border:1px solid #dbe3ee}tbody tr:nth-child(even) td{background:#f7f9fc}' +
    'tfoot td{background:#e8eef6;font-weight:600;border:1px solid #b9c6da;padding:5px}' +
    'tr,td,th{page-break-inside:avoid;break-inside:avoid}' +
    '.num{text-align:center}';

  function rHmsReport(sec) {
    var v = Math.max(0, Math.round(Number(sec) || 0));
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(Math.floor(v / 3600)) + ':' + p(Math.floor((v % 3600) / 60)) + ':' + p(v % 60);
  }

  function reportHtml(rep) {
    var t = rep.overall || { count: 0, avgPct: 0, bestPct: 0, avgSec: 0 };
    function tableFor(sec, title) {
      var titleHtml = title ? '<h2>' + esc(title) + '</h2>' : '';
      if (!sec.rows.length) return titleHtml + '<p style="color:#5c6b80">لا توجد صفوف.</p>';
      var head = sec.columns.map(function (c) { return '<th' + (c.align === 'right' ? '' : ' class="num"') + '>' + esc(c.label) + '</th>'; }).join('');
      var body = sec.rows.map(function (row) {
        return '<tr>' + row.cells.map(function (v, ci) {
          var c = sec.columns[ci] || {};
          var val = (typeof v === 'number' && c.type === 'percent') ? (Math.round(v * 1000) / 10 + '%') : (v === null || v === undefined ? '' : v);
          var cls = c.align === 'right' ? '' : ' class="num"';
          var inner = (ci === sec.columns.length - 1 && typeof v === 'string') ? '<span dir="ltr">' + esc(val) + '</span>' : esc(val);
          return '<td' + cls + '>' + inner + '</td>';
        }).join('') + '</tr>';
      }).join('');
      var foot = sec.totals ? '<tfoot><tr>' + sec.totals.map(function (v, ci) {
        var c = sec.columns[ci] || {};
        var val = (typeof v === 'number' && c.type === 'percent') ? (Math.round(v * 1000) / 10 + '%') : (v === null || v === undefined ? '' : v);
        return '<td class="num">' + esc(val) + '</td>';
      }).join('') + '</tr></tfoot>' : '';
      var titleRow = title ? '<tr class="secrow"><th colspan="' + sec.columns.length + '">' + esc(title) + '</th></tr>' : '';
      return '<div class="sec">' + (title ? '' : titleHtml) + '<table><thead>' + titleRow + '<tr>' + head + '</tr></thead><tbody>' + body + '</tbody>' + foot + '</table></div>';
    }
    return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>تقرير نتائج — مواهب</title><style>' + REPORT_CSS + '</style></head><body>' +
      '<div class="top"><div class="brand">' + (root.QZ_LOGO ? '<img src="' + root.QZ_LOGO + '" alt="مواهب">' : '') +
      '<div><b>مواهب</b><small>بوابة التدريب</small></div></div>' +
      '<div style="margin-inline-start:auto;text-align:left;color:#5c6b80">تقرير نتائج المدرب<br>تاريخ الإصدار: <span dir="ltr">' + rep.issued + '</span></div></div>' +
      '<h1>' + esc(rep.heading) + '</h1>' +
      '<div class="meta">' + esc(rep.meta) + '</div>' +
      '<div class="totals">' +
      '<div class="card"><b>' + t.count + '</b><span>عدد المحاولات</span></div>' +
      '<div class="card"><b>' + t.avgPct + '%</b><span>متوسط النسبة</span></div>' +
      '<div class="card"><b>' + t.bestPct + '%</b><span>أفضل نتيجة</span></div>' +
      '<div class="card"><b>' + rHmsReport(t.avgSec) + '</b><span>متوسط الزمن</span></div>' +
      '</div>' +
      rep.sections.map(function (sec) { return tableFor(sec, rep.sections.length > 1 ? sec.title : null); }).join('') +
      '<div class="foot"><span>مواهب — تقرير آلي من قاعدة البيانات</span><span>أُصدر في <span dir="ltr">' + rep.issued + '</span></span></div>' +
      '</body></html>';
  }

  root.QZ_REPORT_PDF = { build: reportHtml, css: REPORT_CSS };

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

  /* حساب العرض admin@talents.app: أزرار الحذف متخفية عنه لأن القاعدة بترفض الحذف منه */
  function demoAdmin() {
    var e = (user && user.email) || '';
    if (!e) { try { e = sessionStorage.getItem('quizora-instructor-email') || ''; } catch (err) {} }
    return String(e).toLowerCase() === 'admin@talents.app';
  }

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
  /* نفس التحويل لكن بيرجّع النص الأصلي لو مش تاريخ ISO (يستخدمه جدول التحكم) */
  function toDmy(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return m ? (m[3] + '/' + m[2] + '/' + m[1]) : String(iso || '');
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
      else if (key === 'code') { av = a.code || ''; bv = b.code || ''; }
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
        '<h1>إدارة المواهب</h1><p>يُرجى <a href="#loginEmail">تسجيل الدخول</a> لعرض النتائج.</p>' +
        '' +
        (msg ? '<div class="dash-error">' + esc(msg) + '</div>' : '') +
        '<label>البريد أو اسم المستخدم<input type="text" id="loginEmail" placeholder="البريد أو اسم المستخدم" autocomplete="username" dir="ltr"></label>' +
        '<label>كلمة المرور<span class="qz-pass-field">'
          + '<input type="password" id="loginPass" autocomplete="current-password">'
          + '<button type="button" class="qz-pass-eye" id="loginEye" aria-label="إظهار كلمة المرور" aria-pressed="false" title="إظهار كلمة المرور">'
          + '<span class="qz-eye-on" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1.9 12S5.6 5.6 12 5.6 22.1 12 22.1 12 18.4 18.4 12 18.4 1.9 12 1.9 12z"/><circle cx="12" cy="12" r="3.1"/></svg></span>'
          + '<span class="qz-eye-off" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1.9 12S5.6 5.6 12 5.6 22.1 12 22.1 12 18.4 18.4 12 18.4 1.9 12 1.9 12z"/><circle cx="12" cy="12" r="3.1"/><line x1="3.6" y1="20.4" x2="20.4" y2="3.6"/></svg></span>'
          + '</button></span></label>' +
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
    /* --------- إظهار / إخفاء كلمة المرور (أيقونة العين) --------- */
    var eyeBtn = $('loginEye');
    if (passEl && eyeBtn) {
      eyeBtn.addEventListener('click', function () {
        var show = passEl.type === 'password';
        passEl.type = show ? 'text' : 'password';
        eyeBtn.classList.toggle('is-on', show);
        eyeBtn.setAttribute('aria-pressed', show ? 'true' : 'false');
        var lbl = show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور';
        eyeBtn.setAttribute('aria-label', lbl);
        eyeBtn.setAttribute('title', lbl);
        try {
          passEl.focus();
          var n = passEl.value.length;
          passEl.setSelectionRange(n, n);
        } catch (err) { /* بعض المتصفحات القديمة */ }
      });
    }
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
    setTimeout(function () { try { updateBcCount(); } catch (e) {} }, 900);
    $('dashboardTools').hidden = false;
    $('dashboardLogout').hidden = false;
    $('dashboardLogout').onclick = function () {
      api.signOut().then(function () { user = null; renderLogin(); });
    };
    $('refreshBtn').addEventListener('click', function () { load(); });
    var bcTo = $('bcTo');
    if (bcTo) bcTo.addEventListener('change', function () {
      var v = this.value;
      var gw = $('bcGroupWrap'), cw = $('bcCodeWrap');
      if (gw) gw.style.display = v === 'group' ? '' : 'none';
      if (cw) cw.style.display = v === 'code' ? '' : 'none';
      updateBcCount();
    });
    var bcGroupEl = $('bcGroup');
    if (bcGroupEl) bcGroupEl.addEventListener('change', updateBcCount);
    var bcCodeEl = $('bcCode');
    if (bcCodeEl) bcCodeEl.addEventListener('input', updateBcCount);
    var ruleSave = $('ruleSave');
    if (ruleSave) ruleSave.addEventListener('click', function () {
      var st = $('ruleState');
      var v = {
        not_tested_days: Number(($('ruleNotTested') || {}).value || 0),
        inactive_days: Number(($('ruleInactive') || {}).value || 0),
        absence_missed: Number(($('ruleAbsence') || {}).value || 0)
      };
      if (!(v.not_tested_days > 0) || !(v.inactive_days > 0) || !(v.absence_missed > 0)) {
        if (st) st.textContent = 'كل الحدود لازم تكون رقم أكبر من صفر.';
        return;
      }
      ruleSave.disabled = true;
      if (st) st.textContent = 'جار الحفظ…';
      api.setRules(v).then(function (res) {
        if (st) st.textContent = (res && res.ok) ? 'تم حفظ الحدود.' : 'تعذر الحفظ.';
        if (res && res.ok) loadNotifications();
      }).catch(function () { if (st) st.textContent = 'تعذر الحفظ.'; })
        .then(function () { ruleSave.disabled = false; });
    });
    var bcSend = $('bcSend');
    if (bcSend) bcSend.addEventListener('click', function () {
      var to = ($('bcTo') || {}).value || 'all';
      var body = ($('bcBody') || {}).value || '';
      var title = ($('bcTitle') || {}).value || '';
      var state = $('bcState');
      if (body.trim().length < 2) { if (state) state.textContent = 'اكتب نص الرسالة أولًا.'; return; }
      var opts = { title: title.trim(), body: body.trim(), all: to === 'all' };
      if (to === 'group') opts.group = ($('bcGroup') || {}).value;
      if (to === 'code') {
        var c = (($('bcCode') || {}).value || '').trim().toUpperCase();
        if (!c) { if (state) state.textContent = 'اكتب كود المتدرب.'; return; }
        opts.codes = [c];
      }
      bcSend.disabled = true;
      if (state) state.textContent = 'جار الإرسال…';
      api.adminBroadcast(opts).then(function (res) {
        if (state) state.textContent = 'تم الإرسال إلى ' + (res.recipients || 0) + ' متدرب.';
        if ($('bcBody')) $('bcBody').value = '';
        if ($('bcTitle')) $('bcTitle').value = '';
        loadSent();
        loadNotifications();
        updateBcCount();
      }).catch(function (e) {
        if (state) state.textContent = 'تعذر الإرسال: ' + (e && e.message ? e.message : '');
      }).then(function () { bcSend.disabled = false; });
    });
    var attBtn = $('attLoad');
    if (attBtn) attBtn.addEventListener('click', function () {
      var sel = $('attPick');
      attSession = sel ? sel.value : null;
      if (attSession) loadAttendance(attSession);
    });
    var attSel = $('attPick');
    if (attSel) attSel.addEventListener('change', function () { attSession = this.value; loadAttendance(attSession); });
    var bell = $('dashBell');
    if (bell) bell.addEventListener('click', function () { toggleNotifPanel(); });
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
    if ($('pdfBtn')) $('pdfBtn').addEventListener('click', exportReportPdf);
    if ($('xlsxBtn')) $('xlsxBtn').addEventListener('click', exportReportXlsx);
    if ($('rKind')) $('rKind').addEventListener('change', syncReportBar);

    /* -------------------------- تقرير النتائج (PDF / Excel) ------------------ */
    var REPORT_MAX_SECONDS = 4 * 3600;

    function rHms(sec) {
      var v = Math.max(0, Math.round(Number(sec) || 0));
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      return p(Math.floor(v / 3600)) + ':' + p(Math.floor((v % 3600) / 60)) + ':' + p(v % 60);
    }
    function reportPeriod() {
      if (!filter.from && !filter.to) return 'كل الفترات';
      return 'من ' + (dmyText(filter.from) || 'البداية') + ' إلى ' + (dmyText(filter.to) || 'الآن');
    }
    function reportIssued() {
      var d = new Date();
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    }
    function traineeName(r) { return (r.trainee_name || '').trim() || 'بدون اسم'; }
    /* اسم المجموعة وكودها من نفس المصدر (جدول المجموعات) عشان مايتلخبطش مع رقم اليوم */
    function groupLabel(id) {
      if (!id) return '';
      var g = (cat.groups || []).filter(function (x) { return x.id === id; })[0];
      return g ? (g.name + ' (' + id + ')') : id;
    }

    function attRow(r, i) {
      var se = sessionMap[String(r.session_id)] || {};
      var sub = subjectMap[se.subject_id] || {};
      var raw = Number(r.duration_seconds) || 0;
      var sec = Math.min(raw, REPORT_MAX_SECONDS);
      var badTime = raw > REPORT_MAX_SECONDS;
      return {
        n: i + 1,
        trainee: traineeName(r),
        gid: se.group_id || r.group_id || '',
        group: groupLabel(se.group_id || r.group_id || ''),
        day: se.day_no || '',
        date: dmyText(se.session_date),
        subject: sub.name || se.subject_id || '',
        title: se.title || '',
        score: r.score,
        total: r.total,
        pct: pct(r.score, r.total),
        sec: sec,
        dur: badTime ? '—' : rHms(sec),
        submitted: fmtDate(r.submitted_at)
      };
    }
    function totalsOf(rows) {
      var n = rows.length;
      var pcts = rows.map(function (r) { return r.pct; }).filter(function (v) { return v !== null && v !== undefined; });
      var times = rows.map(function (r) { return r.sec; });
      return {
        count: n,
        avgPct: pcts.length ? Math.round(pcts.reduce(function (a, b) { return a + b; }, 0) / pcts.length * 10) / 10 : 0,
        bestPct: pcts.length ? Math.max.apply(null, pcts) : 0,
        avgSec: n ? Math.round(times.reduce(function (a, b) { return a + b; }, 0) / n) : 0
      };
    }
    var ATT_COLS = [
      { label: '#', width: 6 },
      { label: 'المتدرب', width: 22, align: 'right' },
      { label: 'المجموعة', width: 14 },
      { label: 'اليوم', width: 7 },
      { label: 'تاريخ الجلسة', width: 13 },
      { label: 'المادة', width: 14, align: 'right' },
      { label: 'عنوان الجلسة', width: 34, align: 'right' },
      { label: 'الدرجة', width: 8 },
      { label: 'من', width: 7 },
      { label: 'النسبة', width: 9, type: 'percent' },
      { label: 'الزمن', width: 11 },
      { label: 'وقت التسليم', width: 18 }
    ];
    var SES_COLS = [
      { label: '#', width: 6 },
      { label: 'المجموعة', width: 14 },
      { label: 'اليوم', width: 7 },
      { label: 'تاريخ الجلسة', width: 13 },
      { label: 'المادة', width: 14, align: 'right' },
      { label: 'عنوان الجلسة', width: 34, align: 'right' },
      { label: 'عدد المحاولات', width: 12 },
      { label: 'أفضل نسبة', width: 11, type: 'percent' },
      { label: 'متوسط النسبة', width: 12, type: 'percent' },
      { label: 'متوسط الزمن', width: 12 }
    ];

    var SUM_COLS = [
      { label: '#', width: 6 },
      { label: 'المجموعة', width: 22, align: 'right' },
      { label: 'عدد المحاولات', width: 13 },
      { label: 'متوسط النسبة', width: 13, type: 'percent' },
      { label: 'أفضل نتيجة', width: 12, type: 'percent' },
      { label: 'متوسط الزمن', width: 13 }
    ];

    function attCells(r) {
      return [r.n, r.trainee, r.group, r.day, r.date, r.subject, r.title, r.score, r.total, r.pct === null ? '' : r.pct / 100, r.dur, r.submitted];
    }
    function attTotalsRow(t) {
      return ['', 'الإجماليات', t.count + ' محاولة', '', '', '', '', '', '', t.avgPct / 100, rHms(t.avgSec), ''];
    }

    function reportKind() { return (($('rKind') || {}).value) || 'group'; }
    function reportTraineeValue() { return (($('rTrainee') || {}).value) || ''; }

    function buildReport() {
      var list = sorted(filtered());
      var kind = reportKind();
      var period = reportPeriod();
      var issued = reportIssued();
      var sections = [], overall = null, heading = '', meta = '';

      if (kind === 'trainee') {
        var wanted = reportTraineeValue();
        if (!wanted && list.length) wanted = traineeName(list[0]);
        var mine = list.filter(function (r) { return traineeName(r) === wanted; });
        var trows = mine.map(attRow);
        overall = totalsOf(trows);
        heading = 'تقرير المتدرب: ' + (wanted || '—');
        meta = 'المتدرب: ' + (wanted || '—') + '   ·   ' + period + '   ·   عدد المحاولات: ' + trows.length;
        var bySes = {};
        mine.forEach(function (r) {
          var k = String(r.session_id);
          bySes[k] = bySes[k] || { rows: [] };
          bySes[k].rows.push(r);
        });
        var sesRows = Object.keys(bySes).map(function (k, i) {
          var se = sessionMap[k] || {};
          var sub = subjectMap[se.subject_id] || {};
          var rr = bySes[k].rows.map(attRow);
          var tt = totalsOf(rr);
          return {
            n: i + 1, group: se.group_id || '', day: se.day_no || '', date: dmyText(se.session_date),
            subject: sub.name || se.subject_id || '', title: se.title || '',
            count: tt.count, best: tt.bestPct / 100, avgPct: tt.avgPct / 100, avgDur: rHms(tt.avgSec)
          };
        }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
        sections.push({
          sheetName: 'ملخص الجلسات', title: 'ملخص جلسات المتدرب', columns: SES_COLS,
          rows: sesRows.map(function (r) { return { cells: [r.n, r.group, r.day, r.date, r.subject, r.title, r.count, r.best, r.avgPct, r.avgDur] }; }),
          totals: null
        });
        sections.push({ sheetName: 'محاولات المتدرب', title: 'تفصيل محاولات المتدرب', columns: ATT_COLS, rows: trows.map(function (r) { return { cells: attCells(r) }; }), totals: attTotalsRow(overall) });
      } else if (kind === 'all') {
        var arows = list.map(attRow);
        overall = totalsOf(arows);
        heading = 'تقرير كل المجموعات';
        meta = 'كل المجموعات   ·   ' + period + '   ·   عدد المحاولات: ' + arows.length;
        var gids = [];
        (cat.groups || []).forEach(function (g) { gids.push(g.id); });
        arows.forEach(function (r) { if (r.gid && gids.indexOf(r.gid) < 0) gids.push(r.gid); });
        gids.sort();
        var sumRows = gids.map(function (g, i) {
          var gr = arows.filter(function (r) { return r.gid === g; });
          var gt = totalsOf(gr);
          return { cells: [i + 1, groupLabel(g), gt.count, gt.count ? gt.avgPct / 100 : 0, gt.count ? gt.bestPct / 100 : 0, gt.count ? rHms(gt.avgSec) : '00:00:00'] };
        });
        sections.push({ sheetName: 'ملخص المجموعات', title: 'ملخص المجموعات', columns: SUM_COLS, rows: sumRows, totals: null });
        gids.forEach(function (g) {
          var gr = arows.filter(function (r) { return r.gid === g; });
          if (!gr.length) return;
          var gt = totalsOf(gr);
          sections.push({
            sheetName: 'تفصيل ' + g, title: 'تفصيل محاولات: ' + groupLabel(g), columns: ATT_COLS,
            rows: gr.map(function (r, i) { var c = attCells(r); c[0] = i + 1; return { cells: c }; }),
            totals: attTotalsRow(gt)
          });
        });
      } else {
        var grows = list.map(attRow);
        overall = totalsOf(grows);
        var se0 = filter.session ? (sessionMap[String(filter.session)] || {}) : null;
        var g0 = (cat.groups || []).filter(function (x) { return x.id === filter.group; })[0];
        var sub0 = se0 && se0.subject_id ? (subjectMap[se0.subject_id] || {}) : null;
        var parts = [];
        parts.push('المجموعة: ' + (g0 ? g0.name : 'كل المجموعات'));
        parts.push('الجلسة: ' + (se0 ? ('اليوم ' + se0.day_no + ' — ' + (se0.title || '')) : 'كل الجلسات'));
        if (sub0) parts.push('المادة: ' + (sub0.name || se0.subject_id));
        if (se0 && se0.session_date) parts.push('تاريخ الجلسة: ' + dmyText(se0.session_date));
        parts.push('الفترة: ' + period);
        heading = 'تقرير نتائج الجلسة';
        meta = parts.join('   ·   ');
        sections.push({ sheetName: 'نتائج الجلسة', title: 'تقرير نتائج الجلسة', columns: ATT_COLS, rows: grows.map(function (r) { return { cells: attCells(r) }; }), totals: attTotalsRow(overall) });
      }

      return { kind: kind, heading: heading, meta: meta, issued: issued, overall: overall, sections: sections };
    }

    function exportReportXlsx() {
      var rep = buildReport();
      if (!rep.overall.count) { toast('لا توجد نتائج لتصديرها'); return; }
      var sheets = rep.sections.map(function (sec) {
        return {
          sheetName: sec.sheetName,
          title: 'مواهب — ' + sec.title,
          meta: rep.meta,
          issuedLabel: 'تاريخ الإصدار: ' + rep.issued,
          logo: window.QZ_LOGO || null,
          columns: sec.columns,
          rows: sec.rows,
          totals: sec.totals
        };
      });
      var blob = window.QZ_REPORT.build({ sheets: sheets });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'quizora-report-' + new Date().toISOString().slice(0, 10) + '.xlsx';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 1500);
      toast('تم تنزيل تقرير Excel');
    }

    function exportReportPdf() {
      var rep = buildReport();
      if (!rep.overall.count) { toast('لا توجد نتائج لتصديرها'); return; }
      var html = reportHtml(rep);
      var w = window.open('', '_blank');
      if (!w) { toast('المتصفح منع فتح نافذة التقرير'); return; }
      w.document.open();
      w.document.write(html);
      w.document.close();
      setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 400);
    }

    function fillReportTrainees() {
      var sel = $('rTrainee');
      if (!sel) return;
      var seen = {}, names = [];
      sorted(filtered()).forEach(function (r) {
        var n = traineeName(r);
        if (!seen[n]) { seen[n] = 1; names.push(n); }
      });
      names.sort();
      var cur = sel.value;
      sel.innerHTML = names.map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + '</option>'; }).join('') || '<option value="">لا يوجد متدربون</option>';
      if (cur && names.indexOf(cur) >= 0) sel.value = cur;
    }
    function syncReportBar() {
      var kind = reportKind();
      if ($('rTraineeWrap')) $('rTraineeWrap').style.display = kind === 'trainee' ? '' : 'none';
      if (kind === 'trainee') fillReportTrainees();
      if ($('reportHint')) {
        $('reportHint').textContent = kind === 'all'
          ? 'إجمالي عام ثم تفصيل لكل مجموعة'
          : (kind === 'trainee' ? 'محاولات المتدرب وتفصيل جلسة جلسة' : 'نتائج المجموعة في الفلترة المختارة');
      }
    }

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
    /* الفلترة بالتاريخ بتحصل وانت بتكتب: أول ما الرقم يكتمل يوم/شهر/سنة الجدول
       والمؤشرات يتحدثوا فورًا، من غير ما الحقل يتكتب فيه من جديد وسط الكتابة. */
    function applyDates(from, to) {
      var f = toIsoDate(from), t = toIsoDate(to);
      filter.from = (f === null ? filter.from : (f || ''));
      filter.to = (t === null ? filter.to : (t || ''));
      renderAll();
      loadDevStats();
    }
    function bindDateInput(id, which) {
      var el = $(id);
      if (!el) return;
      var timer = null;
      el.addEventListener('input', function () {
        var v = String(this.value || '');
        clearTimeout(timer);
        var full = /^\s*\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}\s*$/.test(v);
        if (v.trim() && !full) return;
        timer = setTimeout(function () {
          applyDates(which === 'from' ? v : toDmy(filter.from), which === 'to' ? v : toDmy(filter.to));
        }, 300);
      });
    }
    ['fFrom', 'ctrlFrom'].forEach(function (id) { bindDateInput(id, 'from'); });
    ['fTo', 'ctrlTo'].forEach(function (id) { bindDateInput(id, 'to'); });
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
        '<div><h1>إدارة المواهب</h1><p>نتائج المتدربين · <span id="whoami">' + esc((user && user.email) || '') + '</span></p></div>' +
        '<div class="dash-actions">' +
          '<span id="dashBellWrap" style="position:relative;display:inline-block">' +
            '<button class="btn btn-quiet" id="dashBell" type="button" aria-label="الإشعارات">\uD83D\uDD14 ' +
              '<span id="dashBellCount" style="display:none;min-width:18px;height:18px;line-height:18px;border-radius:999px;background:#c5342b;color:#fff;font-size:11px;font-weight:700;padding:0 5px"></span>' +
            '</button>' +
          '</span>' +
          '<button class="btn btn-quiet" id="refreshBtn">تحديث</button>' +
          '<button class="btn btn-quiet" id="csvBtn">تنزيل CSV</button>' +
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
      '<div class="dash-report">' +
        '<label>نوع التقرير<select id="rKind">' +
          '<option value="group">مجموعة واحدة</option>' +
          '<option value="all">كل المجموعات</option>' +
          '<option value="trainee">متدرب واحد</option>' +
        '</select></label>' +
        '<label id="rTraineeWrap">المتدرب<select id="rTrainee"></select></label>' +
        '<button class="btn btn-primary" id="pdfBtn">تقرير PDF</button>' +
        '<button class="btn btn-secondary" id="xlsxBtn">إكسل منسّق</button>' +
        '<span class="dash-hint" id="reportHint"></span>' +
      '</div>' +
      '<div class="kpis" id="kpis"></div>' +
      '<div class="dash-grid">' +
        '<section class="dash-card"><h2>النتائج</h2><div id="tblResults" class="table-wrap"></div></section>' +
        '<section class="dash-card"><h2>متوسط كل جلسة</h2><div id="tblSessions" class="table-wrap"></div></section>' +
        '<section class="dash-card"><h2>متوسط كل متدرب</h2><div id="tblTrainees" class="table-wrap"></div></section>' +
        '<section class="dash-card dash-wide"><h2>إحصائية التطوير — قبل التدريب وبعده</h2>' +
          '<div id="devSummary" class="dev-sum"></div>' +
          '<div id="devChart" class="dev-chart"></div>' +
          '<div id="tblDev" class="table-wrap"></div>' +
          '<div class="dash-actions" style="margin-top:10px"><button class="btn btn-quiet" id="devCsvBtn">تنزيل CSV للإحصائية</button></div>' +
        '</section>' +
        '<section class="dash-card dash-wide"><h2>محاولات دخول بكود غير صحيح</h2>' +
          '<div class="dash-hint" id="codeCount"></div>' +
          '<div id="tblCodes" class="table-wrap"></div></section>' +
        '<section class="dash-card dash-wide"><h2>رسالة جديدة إلى المتدربين</h2>' +
          '<div class="dash-hint">اكتب رسالة وحدّد المستلمين (كل المتدربين · مجموعة · متدرب بالكود). تُحفظ مرة واحدة لكل المستلمين وتظهر في «رسائلي» وفي الجرس.</div>' +
          composeCardHtml() + '</section>' +
        '<section class="dash-card dash-wide"><h2>حدود التنبيهات</h2>' +
          '<div class="dash-hint">الأرقام اللي بيبني عليها الجرس تنبيهاته. تُحفظ في القاعدة وتُطبَّق على المتدربين فورًا.</div>' +
          '<div class="dash-filters dash-filters-inline">' +
            '<label>تنبيه «لم يُختبر» بعد<input type="number" id="ruleNotTested" min="1" max="60" style="width:90px"></label>' +
            '<label>تنبيه «غير نشط» بعد<input type="number" id="ruleInactive" min="1" max="120" style="width:90px"></label>' +
            '<label>غياب يستدعي تنبيهًا بعد<input type="number" id="ruleAbsence" min="1" max="20" style="width:90px"></label>' +
            '<button class="btn btn-primary" id="ruleSave" type="button">حفظ الحدود</button>' +
            '<span class="dash-hint" id="ruleState"></span>' +
          '</div>' +
        '</section>' +
        '<section class="dash-card dash-wide"><h2>تسجيل الحضور</h2>' +
          '<div class="dash-hint">اختر الجلسة، ثم علّم كل متدرب: حاضر / بعذر / غائب. يُحفظ فورًا ويظهر للمتدرب في «حضوري».</div>' +
          attendanceCardHtml() + '</section>' +
        '<section class="dash-card dash-wide"><h2>البريد الوارد من المتدربين <span class="tag" id="msgUnread"></span></h2>' +
          '<div class="dash-hint">رسائل المتدربين إليك — الاسم والكود ووقت الإرسال، وتقدر ترد على كل رسالة من هنا.</div>' +
          '<div id="tblMessages" class="table-wrap"></div></section>' +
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
      var bg = $('bcGroup');
      if (bg) {
        var bprev = bg.value;
        bg.innerHTML = (cat.groups || []).map(function (x) {
          return '<option value="' + esc(x.id) + '">' + esc(x.name) + ' (' + esc(x.id) + ')</option>';
        }).join('');
        if (bprev) bg.value = bprev;
      }
      setTimeout(updateBcCount, 400);
      var ap = $('attPick');
      if (ap && !ap.options.length) {
        var alist = (cat.sessions || []).slice().sort(function (a, b) {
          return String(b.session_date || '').localeCompare(String(a.session_date || ''));
        });
        ap.innerHTML = alist.map(function (x) {
          return '<option value="' + esc(x.id) + '">' + esc(x.group_id) + ' · اليوم ' + esc(x.day_no) + ' · ' + esc(x.title) + '</option>';
        }).join('');
      }
      fillSessionFilter();
      renderAll();
      loadDevStats();
      loadCodeAttempts();
      loadMessages();
      loadSent();
      fillRules();
      loadNotifications();
      if (!window.__dashNotifPoll) window.__dashNotifPoll = setInterval(function () { loadNotifications(); }, 60000);
    }).catch(function (e) {
      toast('تعذر تحميل النتائج: ' + (e && e.message ? e.message : ''));
      if (e && e.status === 401) { user = null; renderLogin('انتهت جلسة الدخول، سجّل الدخول من جديد.'); }
    });
  }

  function renderAll() {
    var all = sorted(filtered());
    all.forEach(function (r) { r.cancelled = !!(r.cancelled_at || r.cancelled); });
    var list = all.filter(function (r) { return !r.cancelled; });
    var kpi = $('kpis');
    var pcts = list.map(function (r) { return pct(r.score, r.total); });
    var names = {};
    list.forEach(function (r) { names[(r.trainee_name || '').trim()] = 1; });
    if (kpi) {
      kpi.innerHTML = [
        card('المحاولات', list.length),
        card('المتدربون', Object.keys(names).length),
        card('متوسط النسبة', fmtPct(avg(pcts))),
        card('متوسط الزمن', fmtClock(avg(list.map(function (r) { return cappedSeconds(r.duration_seconds); })))),
        card('أفضل نتيجة', list.length ? Math.max.apply(null, list.map(function (r) { return pct(r.score, r.total) || 0; })) + '%' : '—')
      ].join('');
    }
    var cnt = $('dashCount');
    if (cnt) cnt.textContent = list.length + ' محاولة' + (filter.group ? ' · ' + filter.group : '') + (filter.session ? ' · جلسة محددة' : '') + rangeLabel();
    if (typeof syncReportBar === 'function') syncReportBar();

    renderResults(all);
    renderSessionAverages(list);
    renderTraineeAverages(list);
    renderCodes();
    renderControl();
  }

  /* ---------------- رسالة جديدة من الإدارة ---------------- */
  function fillRules() {
    if (!api || !api.rules) return;
    api.rules().then(function (r) {
      if (!r) return;
      var a = $('ruleNotTested'), b = $('ruleInactive'), c = $('ruleAbsence');
      if (a && r.not_tested_days) a.value = r.not_tested_days;
      if (b && r.inactive_days) b.value = r.inactive_days;
      if (c && r.absence_missed) c.value = r.absence_missed;
    });
  }

  function bcOpts() {
    var to = ($('bcTo') || {}).value || 'all';
    var o = { all: to === 'all' };
    if (to === 'group') o.group = ($('bcGroup') || {}).value || null;
    if (to === 'code') {
      var c = (($('bcCode') || {}).value || '').trim().toUpperCase();
      o.codes = c ? [c] : null;
    }
    return o;
  }
  function updateBcCount() {
    var box = $('bcCount');
    if (!box || !api || !api.broadcastCount) return;
    var o = bcOpts();
    if (o.codes && !o.codes.length) { box.textContent = ''; return; }
    if (o.group !== undefined && !o.group) { box.textContent = ''; return; }
    box.textContent = 'جار الحساب…';
    api.broadcastCount(o).then(function (n) {
      box.textContent = (n === null) ? '' : ('هيوصل إلى ' + n + ' متدرب');
    });
  }

  function composeCardHtml() {
    var groups = (cat.groups || []).map(function (g) {
      return '<option value="' + esc(g.id) + '">' + esc(g.name) + ' (' + esc(g.id) + ')</option>';
    }).join('');
    return '<div class="dash-filters dash-filters-inline">' +
        '<label>المستلمون<select id="bcTo">' +
          '<option value="all">كل المتدربين</option>' +
          '<option value="group">مجموعة كاملة</option>' +
          '<option value="code">متدرب واحد بالكود</option>' +
        '</select></label>' +
        '<label id="bcGroupWrap" style="display:none">المجموعة<select id="bcGroup">' + groups + '</select></label>' +
        '<label id="bcCodeWrap" style="display:none">كود المتدرب<input type="text" id="bcCode" dir="ltr" placeholder="مثال A1B2C3"></label>' +
      '</div>' +
      '<div style="display:grid;gap:8px;margin-top:8px">' +
        '<input type="text" id="bcTitle" placeholder="عنوان الرسالة (اختياري)" style="padding:9px;border:1px solid #cbd5e1;border-radius:10px;font:inherit">' +
        '<textarea id="bcBody" rows="3" placeholder="نص الرسالة" style="padding:9px;border:1px solid #cbd5e1;border-radius:10px;font:inherit"></textarea>' +
        '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">' +
          '<button class="btn btn-primary" id="bcSend" type="button">إرسال الرسالة</button>' +
          '<span class="dash-hint" id="bcCount"></span>' +
          '<span class="dash-hint" id="bcState"></span>' +
        '</div>' +
      '</div>' +
      '<div class="dash-hint" style="margin-top:14px">الرسائل المرسلة وحالة قراءتها</div>' +
      '<div id="bcSent" class="table-wrap"></div>';
  }

  function loadSent() {
    var box = $('bcSent');
    if (!box || !api || !api.adminSent) return;
    api.adminSent().then(function (rows) {
      if (!rows || !rows.length) { box.innerHTML = '<p class="dash-empty">لا توجد رسائل مرسلة بعد.</p>'; return; }
      var html = '<table class="dash-table"><thead><tr><th>الوقت</th><th>العنوان</th><th>النص</th><th>المستلمون</th><th>قرأها</th></tr></thead><tbody>';
      rows.forEach(function (r) {
        html += '<tr><td data-l="الوقت">' + esc(fmtDate(r.at)) + '</td>' +
          '<td data-l="العنوان">' + esc(r.title || '—') + '</td>' +
          '<td data-l="النص">' + esc(r.body || '') + '</td>' +
          '<td data-l="المستلمون">' + esc(String(r.recipients || 0)) + '</td>' +
          '<td data-l="قرأها">' + esc(String(r.read || 0)) + '</td></tr>';
      });
      html += '</tbody></table>';
      box.innerHTML = html;
    }).catch(function () { box.innerHTML = '<p class="dash-empty">تعذر تحميل الرسائل</p>'; });
  }

  /* ---------------- تسجيل الحضور ---------------- */
  var attSession = null;

  function attendanceCardHtml() {
    var list = (cat.sessions || []).slice().sort(function (a, b) {
      return String(b.session_date || '').localeCompare(String(a.session_date || ''));
    });
    var opts = list.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (String(attSession) === String(s.id) ? ' selected' : '') + '>' +
        esc(s.group_id) + ' · اليوم ' + esc(s.day_no) + ' · ' + esc(toDmy(String(s.session_date || '').slice(0, 10))) + ' · ' + esc(s.title) + '</option>';
    }).join('');
    return '<div class="dash-filters dash-filters-inline">' +
        '<label>الجلسة<select id="attPick">' + opts + '</select></label>' +
        '<button class="btn btn-quiet" id="attLoad">عرض متدربي الجلسة</button>' +
        '<span class="dash-hint" id="attCount"></span>' +
      '</div>' +
      '<div id="attList" class="table-wrap"></div>';
  }

  function loadAttendance(sessionId) {
    var box = $('attList');
    if (!box || !api || !api.attendanceSession) return;
    box.innerHTML = '<p class="dash-empty">جار التحميل…</p>';
    api.attendanceSession(sessionId).then(function (res) {
      if (!res || !res.ok) { box.innerHTML = '<p class="dash-empty">' + esc((res && res.reason) || 'تعذر التحميل') + '</p>'; return; }
      var rows = res.trainees || [];
      var cnt = $('attCount');
      var marked = rows.filter(function (r) { return !!r.status; }).length;
      if (cnt) cnt.textContent = rows.length + ' متدرب · تم تسجيل ' + marked;
      if (!rows.length) { box.innerHTML = '<p class="dash-empty">لا يوجد متدربون في مجموعة هذه الجلسة.</p>'; return; }
      var html = '<table class="dash-table"><thead><tr><th>المتدرب</th><th>الكود</th><th>الحالة</th></tr></thead><tbody>';
      rows.forEach(function (r) {
        var st = r.status || '';
        function b(val, label) {
          return '<button class="linklike" data-att="' + esc(r.code) + '" data-val="' + val + '"' +
            (st === val ? ' style="font-weight:800;text-decoration:underline"' : '') + '>' + label + '</button>';
        }
        var extra = r.cancelled
          ? '<span class="tag" style="background:#fee2e2;color:#991b1b">ملغى</span> <button class="linklike" data-attundo="' + esc(r.code) + '">رجوع</button>'
          : (st ? '<button class="linklike" data-attcancel="' + esc(r.code) + '" style="color:#b91c1c">إلغاء</button>' : '');
        html += '<tr><td data-l="المتدرب">' + esc(r.name || '—') + '</td>' +
          '<td data-l="الكود"><span class="tag">' + esc(r.code) + '</span></td>' +
          '<td data-l="الحالة">' + b('present', 'حاضر') + ' ' + b('excused', 'بعذر') + ' ' + b('absent', 'غائب') + ' ' + extra + '</td></tr>';
      });
      html += '</tbody></table>';
      box.innerHTML = html;
      box.querySelectorAll('button[data-attcancel]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var code = btn.getAttribute('data-attcancel');
          api.attendanceCancel(code, sessionId, 'إلغاء من شاشة الحضور').then(function (res) {
            toast(res && res.ok ? 'تم إلغاء التسجيل' : 'تعذر الإلغاء');
            loadAttendance(sessionId);
          }).catch(function () { toast('تعذر الإلغاء'); });
        });
      });
      box.querySelectorAll('button[data-attundo]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var code = btn.getAttribute('data-attundo');
          api.attendanceUncancel(code, sessionId).then(function (res) {
            toast(res && res.ok ? 'تم الرجوع' : 'تعذر الرجوع');
            loadAttendance(sessionId);
          }).catch(function () { toast('تعذر الرجوع'); });
        });
      });
      box.querySelectorAll('button[data-att]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var code = btn.getAttribute('data-att');
          var val = btn.getAttribute('data-val');
          api.attendanceSet(sessionId, code, val).then(function () {
            toast('تم تسجيل الحضور');
            loadAttendance(sessionId);
          }).catch(function (e) { toast('تعذر التسجيل: ' + (e && e.message ? e.message : '')); });
        });
      });
    }).catch(function () { box.innerHTML = '<p class="dash-empty">تعذر التحميل</p>'; });
  }

  /* ---------------- صوت إشعارات الإدارة ---------------- */
  var SND_KEY = 'quizora-notif-sound';
  var sndOn = (function () {
    try { var v = localStorage.getItem(SND_KEY); return v === null ? true : v === '1'; } catch (e) { return true; }
  })();
  var sndCtx = null, sndLastUnread = null, sndPlays = 0;

  function sndSave() { try { localStorage.setItem(SND_KEY, sndOn ? '1' : '0'); } catch (e) {} }

  function sndPlay() {
    if (!sndOn) return false;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      sndCtx = sndCtx || new AC();
      if (sndCtx.state === 'suspended' && sndCtx.resume) sndCtx.resume();
      var t0 = sndCtx.currentTime + 0.02;
      [880, 1174.66].forEach(function (f, i) {
        var o = sndCtx.createOscillator(), g = sndCtx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, t0 + i * 0.17);
        g.gain.setValueAtTime(0.0001, t0 + i * 0.17);
        g.gain.exponentialRampToValueAtTime(0.16, t0 + i * 0.17 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.17 + 0.15);
        o.connect(g);
        g.connect(sndCtx.destination);
        o.start(t0 + i * 0.17);
        o.stop(t0 + i * 0.17 + 0.17);
      });
      sndPlays++;
      window.__notifSoundPlays = sndPlays;
      return true;
    } catch (e) { return false; }
  }

  function sndToggle() {
    sndOn = !sndOn;
    sndSave();
    if (sndOn) sndPlay();
    var b = $('dashSndToggle');
    if (b) b.textContent = sndOn ? 'الصوت: مفعل' : 'الصوت: مكتوم';
    return sndOn;
  }

  function sndMaybePlay(unread) {
    if (unread > 0 && sndLastUnread !== null && unread > sndLastUnread) sndPlay();
    sndLastUnread = unread;
  }

  /* ---------------- جرس إشعارات الإدارة ---------------- */
  var notifItems = [], notifUnread = 0;

  function notifBadge() {
    var c = $('dashBellCount');
    if (!c) return;
    if (notifUnread > 0) { c.textContent = notifUnread; c.style.display = 'inline-block'; }
    else { c.style.display = 'none'; }
  }

  function loadNotifications() {
    if (!api || !api.notifications) return;
    api.notifications({ staff: true }).then(function (res) {
      notifItems = (res && res.items) || [];
      notifUnread = (res && res.unread) || 0;
      notifBadge();
      sndMaybePlay(notifUnread);
    }).catch(function () {});
  }

  function toggleNotifPanel() {
    var p = $('dashNotifPanel');
    if (p) { p.remove(); return; }
    p = document.createElement('div');
    p.id = 'dashNotifPanel';
    p.style.cssText = 'position:absolute;top:52px;left:0;z-index:9999;width:min(380px,92vw);max-height:70vh;overflow:auto;' +
      'background:#fff;border:1px solid #e2e8f0;border-radius:16px;box-shadow:0 18px 40px rgba(15,23,42,.18);padding:10px;font-size:13.5px;text-align:right';
    p.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 6px 8px;gap:8px;flex-wrap:wrap">' +
        '<b>الإشعارات</b>' +
        '<span style="display:flex;gap:6px;align-items:center">' +
          '<button type="button" id="dashSndToggle" style="border:1px solid #dbe3ee;background:#fff;border-radius:999px;padding:4px 10px;font:inherit;font-size:12px;cursor:pointer">' + (sndOn ? 'الصوت: مفعل' : 'الصوت: مكتوم') + '</button>' +
          '<button type="button" id="dashSndTest" style="border:1px solid #dbe3ee;background:#fff;border-radius:999px;padding:4px 10px;font:inherit;font-size:12px;cursor:pointer">تجربة الصوت</button>' +
          '<button type="button" id="dashNotifClose" style="border:0;background:transparent;font:inherit;cursor:pointer;color:#64748b">إغلاق</button>' +
        '</span></div>' +
      (notifItems.length ? notifItems.map(function (it) {
        return '<div style="padding:9px;border-radius:10px;margin-bottom:6px;background:' + (it.read ? '#f8fafc' : '#eef6ff') + '">' +
          '<div style="font-weight:700">' + esc(it.title) + '</div>' +
          '<div style="color:#475569;line-height:1.8">' + esc(it.body || '') + '</div>' +
          '<div style="color:#94a3b8;font-size:11.5px;margin-top:4px">' + esc(fmtDate(it.at)) + '</div>' +
        '</div>';
      }).join('') : '<p style="color:#64748b;text-align:center;padding:16px 0">لا توجد إشعارات.</p>');
    var host = $('dashBellWrap');
    (host || document.body).appendChild(p);
    var close = $('dashNotifClose');
    if (close) close.addEventListener('click', function () { p.remove(); });
    var st = $('dashSndToggle');
    if (st) st.addEventListener('click', function () { sndToggle(); });
    var stt = $('dashSndTest');
    if (stt) stt.addEventListener('click', function () { sndPlay(); });
    var keys = notifItems.filter(function (it) { return !it.read; }).map(function (it) { return it.key; });
    if (keys.length && api.notificationsRead) {
      api.notificationsRead(keys, { staff: true }).then(function () {
        notifItems = notifItems.map(function (it) { it.read = true; return it; });
        notifUnread = 0;
        notifBadge();
      }).catch(function () {});
    }
  }

  /* ---------------- البريد الوارد من المتدربين ---------------- */
  var msgRows = [];

  function loadMessages() {
    if (!api || !api.inbox) return;
    api.inbox(200).then(function (res) {
      msgRows = (res && res.messages) || [];
      var u = $('msgUnread');
      if (u) u.textContent = (res && res.unread) ? res.unread + ' غير مقروء' : '';
      renderMessages();
    }).catch(function () {});
  }

  function renderMessages() {
    var box = $('tblMessages');
    if (!box) return;
    if (!msgRows.length) { box.innerHTML = '<p class="dash-empty">لا توجد رسائل من المتدربين بعد.</p>'; return; }
    var html = '<table class="dash-table"><thead><tr><th>الوقت</th><th>المتدرب</th><th>الكود</th><th>الرسالة</th><th>الرد</th></tr></thead><tbody>';
    msgRows.forEach(function (m) {
      var unread = !m.read_at;
      html += '<tr' + (unread ? ' style="background:#fffbe6"' : '') + '>' +
        '<td data-l="الوقت">' + esc(fmtDate(m.at)) + '</td>' +
        '<td data-l="المتدرب">' + esc(m.name || '—') + '</td>' +
        '<td data-l="الكود"><span class="tag">' + esc(m.code || '—') + '</span></td>' +
        '<td data-l="الرسالة">' + esc(m.body) + '</td>' +
        '<td data-l="الرد">' + (m.reply
          ? '<span style="color:#1e8e3e">' + esc(m.reply) + '</span><br><small>' + esc(fmtDate(m.replied_at)) + '</small>'
          : '<textarea data-reply="' + esc(m.id) + '" rows="2" style="width:100%;min-width:170px;padding:6px;border:1px solid #cbd5e1;border-radius:8px;font:inherit"></textarea>' +
            '<button class="linklike" data-send="' + esc(m.id) + '">إرسال الرد</button>') +
        '</td></tr>';
    });
    html += '</tbody></table>';
    box.innerHTML = html;
    box.querySelectorAll('button[data-send]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-send');
        var ta = box.querySelector('textarea[data-reply="' + id + '"]');
        var text = ta ? ta.value.trim() : '';
        if (!text) { toast('اكتب نص الرد أولًا'); return; }
        api.replyMessage(id, text).then(function () { toast('تم إرسال الرد للمتدرب'); loadMessages(); })
          .catch(function (e) { toast('تعذر الرد: ' + (e && e.message ? e.message : '')); });
      });
    });
    msgRows.filter(function (m) { return !m.read_at; }).slice(0, 30).forEach(function (m) {
      api.markMessageRead(m.id).catch(function () {});
    });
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
    /* نفس الكود في نفس الثانية بيتكرر كتير (ضغطات متتالية)، فبنجمعه في صف واحد
       بعدد مرات التكرار بدل ما يزحم الجدول بصفوف مكررة بلا فايدة. */
    var rawCount = list.length, seen = {}, grouped = [];
    list.forEach(function (r) {
      var k = String(r.created_at || '').slice(0, 19) + '|' + String(r.entered_code || '') + '|' +
        String(r.trainee_name || '') + '|' + String(r.from_group || '') + '|' + String(r.result || '');
      if (seen[k]) { seen[k].n++; return; }
      r.n = 1; seen[k] = r; grouped.push(r);
    });
    list = grouped;
    var cnt = $('codeCount');
    if (cnt) cnt.textContent = list.length + ' محاولة' + (rawCount > list.length ? ' (بعد دمج ' + (rawCount - list.length) + ' تكرار)' : '') + rangeLabel();
    if (!list.length) { box.innerHTML = '<p class="dash-empty">لا توجد محاولات.</p>'; return; }
    var html = '<table class="dash-table"><thead><tr><th>الوقت</th><th>الاسم</th><th>الكود المدخل</th><th>من مجموعة</th><th>مجموعة الكود</th><th>النتيجة</th></tr></thead><tbody>';
    list.slice(0, 50).forEach(function (r) {
      var res = r.result === 'wrong_group' ? 'كود مجموعة أخرى' : 'كود غير صحيح';
      html += '<tr><td data-l="الوقت">' + fmtDate(r.created_at) + (r.n > 1 ? ' <span class="muted">×' + r.n + '</span>' : '') + '</td>' +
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

    /* لو مفيش أي محاولة على الاختبار القبلي أو البعدي، الأرقام كلها فاضية
       فعلاً. نوضح السبب بدل صفوف «—» و«0 من 0» اللي بتبان كأنها عطل. */
    var hasExamAttempts = groups.some(function (g) {
      return (Number(g.with_pre) || 0) > 0 || (Number(g.with_post) || 0) > 0;
    });
    if (!hasExamAttempts) {
      var noExam = groups.filter(function (g) { return !Number(g.has_pre) || !Number(g.has_post); })
        .map(function (g) { return esc(g.group_name || g.group_id); });
      sum.innerHTML = '<div class="dev-group" style="text-align:right">' +
        '<div class="dev-group-head"><b>لا توجد محاولات على الاختبار القبلي أو البعدي بعد</b></div>' +
        '<div style="line-height:1.95;color:#475569;font-size:14px">' +
          'الإحصائية تقارن نتيجة «اختبار قبل التدريب» بنتيجة «اختبار بعد التدريب» لنفس المتدرب. ' +
          'المحاولات العادية على الجلسات اليومية لا تدخل فيها، ولهذا الأرقام فاضية وليست صفرًا في الحساب. ' +
          'تتعبأ تلقائيًا أول ما يدخل المتدربون الاختبارين من بوابة المتدرب.' +
          (noExam.length ? '<br>مجموعات ليس لها أحد الاختبارين: ' + noExam.join('، ') + '.' : '') +
        '</div>' +
      '</div>';
    } else {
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
    }

    var chartBox = $('devChart');
    if (chartBox) {
      var series = [];
      groups.forEach(function (g) {
        var nm = String(g.group_name || g.group_id || '');
        series.push({ label: nm + ' قبل', value: (g.pre_avg === null || g.pre_avg === undefined) ? null : g.pre_avg, color: '#9db8d6' });
        series.push({ label: nm + ' بعد', value: (g.post_avg === null || g.post_avg === undefined) ? null : g.post_avg, color: '#13315c' });
      });
      var hasVals = series.some(function (x) { return x.value !== null && x.value !== undefined; });
      chartBox.innerHTML = (series.length && hasVals)
        ? '<div class="dev-group-head" style="margin:4px 0 2px"><b>الرسم البياني: قبل التدريب مقابل بعده</b></div>' +
          chartCols(series, { height: 190, barW: 34, gap: 10, title: 'إحصائية التطوير' })
        : '';
    }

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
      th('name', 'المتدرب') + th('code', 'الكود') + th('day', 'الجلسة') + th('score', 'الدرجة') + th('pct', 'النسبة') +
      th('duration_seconds', 'الزمن') + th('submitted_at', 'وقت التسليم') + '<th>تاريخ الجلسة</th>' + '<th></th>' +
      '</tr></thead><tbody>';
    list.slice(0, 500).forEach(function (r) {
      var s = sessionMap[String(r.session_id)] || {};
      var sub = subjectMap[s.subject_id] || {};
      html += '<tr>' +
        '<td data-l="المتدرب">' + esc((r.trainee_name || '').trim() || 'بدون اسم') + '</td>' +
        '<td data-l="الكود">' + (r.code ? '<span dir="ltr" style="unicode-bidi:isolate;font-weight:700">' + esc(r.code) + '</span>' : '—') + '</td>' +
        '<td data-l="الجلسة"><span class="tag">' + esc(r.group_id) + '</span> اليوم ' + esc(s.day_no || '?') + ' · ' + esc(sub.short_name || s.subject_id || '') + '</td>' +
        '<td data-l="الدرجة">' + esc(r.score) + ' / ' + esc(r.total) + '</td>' +
        '<td data-l="النسبة"><b>' + fmtPct(pct(r.score, r.total)) + '</b></td>' +
        '<td data-l="الزمن">' + durationCell(r.duration_seconds) + '</td>' +
        '<td data-l="وقت التسليم">' + fmtDate(r.submitted_at) + (r.timed_out ? ' <span class="tag warn">انتهى الوقت</span>' : '') + '</td>' +
        '<td data-l="تاريخ الجلسة">' + (dmyText(sessionDateOf(r)) || '—') + '</td>' +
        '<td data-l="">' + ((!staffScope || ['admin','supervisor'].includes(staffScope.staff_role)) && !demoAdmin()
          ? (r.cancelled
              ? '<span class="tag" style="background:#fee2e2;color:#991b1b">ملغى</span> <button class="linklike" data-undo="' + esc(r.id) + '">رجوع</button>'
              : '<button class="linklike" data-cancel="' + esc(r.id) + '" style="color:#b91c1c">إلغاء</button>')
          : '') + '</td>' +
        '</tr>';
    });
    html += '</tbody></table>';
    if (list.length > 500) html += '<p class="dash-hint">تظهر أول 500 محاولة.</p>';
    box.innerHTML = html;
    bindSort(box);
    box.querySelectorAll('button[data-cancel]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-cancel');
        if (!confirm('إلغاء هذه المحاولة؟ البيانات تفضل في القاعدة وممكن ترجعها.')) return;
        api.cancel('attempt', id, 'إلغاء من شاشة النتائج').then(function (res) {
          if (res && res.ok) {
            rows.forEach(function (r) { if (r.id === id) r.cancelled = true; });
            toast('تم إلغاء المحاولة');
            renderAll();
          } else { toast('تعذر الإلغاء'); }
        }).catch(function () { toast('تعذر الإلغاء'); });
      });
    });
    box.querySelectorAll('button[data-undo]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-undo');
        api.uncancel('attempt', id).then(function (res) {
          if (res && res.ok) {
            rows.forEach(function (r) { if (r.id === id) r.cancelled = false; });
            toast('تم الرجوع');
            renderAll();
          } else { toast('تعذر الرجوع'); }
        }).catch(function () { toast('تعذر الرجوع'); });
      });
    });
  }

  function renderSessionAverages(list) {
    var box = $('tblSessions');
    if (!box) return;
    var sums = summarizeSessions(list, sessionMap);
    if (!sums.length) { box.innerHTML = '<p class="dash-empty">لا توجد نتائج بعد.</p>'; return; }
    var chartSeries = sums.slice(0, 12).map(function (s) {
      var v = (s.avgPct === null || s.avgPct === undefined) ? null : s.avgPct;
      return { label: s.group + ' ي' + (s.dayNo || '?'), value: v, color: levelColor(v) };
    });
    var html = '<div class="dash-hint" style="margin:0 0 4px"><b>رسم بياني: متوسط النسبة لكل جلسة</b></div>' +
      chartCols(chartSeries, { height: 180, barW: 34, gap: 10, title: 'متوسط كل جلسة' }) +
      '<table class="dash-table"><thead><tr><th>المجموعة</th><th>الجلسة</th><th>المادة</th><th>عدد المحاولات</th><th>متوسط النسبة</th><th>متوسط الزمن</th></tr></thead><tbody>';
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
