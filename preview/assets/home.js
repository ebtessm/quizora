/* صفحة البداية — قائمة المجموعات من قاعدة البيانات
   أي مجموعة تُنشأ من صفحة الإدارة تظهر هنا فورا وتفتح على group.html?g=CODE.
   إن تعذر الاتصال تبقى القائمة الثابتة G1…G5 كما هي. */
(function () {
  'use strict';

  var sel = document.getElementById('grp');
  var go = document.getElementById('goGrp');
  var STATIC = { G1: 'g1/', G2: 'g2/', G3: 'g3/', G4: 'g4/', G5: 'g5/' };

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pageFor(id) { return STATIC[id] || ('group/?g=' + encodeURIComponent(id)); }
  function device() {
    try {
      var v = localStorage.getItem('quizora-device-v1');
      if (!v) {
        v = (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID()
          : '00000000-0000-4000-8000-000000000001';
        localStorage.setItem('quizora-device-v1', v);
      }
      return v;
    } catch (e) { return '00000000-0000-4000-8000-000000000001'; }
  }

  function openGroup() { if (sel && sel.value) location.href = sel.value; }
  if (go) go.onclick = openGroup;

  var cfg = window.QUIZORA_CONFIG || {};

  /* اسم البرنامج اختياري: يظهر فوق العنوان إذا كان مكتوبا في config.js
     (programName). إن كان فارغا يبقى السطر مخفيا والشكل كما هو. */
  var nameEl = document.getElementById('programName');
  var program = String(cfg.programName || '').replace(/\s+/g, ' ').trim();
  if (nameEl && program) { nameEl.textContent = program; nameEl.hidden = false; }

  /* على استضافة ثابتة (GitHub Pages) مفيش server/api.asp، والقائمة بتيجي جاهزة في الصفحة */
  if (String(cfg.mode || '') === 'supabase') return;

  var base = String(cfg.apiBase || 'server/');
  if (base.slice(-1) !== '/') base += '/';
  fetch(base + 'api.asp?a=portal_groups&device=' + encodeURIComponent(device()), { credentials: 'same-origin' })
    .then(function (r) { return r.text(); })
    .then(function (t) {
      var list = JSON.parse(t);
      if (!Array.isArray(list) || !list.length) return;
      sel.innerHTML = list.map(function (g) {
        return '<option value="' + esc(pageFor(g.id)) + '">' + esc(g.name || g.id) + ' — ' + esc(g.id) + '</option>';
      }).join('');
    })
    .catch(function () {});
})();
