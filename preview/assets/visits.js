/* ============================================================================
   كويزورا — عدّاد الزوار: شريط صغير أعلى الصفحة، تسجيل مرة واحدة لكل جهاز يوميًا
   ============================================================================ */
(function () {
  'use strict';

  var CFG = window.QUIZORA_CONFIG || {};
  var BASE = String(CFG.supabaseUrl || '').replace(/\/+$/, '');
  var ANON = String(CFG.supabaseAnonKey || '');
  if (!BASE || !ANON) return;

  /* اسم الصفحة: المجموعة أو الصفحة الحالية */
  function pageName() {
    var m = location.pathname.match(/\/g(\d)\//i);
    if (m) return 'G' + m[1];
    var f = (location.pathname.split('/').pop() || 'index.html').replace(/\.html?$/i, '');
    return f || 'index';
  }

  function device() {
    var k = 'quizora-device-v1';
    try {
      var v = localStorage.getItem(k);
      if (!v) {
        v = (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID()
          : String(Date.now()) + '-' + Math.random().toString(16).slice(2);
        localStorage.setItem(k, v);
      }
      return v;
    } catch (e) { return 'anon'; }
  }

  function num(n) {
    var s = String(Number(n) || 0);
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function pill() {
    var el = document.createElement('div');
    el.id = 'qzViews';
    el.setAttribute('aria-label', 'عدد الزيارات');
    el.style.cssText = [
      'position:fixed', 'top:14px', 'inset-inline-start:14px', 'z-index:40',
      'display:inline-flex', 'align-items:center', 'gap:7px',
      'padding:5px 12px', 'border-radius:999px',
      'background:#ffffff', 'border:1px solid #e8eef7',
      'box-shadow:0 2px 8px rgba(19,49,92,.07)',
      'font:12px/1.6 "Noto Kufi Arabic",system-ui,sans-serif',
      'color:#475569', 'direction:rtl', 'pointer-events:none'
    ].join(';');
    el.innerHTML = '<span style="width:7px;height:7px;border-radius:50%;background:#22c55e;display:inline-block"></span>' +
      '<span id="qzViewsNum">—</span><span>زيارة</span>';
    document.body.appendChild(el);
    return el;
  }

  function paint(v) {
    var n = document.getElementById('qzViewsNum');
    if (n && v) n.textContent = num(v.page || 0);
  }

  function record() {
    var page = pageName();
    return fetch(BASE + '/rest/v1/page_views', {
      method: 'POST',
      headers: {
        'apikey': ANON,
        'Authorization': 'Bearer ' + ANON,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=ignore-duplicates,return=minimal'
      },
      body: JSON.stringify([{ page: page, device_id: device() }])
    }).catch(function () {});
  }

  function read(page) {
    return fetch(BASE + '/rest/v1/rpc/qz_views', {
      method: 'POST',
      headers: { 'apikey': ANON, 'Authorization': 'Bearer ' + ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_page: page })
    }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  function start() {
    pill();
    var page = pageName();
    record().then(function () { return read(page); }).then(paint).catch(function () {});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
