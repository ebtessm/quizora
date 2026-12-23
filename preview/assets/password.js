/* ============================================================================
   مواهب — كلمة المرور: طلب استعادة، وتغيير كلمة المرور من إدارة المواهب
   ============================================================================ */
(function () {
  'use strict';

  var CFG = window.QUIZORA_CONFIG || {};
  var BASE = String(CFG.supabaseUrl || '').replace(/\/+$/, '');
  var ANON = String(CFG.supabaseAnonKey || '');
  var TK = 'quizora-instructor-token';
  var EM = 'quizora-instructor-email';
  if (!BASE || !ANON) return;

  function tok() { try { return sessionStorage.getItem(TK) || ''; } catch (e) { return ''; } }
  function mail(v) { v = String(v || '').trim(); return v.indexOf('@') > -1 ? v : v + '@talents.app'; }
  function hdr(json) {
    var h = { 'apikey': ANON, 'Authorization': 'Bearer ' + (tok() || ANON) };
    if (json) h['Content-Type'] = 'application/json';
    return h;
  }

  /* ---------------------- طلب استعادة كلمة المرور ---------------------- */
  function addForgot() {
    var email = document.getElementById('loginEmail');
    if (!email || document.getElementById('qzForgot')) return;
    var host = email.closest('label') || email.parentNode;
    if (!host || !host.parentNode) return;

    var box = document.createElement('div');
    box.id = 'qzForgot';
    box.style.cssText = 'margin:10px 0 0;text-align:right;font-size:13.5px';
    box.innerHTML =
      '<button type="button" id="qzForgotBtn" style="background:none;border:0;color:var(--qz-navy, #13315c);cursor:pointer;font:inherit;padding:0">نسيت كلمة المرور</button>' +
      '<div id="qzForgotMsg" style="margin-top:6px;font-size:13.5px;line-height:1.7" hidden></div>';
    host.parentNode.insertBefore(box, host.nextSibling);

    var msg = box.querySelector('#qzForgotMsg');
    function say(t, color) { msg.hidden = !t; msg.textContent = t || ''; msg.style.color = color || 'var(--qz-navy, #13315c)'; }

    box.querySelector('#qzForgotBtn').addEventListener('click', function () {
      var v = (document.getElementById('loginEmail') || {}).value || '';
      if (!String(v).trim()) { say('اكتب البريد أو اسم المستخدم أولًا.', '#b91c1c'); return; }
      say('جارٍ إرسال الطلب…', '#475569');
      var ref = mail(v);
      /* لو فيه طلب مفتوح بالفعل لنفس الحساب مش بنبعت واحد تاني */
      fetch(BASE + '/rest/v1/password_requests?select=id&status=eq.open&user_ref=eq.' + encodeURIComponent(ref) + '&limit=1', { headers: hdr(false) })
        .then(function (r) { return r.ok ? r.json() : []; })
        .catch(function () { return []; })
        .then(function (rows) {
          if (rows && rows.length) { say('فيه طلب مفتوح بالفعل لنفس الحساب، الإدارة هتتعامل معاه.', '#13315c'); return; }
          return fetch(BASE + '/rest/v1/password_requests', {
            method: 'POST',
            headers: hdr(true),
            body: JSON.stringify([{ user_ref: ref }])
          }).then(function (r) {
            if (!r.ok) throw new Error('failed');
            say('تم إرسال الطلب إلى الإدارة.');
          }).catch(function () {
            say('تعذر إرسال الطلب. حاول مرة أخرى.', '#b91c1c');
          });
        });
    });
  }

  /* ---------------------- تغيير كلمة المرور ---------------------- */
  function changeCard() {
    if (!tok() || document.getElementById('qzPwCard')) return;
    var host = document.querySelector('main') || document.body;
    if (!host) return;

    var card = document.createElement('section');
    card.id = 'qzPwCard';
    card.style.cssText = 'margin:16px 0;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:14px;text-align:right';
    card.innerHTML =
      '<h3 style="margin:0 0 8px;font-size:16px">تغيير كلمة المرور</h3>' +
      '<div style="display:grid;gap:8px;max-width:360px">' +
      '<input id="qzPw1" type="password" autocomplete="new-password" placeholder="كلمة المرور الجديدة" style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font:inherit">' +
      '<input id="qzPw2" type="password" autocomplete="new-password" placeholder="تأكيد كلمة المرور الجديدة" style="padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font:inherit">' +
      '<button id="qzPwBtn" type="button" style="padding:10px 14px;border:1px solid var(--qz-navy, #13315c);border-radius:10px;background:var(--qz-navy, #13315c);color:#fff;font:inherit;cursor:pointer">تغيير كلمة المرور</button>' +
      '<div id="qzPwMsg" style="font-size:13.5px;line-height:1.7" hidden></div>' +
      '</div>';
    host.appendChild(card);

    var msg = card.querySelector('#qzPwMsg');
    function say(t, color) { msg.hidden = !t; msg.textContent = t || ''; msg.style.color = color || 'var(--qz-navy, #13315c)'; }

    card.querySelector('#qzPwBtn').addEventListener('click', function () {
      var a = card.querySelector('#qzPw1').value || '';
      var b = card.querySelector('#qzPw2').value || '';
      if (!a.trim() || !b.trim()) { say('كلمة المرور الجديدة وتأكيدها مطلوبان.', '#b91c1c'); return; }
      if (a.length < 6) { say('كلمة المرور يجب ألا تقل عن ستة أحرف.', '#b91c1c'); return; }
      if (a !== b) { say('كلمتا المرور غير متطابقتين.', '#b91c1c'); return; }
      say('جارٍ الحفظ…', '#475569');
      fetch(BASE + '/auth/v1/user', {
        method: 'PUT',
        headers: hdr(true),
        body: JSON.stringify({ password: a })
      }).then(function (r) {
        if (!r.ok) throw new Error('failed');
        return fetch(BASE + '/rest/v1/rpc/qz_clear_must_change', {
          method: 'POST', headers: hdr(true), body: '{}'
        }).catch(function () {});
      }).then(function () {
        card.querySelector('#qzPw1').value = '';
        card.querySelector('#qzPw2').value = '';
        say('تم تغيير كلمة المرور.');
      }).catch(function () {
        say('تعذر تغيير كلمة المرور. حاول مرة أخرى.', '#b91c1c');
      });
    });
  }

  function start() {
    try { addForgot(); } catch (e) {}
    try { changeCard(); } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
