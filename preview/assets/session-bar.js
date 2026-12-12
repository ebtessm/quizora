/* شريط الحساب والخروج في الصفحات الإدارية */
(function () {
  'use strict';
  var TK = 'quizora-instructor-token', EM = 'quizora-instructor-email';
  function tok() { try { return sessionStorage.getItem(TK) || ''; } catch (e) { return ''; } }
  function mail() { try { return sessionStorage.getItem(EM) || ''; } catch (e) { return ''; } }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function paint() {
    var old = document.getElementById('qzSessionBar');
    if (old) old.parentNode.removeChild(old);
    var signed = !!tok();
    var bar = document.createElement('div');
    bar.id = 'qzSessionBar';
    bar.setAttribute('dir', 'rtl');
    bar.style.cssText = 'display:flex;align-items:center;gap:12px;justify-content:flex-start;flex-wrap:wrap;' +
      'padding:10px 18px;background:#fff;border-bottom:1px solid #e4e9f2;font-family:inherit;font-size:14.5px;color:#132340';
    bar.innerHTML = signed
      ? '<span style="color:#3d4f6e">الحساب: <b style="color:#132340">' + esc(mail() || 'مسجل') + '</b></span>' +
        '<button type="button" id="qzSignOut" style="font:inherit;font-size:14.5px;font-weight:700;padding:8px 18px;border-radius:10px;' +
        'border:1px solid #13315c;background:#13315c;color:#fff;cursor:pointer">خروج</button>'
      : '<span style="color:#64748b">غير مسجل</span>' +
        '<a href="index.html" style="font:inherit;font-size:14.5px;font-weight:700;padding:8px 18px;border-radius:10px;' +
        'border:1px solid #13315c;color:#13315c;text-decoration:none">تسجيل الدخول</a>';
    document.body.insertBefore(bar, document.body.firstChild);
    var out = bar.querySelector('#qzSignOut');
    if (out) {
      out.addEventListener('click', function () {
        try { sessionStorage.removeItem(TK); sessionStorage.removeItem(EM); } catch (e) {}
        try { sessionStorage.removeItem('quizora-unlocked'); } catch (e) {}
        location.replace('index.html');
      });
    }
  }
  function hideDuplicates() {
    var nodes = document.querySelectorAll('button, a');
    Array.prototype.forEach.call(nodes, function (el) {
      if (el.closest('#qzSessionBar')) return;
      if (String(el.textContent || '').trim() === 'خروج') el.style.display = 'none';
    });
  }
  paint();
  hideDuplicates();
  window.addEventListener('pageshow', function (ev) {
    if (ev.persisted) { if (!tok()) location.reload(); else { paint(); hideDuplicates(); } }
  });
  window.QZ_SESSION_BAR = { refresh: paint };
})();
