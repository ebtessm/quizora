/* هيدر موحّد للصفحات الإدارية: الاسم يمينًا، التنقّل في الوسط، الحساب والخروج يسارًا */
(function () {
  'use strict';
  if (/\/g\d+\//i.test(location.pathname) || /\/group\//i.test(location.pathname)) return;
  var TK = 'quizora-instructor-token', EM = 'quizora-instructor-email';
  function tok() { try { return sessionStorage.getItem(TK) || ''; } catch (e) { return ''; } }
  function mail() { try { return sessionStorage.getItem(EM) || ''; } catch (e) { return ''; } }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function build() {
    var header = document.querySelector('header');
    if (!header || header.classList.contains('qz-hdr')) return;
    var old = document.getElementById('qzSessionBar');
    if (old) old.parentNode.removeChild(old);
    var nodes = Array.prototype.slice.call(header.childNodes);
    header.innerHTML = '';
    header.classList.add('qz-hdr');

    var right = document.createElement('div');
    right.className = 'qz-hdr-right';
    right.innerHTML = '<a class="qz-brand-link" href="index.html" aria-label="كويزورا — الصفحة الرئيسية">' +
      '<span style="width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:linear-gradient(140deg,#13315c,#3b6ea8);color:#fff;font-weight:700">ك</span>' +
      '<span>كويزورا</span></a>';

    var mid = document.createElement('div');
    mid.className = 'qz-hdr-mid';
    var title = document.createElement('span');
    title.className = 'qz-hdr-title';
    title.textContent = (document.title || '').replace(/^كويزورا\s*—\s*/, '');
    mid.appendChild(title);
    nodes.forEach(function (n) {
      if (n.nodeType !== 1) return;
      var tag = n.tagName.toLowerCase();
      if (n.classList && (n.classList.contains('brand') || n.classList.contains('brand-block'))) { n.style.display = 'none'; return; }
      if (tag === 'h1' || (n.querySelector && n.querySelector('.brand'))) { n.style.display = 'none'; return; }
      mid.appendChild(n);
    });

    var left = document.createElement('div');
    left.className = 'qz-hdr-actions';
    if (tok()) {
      left.innerHTML = '<span class="qz-who">الحساب: <b>' + esc(mail() || 'مسجل') + '</b></span>' +
        '<button type="button" id="qzHdrOut">خروج</button>';
    } else {
      left.innerHTML = '<span class="qz-who">غير مسجل</span>' +
        '<a href="index.html" style="font-size:14.5px;font-weight:700;padding:9px 20px;border-radius:10px;border:1px solid #13315c;color:#13315c;text-decoration:none">تسجيل الدخول</a>';
    }

    header.appendChild(right);
    header.appendChild(mid);
    header.appendChild(left);

    bindOut(left);
    var last = tok();
    setInterval(function () {
      if (tok() === last) return;
      last = tok();
      paintActions(left);
    }, 1500);
  }
  function paintActions(left) {
    if (tok()) {
      left.innerHTML = '<span class="qz-who">الحساب: <b>' + esc(mail() || 'مسجل') + '</b></span>' +
        '<button type="button" id="qzHdrOut">خروج</button>';
    } else {
      left.innerHTML = '<span class="qz-who">غير مسجل</span>' +
        '<a href="index.html" style="font-size:14.5px;font-weight:700;padding:9px 20px;border-radius:10px;border:1px solid #13315c;color:#13315c;text-decoration:none">تسجيل الدخول</a>';
    }
    bindOut(left);
  }
  function bindOut(left) {
    var out = left.querySelector('#qzHdrOut');
    if (out) out.addEventListener('click', function () {
      try { sessionStorage.removeItem(TK); sessionStorage.removeItem(EM); } catch (e) {}
      location.replace('index.html');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
