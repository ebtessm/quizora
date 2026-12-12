/* ============================================================================
   كويزورا — إظهار الواجهة حسب دور المستخدم
   الإخفاء في الواجهة فقط؛ التحقق الحقيقي للعمليات الحساسة داخل قاعدة البيانات.
   ============================================================================ */
(function () {
  'use strict';
  var C = window.QUIZORA_CONFIG || {};
  var B = String(C.supabaseUrl || '').replace(/\/+$/, '');
  var A = String(C.supabaseAnonKey || '');
  var TK = 'quizora-instructor-token';
  if (!B || !A) return;

  function tok() { try { return sessionStorage.getItem(TK) || ''; } catch (e) { return ''; } }

  var RULES = {
    admin: { hideText: [], hideNav: [] },
    supervisor: { hideText: [], hideNav: [] },
    trainer: { hideText: [], hideNav: [] },
    data_entry: { hideText: ['حذف', 'توليد أكواد', 'رفع ملف', 'أكواد'], hideNav: ['dashboard.html'] },
    viewer: {
      hideText: ['حذف', 'تعديل', 'حفظ', 'توليد', 'رفع', 'إضافة', 'إنشاء', 'أكواد', 'فتح', 'قفل', 'تشغيل', 'إيقاف', 'تلقائي'],
      hideNav: ['dashboard.html', 'manage.html', 'trainers.html', 'import.html']
    }
  };

  var ROLE = null;

  function apply(role) {
    var r = RULES[role] || RULES.viewer;
    var nodes = document.querySelectorAll('button, a, input[type=submit]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var txt = (el.innerText || el.value || '').trim();
      var hit = false;
      if (txt) {
        for (var j = 0; j < r.hideText.length; j++) {
          if (txt.indexOf(r.hideText[j]) > -1) { hit = true; break; }
        }
      }
      if (!hit && el.tagName === 'A') {
        var href = el.getAttribute('href') || '';
        for (var k = 0; k < r.hideNav.length; k++) {
          if (href.indexOf(r.hideNav[k]) > -1) { hit = true; break; }
        }
      }
      if (hit) el.style.display = 'none';
    }
  }

  function tick() {
    if (!tok()) return;
    if (ROLE) { apply(ROLE); return; }
    fetch(B + '/rest/v1/rpc/qz_role', {
      method: 'POST',
      headers: { 'apikey': A, 'Authorization': 'Bearer ' + tok(), 'Content-Type': 'application/json' },
      body: '{}'
    }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (role) {
        if (role) { ROLE = String(role).replace(/"/g, ''); apply(ROLE); }
      })
      .catch(function () {});
  }

  function boot() {
    tick();
    var n = 0;
    var iv = setInterval(function () { tick(); if (++n > 12) clearInterval(iv); }, 1500);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 900); });
  else setTimeout(boot, 900);
})();
