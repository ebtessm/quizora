/* هيدر موحّد للصفحات الإدارية: الاسم يمينًا، التنقّل في الوسط، الحساب والخروج يسارًا */
(function () {
  'use strict';
  if (/\/g\d+\//i.test(location.pathname) || /\/group\//i.test(location.pathname)) return;
  var TK = 'quizora-instructor-token', EM = 'quizora-instructor-email';
  var TABS = [['لوحة المدرب', 'dashboard.html'], ['إدارة الجلسات', 'manage.html'], ['إدخال البيانات', 'import.html'],
    ['بنك الأسئلة', 'questions.html'], ['المدربون', 'trainers.html'], ['الأدمن', 'admin.html']];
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
    var nav = document.createElement('nav');
    nav.className = 'qz-hdr-tabs';
    TABS.forEach(function (t) {
      var a = document.createElement('a');
      a.href = t[1];
      a.textContent = t[0];
      if (location.pathname.indexOf(t[1]) > -1) a.className = 'on';
      nav.appendChild(a);
    });
    nodes.forEach(function (n) {
      if (n.nodeType !== 1) return;
      var tag = n.tagName.toLowerCase();
      var cls = (n.className || '') + '';
      if (/nav|tab|menu|brand|links/i.test(cls)) { n.style.display = 'none'; mid.appendChild(n); return; }
      if (tag === 'h1' || (n.querySelector && n.querySelector('.brand'))) { n.style.display = 'none'; mid.appendChild(n); return; }
      if (n.querySelectorAll && n.querySelectorAll('a').length > 1) { n.style.display = 'none'; mid.appendChild(n); return; }
      if (tag === 'a') { n.style.display = 'none'; mid.appendChild(n); return; }
      mid.appendChild(n);
    });
    mid.appendChild(nav);
    applyRole(nav);

    var left = document.createElement('div');
    left.className = 'qz-hdr-actions';
    if (adminLocked()) {
      left.innerHTML = '<span class="qz-who">غير مسجل</span>' +
        '<a href="index.html" style="font-size:14.5px;font-weight:700;padding:9px 20px;border-radius:10px;border:1px solid #13315c;color:#13315c;text-decoration:none">تسجيل الدخول</a>';
    } else if (tok()) {
      left.innerHTML = '<span class="qz-who">الحساب: <b>' + esc(mail() || 'مسجل') + '</b></span>' +
        '<button type="button" id="qzHdrPw">تغيير كلمة المرور</button>' +
        '<button type="button" id="qzHdrOut">خروج</button>';
    } else {
      left.innerHTML = '<span class="qz-who">غير مسجل</span>' +
        '<a href="index.html" style="font-size:14.5px;font-weight:700;padding:9px 20px;border-radius:10px;border:1px solid #13315c;color:#13315c;text-decoration:none">تسجيل الدخول</a>';
    }

    header.appendChild(right);
    header.appendChild(mid);
    header.appendChild(left);

    bindOut(left);
    var last = tok() + '|' + adminLocked();
    setInterval(function () {
      var sig = tok() + '|' + adminLocked();
      if (sig === last) return;
      last = sig;
      paintActions(left);
      applyRole(nav);
    }, 1200);
  }
  /* تاب الأدمن يظهر لحساب الأدمن فقط */
  function applyRole(nav) {
    var cfg = window.QUIZORA_CONFIG || {};
    var base = String(cfg.supabaseUrl || '').replace(/\/+$/, '');
    var anon = String(cfg.supabaseAnonKey || '');
    if (!tok() || !base || !anon) return;
    fetch(base + '/rest/v1/rpc/qz_staff_scope', {
      method: 'POST',
      headers: { apikey: anon, Authorization: 'Bearer ' + tok(), 'Content-Type': 'application/json' },
      body: '{}'
    }).then(function (r) { return r.json(); }).then(function (rows) {
      var role = rows && rows[0] && rows[0].staff_role;
      if (!role || role === 'anon') return;
      var allow = {
        admin: ['dashboard.html', 'manage.html', 'import.html', 'questions.html', 'trainers.html', 'admin.html'],
        supervisor: ['dashboard.html', 'manage.html', 'import.html', 'questions.html', 'trainers.html'],
        trainer: ['dashboard.html'],
        data_entry: ['manage.html', 'import.html', 'questions.html'],
        viewer: ['dashboard.html', 'manage.html', 'import.html', 'questions.html', 'trainers.html']
      }[role] || [];
      Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
        var href = a.getAttribute('href');
        a.style.display = (allow.indexOf(href) >= 0) ? '' : 'none';
      });
    }).catch(function () {});
  }
  function adminLocked() {
    if (location.pathname.indexOf('admin') === -1) return false;
    var c = document.getElementById('loginCard');
    return !!(c && !c.hidden);
  }
  function paintActions(left) {
    if (adminLocked()) {
      left.innerHTML = '<span class="qz-who">غير مسجل</span>' +
        '<a href="index.html" style="font-size:14.5px;font-weight:700;padding:9px 20px;border-radius:10px;border:1px solid #13315c;color:#13315c;text-decoration:none">تسجيل الدخول</a>';
      return;
    }
    if (tok()) {
      left.innerHTML = '<span class="qz-who">الحساب: <b>' + esc(mail() || 'مسجل') + '</b></span>' +
        '<button type="button" id="qzHdrPw">تغيير كلمة المرور</button>' +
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
    var pw = left.querySelector('#qzHdrPw');
    if (pw) pw.addEventListener('click', openChangePassword);
  }

  /* ------------------------- تغيير كلمة المرور ------------------------- */
  function cfg() {
    var c = window.QUIZORA_CONFIG || {};
    return { base: String(c.supabaseUrl || '').replace(/\/+$/, ''), anon: String(c.supabaseAnonKey || '') };
  }
  function closeDialog() {
    var ov = document.getElementById('qzPwOverlay');
    if (ov) ov.parentNode.removeChild(ov);
  }
  function openChangePassword() {
    if (document.getElementById('qzPwOverlay')) return;
    var ov = document.createElement('div');
    ov.id = 'qzPwOverlay';
    ov.setAttribute('style', 'position:fixed;inset:0;background:rgba(19,49,92,.45);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px');
    ov.innerHTML =
      '<div role="dialog" aria-modal="true" aria-labelledby="qzPwTitle" style="background:#fff;border-radius:16px;max-width:420px;width:100%;padding:22px;box-shadow:0 24px 60px rgba(19,49,92,.28);font-family:inherit" dir="rtl">' +
        '<h2 id="qzPwTitle" style="margin:0 0 4px;font-size:19px;color:#13315c">تغيير كلمة المرور</h2>' +
        '<p style="margin:0 0 14px;color:#5c6b80;font-size:13px">الحساب: <b>' + esc(mail() || '') + '</b></p>' +
        '<label style="display:block;margin-bottom:10px;font-size:13px;color:#31405a">كلمة المرور الحالية' +
          '<input type="password" id="qzPwCur" autocomplete="current-password" style="display:block;width:100%;margin-top:5px;padding:10px 12px;border:1px solid #dbe3ee;border-radius:10px;font:inherit" dir="ltr"></label>' +
        '<label style="display:block;margin-bottom:10px;font-size:13px;color:#31405a">كلمة المرور الجديدة' +
          '<input type="password" id="qzPwNew" autocomplete="new-password" style="display:block;width:100%;margin-top:5px;padding:10px 12px;border:1px solid #dbe3ee;border-radius:10px;font:inherit" dir="ltr"></label>' +
        '<label style="display:block;margin-bottom:10px;font-size:13px;color:#31405a">تأكيد كلمة المرور الجديدة' +
          '<input type="password" id="qzPwNew2" autocomplete="new-password" style="display:block;width:100%;margin-top:5px;padding:10px 12px;border:1px solid #dbe3ee;border-radius:10px;font:inherit" dir="ltr"></label>' +
        '<div id="qzPwMsg" style="min-height:20px;font-size:13px;margin:4px 0 10px"></div>' +
        '<div style="display:flex;gap:8px;justify-content:flex-start">' +
          '<button type="button" id="qzPwSave" style="background:#13315c;color:#fff;border:0;border-radius:10px;padding:11px 22px;font:inherit;font-weight:700;cursor:pointer">حفظ</button>' +
          '<button type="button" id="qzPwCancel" style="background:#f2f5fa;color:#31405a;border:1px solid #dbe3ee;border-radius:10px;padding:11px 18px;font:inherit;cursor:pointer">إلغاء</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(ov);
    var msg = ov.querySelector('#qzPwMsg');
    function say(text, color) { msg.textContent = text; msg.style.color = color || '#ed313e'; }
    ov.querySelector('#qzPwCancel').addEventListener('click', closeDialog);
    ov.addEventListener('click', function (e) { if (e.target === ov) closeDialog(); });
    var cur = ov.querySelector('#qzPwCur');
    cur.focus();

    ov.querySelector('#qzPwSave').addEventListener('click', function () {
      var btn = this;
      var c = cfg();
      var oldPass = cur.value;
      var p1 = ov.querySelector('#qzPwNew').value;
      var p2 = ov.querySelector('#qzPwNew2').value;
      if (!oldPass) { say('اكتب كلمة المرور الحالية.'); return; }
      if (p1.length < 8) { say('كلمة المرور الجديدة لازم ٨ حروف على الأقل.'); return; }
      if (p1 !== p2) { say('كلمة المرور الجديدة وتأكيدها مش متطابقين.'); return; }
      if (p1 === oldPass) { say('كلمة المرور الجديدة لازم تختلف عن الحالية.'); return; }
      if (!c.base || !c.anon) { say('تعذّر الاتصال بقاعدة البيانات.'); return; }
      say('جارٍ التحقق…', '#5c6b80');
      btn.disabled = true;
      var email = mail();
      fetch(c.base + '/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: { apikey: c.anon, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, password: oldPass })
      }).then(function (r) {
        if (!r.ok) throw new Error('current');
        return r.json();
      }).then(function () {
        return fetch(c.base + '/auth/v1/user', {
          method: 'PUT',
          headers: { apikey: c.anon, Authorization: 'Bearer ' + tok(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: p1 })
        });
      }).then(function (r) {
        if (!r.ok) throw new Error('update');
        say('تم تغيير كلمة المرور بنجاح.', '#0f766e');
        setTimeout(closeDialog, 1400);
      }).catch(function (e) {
        btn.disabled = false;
        if (e && e.message === 'current') say('كلمة المرور الحالية غير صحيحة.');
        else say('تعذّر تغيير كلمة المرور. جرّب تاني.');
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
