/* اسم كويزورا في الهيدر يعمل كرابط للصفحة الرئيسية */
(function () {
  'use strict';
  function isHome() {
    var p = location.pathname;
    return /\/preview\/index\.html$/.test(p) || /\/preview\/$/.test(p);
  }
  function homeHref() {
    return /\/g\d+\//i.test(location.pathname) || /\/group\//i.test(location.pathname) ? '../index.html' : 'index.html';
  }
  function wrap() {
    if (isHome()) return;
    var brand = document.querySelector('.topbar .brand, header .brand, .brand');
    if (!brand || brand.querySelector('a.qz-brand-link')) return;
    var a = document.createElement('a');
    a.className = 'qz-brand-link';
    a.href = homeHref();
    a.setAttribute('aria-label', 'كويزورا — الصفحة الرئيسية');
    a.style.cssText = 'display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit;cursor:pointer;border-radius:12px;padding:2px 6px;transition:background .15s';
    a.addEventListener('mouseenter', function () { a.style.background = 'rgba(19,49,92,.06)'; });
    a.addEventListener('mouseleave', function () { a.style.background = 'transparent'; });
    while (brand.firstChild) a.appendChild(brand.firstChild);
    brand.appendChild(a);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrap);
  else wrap();
})();
