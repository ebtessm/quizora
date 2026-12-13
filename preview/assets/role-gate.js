/* ============================================================================
   كويزورا — حارس الصفحات حسب الدور
   - يمنع فتح صفحة مش مسموحة للدور (رسالة «غير مصرح» + رجوع للوحة).
   - يخفي تابات الهيدر غير المسموحة.
   - يخفي أزرار الكتابة/التصدير على كل دور (ويشتغل على المحتوى اللي بيتحمّل بعدين).
   التحقق النهائي دايمًا في قاعدة البيانات، ده بس الواجهة.
   ============================================================================ */
(function () {
  'use strict';
  var C = window.QUIZORA_CONFIG || {};
  var B = String(C.supabaseUrl || '').replace(/\/+$/, '');
  var A = String(C.supabaseAnonKey || '');
  var TK = 'quizora-instructor-token';
  var EM = 'quizora-instructor-email';
  if (!B || !A) return;

  function tok() { try { return sessionStorage.getItem(TK) || ''; } catch (e) { return ''; } }
  function mail() { try { return sessionStorage.getItem(EM) || ''; } catch (e) { return ''; } }
  function page() { return (window.QZ_ROLES ? QZ_ROLES.pageOf(location.pathname) : ''); }

  var ROLE = null;

  var HOME = { data_entry: 'manage.html', trainer: 'dashboard.html', viewer: 'dashboard.html' };

  function blockPage(role) {
    var home = HOME[role] || 'dashboard.html';
    var here = window.QZ_ROLES ? window.QZ_ROLES.pageOf(location.pathname) : '';
    if (here === 'dashboard.html' && home !== 'dashboard.html') { location.replace(home); return; }

    var main = document.querySelector('main') || document.body;
    main.innerHTML =
      '<div style="max-width:560px;margin:60px auto;padding:28px;border:1px solid #dbe3ee;border-radius:16px;background:#fff;text-align:center;font-family:inherit" dir="rtl">' +
        '<h1 style="margin:0 0 10px;font-size:22px;color:#13315c">غير مصرح لك بالدخول لهذه الصفحة</h1>' +
        '<p style="color:#5c6b80;margin:0 0 18px">الحساب: <b>' + (mail() || '') + '</b> · الدور: <b>' + (role || 'غير معروف') + '</b></p>' +
        '<a href="' + home + '" style="display:inline-block;background:#13315c;color:#fff;text-decoration:none;padding:11px 22px;border-radius:10px;font-weight:700">الرجوع إلى الصفحة المسموحة</a>' +
      '</div>';
  }

  function hideFor(role) {
    if (!window.QZ_ROLES) return;
    var nodes = document.querySelectorAll('button, a, input[type=submit], [data-del], [data-edit], [data-codes]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var txt = (el.innerText || el.value || el.getAttribute('aria-label') || '').trim();
      var hide = !QZ_ROLES.canSeeButton(role, txt);
      if (!hide && el.tagName === 'A') {
        var href = el.getAttribute('href') || '';
        var target = QZ_ROLES.pageOf(href);
        if (href && QZ_ROLES.POLICY[target] && QZ_ROLES.POLICY[target].indexOf(role) < 0) hide = true;
      }
      if (hide) {
        el.style.display = 'none';
        el.setAttribute('data-qz-hidden', '1');
      }
    }
    if (QZ_ROLES.isReadOnly(role)) {
      document.body.classList.add('qz-readonly');
      var rep = document.querySelector('.dash-report');
      if (rep) rep.style.display = 'none';
    }
  }

  function apply(role) {
    ROLE = role;
    if (!QZ_ROLES.canOpen(role, page())) { blockPage(role); return; }
    hideFor(role);
    /* المحتوى بيتحمّل بعد كده (جداول وأزرار) — راقبه */
    var mo = new MutationObserver(function () { hideFor(ROLE); });
    mo.observe(document.body, { childList: true, subtree: true });
    setInterval(function () { if (ROLE) hideFor(ROLE); }, 2500);
  }

  function boot() {
    if (!tok()) return; /* غير مسجل: كل صفحة بتعرض شاشة الدخول بتاعتها */
    if (ROLE) return;
    fetch(B + '/rest/v1/rpc/qz_role', {
      method: 'POST',
      headers: { apikey: A, Authorization: 'Bearer ' + tok(), 'Content-Type': 'application/json' },
      body: '{}'
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (role) {
        if (!role) return;
        apply(String(role).replace(/"/g, ''));
      })
      .catch(function () {});
  }

  function start() {
    boot();
    var n = 0;
    var iv = setInterval(function () { boot(); if (++n > 20) clearInterval(iv); }, 1200);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
