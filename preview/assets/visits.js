/* ============================================================================
   كويزورا — عدّاد الزوار: شريط صغير في أعلى الصفحة، تسجيل مرة لكل جهاز يوميًا
   ============================================================================ */
(function () {
  'use strict';

  var CFG = window.QUIZORA_CONFIG || {};
  var BASE = String(CFG.supabaseUrl || '').replace(/\/+$/, '');
  var ANON = String(CFG.supabaseAnonKey || '');
  if (!BASE || !ANON) return;

  /* اسم الصفحة: المجموعة أو الصفحة الحالية */
  function pageName() {
    if (window.QUIZORA_GROUP) return String(window.QUIZORA_GROUP);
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
    var host = document.querySelector('header .topbar-inner') || document.querySelector('header');
    if (!host) return;
    var el = document.createElement('span');
    el.id = 'qzViews';
    el.setAttribute('aria-label', 'عدد الزيارات');
    el.innerHTML = '<span class="qz-views-dot" aria-hidden="true"></span>' +
      '<span id="qzViewsNum">—</span><span>زيارة</span>';
    host.appendChild(el);
  }

  function paint(v) {
    var n = document.getElementById('qzViewsNum');
    if (n && v) n.textContent = num(v.page || 0);
  }

  /* يوم الزيارة بتوقيت UTC — نفس أساس العمود day في القاعدة */
  function today() {
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate());
  }
  function seenKey(page) { return 'qz_pv:' + page + ':' + today(); }
  function alreadySeen(page) {
    try { return localStorage.getItem(seenKey(page)) === '1'; } catch (e) { return false; }
  }
  function markSeen(page) {
    try { localStorage.setItem(seenKey(page), '1'); } catch (e) {}
  }

  /* زيارة واحدة لكل جهاز في اليوم: مفيش تكرار ولا خطأ 409 */
  function record() {
    var page = pageName();
    if (alreadySeen(page)) return Promise.resolve(null);
    return fetch(BASE + '/rest/v1/page_views?on_conflict=page,device_id,day', {
      method: 'POST',
      headers: {
        'apikey': ANON,
        'Authorization': 'Bearer ' + ANON,
        'Content-Type': 'application/json',
        'Prefer': 'resolution=ignore-duplicates,return=minimal'
      },
      body: JSON.stringify([{ page: page, device_id: device(), day: today() }])
    }).then(function (r) {
      if (r.ok || r.status === 409) markSeen(page);
      return r;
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
