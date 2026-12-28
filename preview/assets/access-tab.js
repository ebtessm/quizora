/* مواهب — تاب «صلاحيات الأكواد» داخل إدارة الجلسات
   يقرأ/يكتب session_code_access عبر دوال قاعدة البيانات:
   qz_code_access_matrix(group) و qz_set_code_access(code, sessions). */
(function () {
  'use strict';

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function api(a, p) {
    if (window.QZ_MANAGE && window.QZ_MANAGE.api) return window.QZ_MANAGE.api(a, p);
    return Promise.resolve({ error: 'الواجهة غير متصلة بقاعدة البيانات.' });
  }
  function currentGroup() {
    var g = el('group');
    return (g && g.value) ? String(g.value) : 'G1';
  }

  var state = { data: null, loading: false, msg: '' };

  function styles() {
    if (el('qzAccCss')) return;
    var css = document.createElement('style');
    css.id = 'qzAccCss';
    css.textContent =
      '#qzAccessTab{margin:18px 0}' +
      '#qzAccessTab .acc-card{background:#fff;border:1px solid var(--line,#e5e9ef);border-radius:16px;padding:16px}' +
      '#qzAccessTab h2{margin:0 0 6px;font-size:18px;color:#13315c}' +
      '#qzAccessTab .acc-hint{font-size:13px;color:#64748b;margin:0 0 12px;line-height:1.8}' +
      '#qzAccessTab .acc-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px}' +
      '#qzAccessTab .acc-scroll{overflow:auto;max-height:62vh;border:1px solid #eef2f7;border-radius:12px}' +
      '#qzAccessTab table{border-collapse:separate;border-spacing:0;font-size:12.5px;min-width:760px;width:100%}' +
      '#qzAccessTab th,#qzAccessTab td{border-bottom:1px solid #eef2f7;padding:6px 6px;text-align:center;white-space:nowrap}' +
      '#qzAccessTab thead th{position:sticky;top:0;background:#13315c;color:#fff;z-index:2;font-weight:700}' +
      '#qzAccessTab tbody tr:nth-child(even) td{background:#f8fafc}' +
      '#qzAccessTab td.code{direction:ltr;font-family:ui-monospace,Menlo,Consolas,monospace;font-weight:700;text-align:left;position:sticky;right:0;background:#fff;z-index:1}' +
      '#qzAccessTab td.name{text-align:right;max-width:190px;overflow:hidden;text-overflow:ellipsis}' +
      '#qzAccessTab input[type=checkbox]{width:16px;height:16px;cursor:pointer}' +
      '#qzAccessTab .acc-row-btns{display:flex;gap:4px;justify-content:center}' +
      '#qzAccessTab .acc-row-btns button{padding:3px 7px;font-size:11.5px;border-radius:7px}' +
      '#qzAccessTab .acc-ok{color:#15803d;font-weight:700}' +
      '#qzAccessTab .acc-err{color:#b91c1c;font-weight:700}';
    document.head.appendChild(css);
  }

  function shell() {
    var host = el('qzAccessTab');
    if (!host) return null;
    if (host.dataset.ready === '1') return host;
    host.innerHTML =
      '<div class="acc-card">' +
      '<h2>صلاحيات الأكواد</h2>' +
      '<p class="acc-hint">حدد لكل كود الجلسات المفتوحة له. الكود لا يرى ولا يفتح أي جلسة غير مفعّلة (التمارين والاختبارات والملفات تتبع نفس التفعيل).</p>' +
      '<div class="acc-bar">' +
      '<button class="primary" id="accReload" type="button">تحميل / تحديث</button>' +
      '<span id="accMsg" class="acc-hint" style="margin:0"></span>' +
      '</div>' +
      '<div class="acc-scroll" id="accWrap"><div class="acc-hint" style="padding:14px">اضغط «تحميل / تحديث» لعرض الأكواد.</div></div>' +
      '</div>';
    host.dataset.ready = '1';
    el('accReload').onclick = load;
    var g = el('group');
    if (g) g.addEventListener('change', function () { if (state.data) load(); });
    return host;
  }

  function msg(text, bad) {
    var m = el('accMsg');
    if (!m) return;
    m.textContent = text || '';
    m.className = 'acc-hint ' + (bad ? 'acc-err' : 'acc-ok');
    m.style.margin = '0';
  }

  function load() {
    if (state.loading) return;
    state.loading = true;
    msg('جار التحميل…');
    api('code_access_matrix', { group: currentGroup() }).then(function (r) {
      state.loading = false;
      if (!r || r.error || !r.codes) {
        msg('تعذّر تحميل المصفوفة: ' + ((r && r.error) || 'لا توجد بيانات'), true);
        return;
      }
      state.data = r;
      msg('عدد الأكواد: ' + r.codes.length);
      render();
    }).catch(function (e) {
      state.loading = false;
      msg('خطأ: ' + String(e && e.message ? e.message : e), true);
    });
  }

  function render() {
    var d = state.data, wrap = el('accWrap');
    if (!wrap || !d) return;
    var sessions = d.sessions || [];
    var head = '<tr><th style="position:sticky;right:0;z-index:3">الكود</th><th>المتدرب</th>' +
      sessions.map(function (s) { return '<th title="' + esc(s.title || '') + '">' + esc(s.day_no) + '</th>'; }).join('') +
      '<th>الكل</th></tr>';
    var rows = (d.codes || []).map(function (c) {
      var on = (c.enabled || []).map(Number);
      var cells = sessions.map(function (s) {
        var checked = on.indexOf(Number(s.id)) >= 0 ? ' checked' : '';
        return '<td><input type="checkbox" data-code="' + esc(c.code) + '" data-session="' + s.id + '"' + checked + '></td>';
      }).join('');
      return '<tr>' +
        '<td class="code">' + esc(c.code) + '</td>' +
        '<td class="name">' + esc(c.trainee_name || '—') + '</td>' + cells +
        '<td><div class="acc-row-btns">' +
        '<button type="button" data-all="1" data-code="' + esc(c.code) + '">تحديد الكل</button>' +
        '<button type="button" data-all="0" data-code="' + esc(c.code) + '">إلغاء الكل</button>' +
        '<button type="button" class="primary" data-save="' + esc(c.code) + '">حفظ</button>' +
        '</div></td></tr>';
    }).join('');
    wrap.innerHTML = '<table><thead>' + head + '</thead><tbody>' + rows + '</tbody></table>';

    wrap.querySelectorAll('[data-all]').forEach(function (b) {
      b.onclick = function () {
        var code = b.getAttribute('data-code');
        var want = b.getAttribute('data-all') === '1';
        wrap.querySelectorAll('input[data-code="' + code + '"]').forEach(function (i) { i.checked = want; });
      };
    });
    wrap.querySelectorAll('[data-save]').forEach(function (b) {
      b.onclick = function () { save(b.getAttribute('data-save'), b); };
    });
  }

  function save(code, btn) {
    var wrap = el('accWrap');
    var ids = [];
    wrap.querySelectorAll('input[data-code="' + code + '"]').forEach(function (i) {
      if (i.checked) ids.push(Number(i.getAttribute('data-session')));
    });
    if (btn) { btn.disabled = true; btn.textContent = '…'; }
    api('set_code_access', { code: code, sessions: ids }).then(function (r) {
      if (btn) { btn.disabled = false; btn.textContent = 'حفظ'; }
      if (!r || r.error || r.ok === false) {
        msg('تعذّر الحفظ للكود ' + code + ': ' + ((r && r.error) || 'خطأ'), true);
        return;
      }
      msg('تم حفظ ' + code + ' — الجلسات المفتوحة: ' + ((r.sessions || []).join('، ') || 'لا شيء'));
      var row = (state.data.codes || []).filter(function (c) { return c.code === code; })[0];
      if (row) row.enabled = r.sessions || [];
    }).catch(function (e) {
      if (btn) { btn.disabled = false; btn.textContent = 'حفظ'; }
      msg('خطأ في الحفظ: ' + String(e && e.message ? e.message : e), true);
    });
  }

  function boot() {
    styles();
    var host = shell();
    if (host && !state.data && !state.loading) {
      /* تحميل تلقائي أول مرة لو الصفحة مفتوحة للمدرب */
      setTimeout(function () { if (!state.data && !state.loading && el('manageContent') && !el('manageContent').hidden) load(); }, 1200);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.QZ_ACCESS_TAB = { load: load };
})();
