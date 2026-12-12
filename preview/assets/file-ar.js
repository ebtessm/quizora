/* يعرّب زر اختيار الملف: يخفي الحقل الأصلي ويضع زرًا ونصًا بالعربية */
(function () {
  'use strict';
  function wrap(input) {
    if (input.dataset.qzAr) return;
    input.dataset.qzAr = '1';
    var box = document.createElement('span');
    box.className = 'qz-file';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'qz-file-btn';
    btn.textContent = 'اختيار ملف';
    var name = document.createElement('span');
    name.className = 'qz-file-name';
    name.textContent = 'لم يتم اختيار ملف';
    btn.addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function () {
      name.textContent = input.files && input.files.length ? input.files[0].name : 'لم يتم اختيار ملف';
    });
    input.style.position = 'absolute';
    input.style.width = '1px';
    input.style.height = '1px';
    input.style.opacity = '0';
    input.parentNode.insertBefore(box, input);
    box.appendChild(btn);
    box.appendChild(name);
    box.appendChild(input);
  }
  function run() {
    Array.prototype.forEach.call(document.querySelectorAll('input[type=file]'), wrap);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  setInterval(run, 2000);
})();
