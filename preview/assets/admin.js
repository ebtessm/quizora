/* ============================================================================
   مواهب — صفحة الأدمن: طلبات استعادة كلمة المرور، سجل التدقيق، صندوق البريد
   ============================================================================ */
(function () {
  'use strict';
  var CFG = window.QUIZORA_CONFIG || {};
  var BASE = String(CFG.supabaseUrl || '').replace(/\/+$/, '');
  var ANON = String(CFG.supabaseAnonKey || '');
  var TK = 'quizora-instructor-token';
  var EM = 'quizora-instructor-email';
  var $ = function (s) { return document.querySelector(s); };

  function tok() { try { return sessionStorage.getItem(TK) || ''; } catch (e) { return ''; } }
  function mail(v) { v = String(v || '').trim(); return v.indexOf('@') > -1 ? v : v + '@talents.app'; }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function hdr(json) {
    var h = { 'apikey': ANON, 'Authorization': 'Bearer ' + (tok() || ANON) };
    if (json) h['Content-Type'] = 'application/json';
    return h;
  }
  function rest(path, opts) {
    opts = opts || {};
    opts.headers = hdr(!!opts.body);
    return fetch(BASE + '/rest/v1/' + path, opts).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error(t.slice(0, 160)); });
      return r.text().then(function (t) { return t ? JSON.parse(t) : null; });
    });
  }
  function rpc(name, body) {
    return rest('rpc/' + name, { method: 'POST', body: JSON.stringify(body || {}) });
  }
  function when(ts) {
    if (!ts) return '—';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return String(ts);
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function say(el, t, ok) {
    if (!el) return;
    el.hidden = !t;
    el.textContent = t || '';
    el.style.color = ok === false ? '#b91c1c' : 'var(--qz-navy, #13315c)';
  }
  function csv(rows, cols) {
    var out = [cols.join(',')];
    rows.forEach(function (r) {
      out.push(cols.map(function (c) {
        var v = r[c] === null || r[c] === undefined ? '' : r[c];
        if (typeof v === 'object') v = JSON.stringify(v);
        return '"' + String(v).replace(/"/g, '""') + '"';
      }).join(','));
    });
    return '\ufeff' + out.join('\r\n');
  }
  function download(name, text) {
    var b = new Blob([text], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }

  function login() {
    var em = $('#lgEmail'), pw = $('#lgPass'), msg = $('#lgMsg');
    if (!em || !pw) return;
    if (!em.value.trim() || !pw.value) { say(msg, 'البريد أو اسم المستخدم وكلمة المرور مطلوبان.', false); return; }
    say(msg, 'جارٍ الدخول…', true);
    fetch(BASE + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { 'apikey': ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: mail(em.value), password: pw.value })
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok || !res.j.access_token) throw new Error('bad');
        sessionStorage.setItem(TK, res.j.access_token);
        sessionStorage.setItem(EM, (res.j.user && res.j.user.email) || em.value);
        return boot();
      })
      .catch(function () { say(msg, 'بيانات الدخول غير صحيحة.', false); });
  }

  function boot() {
    if (!tok()) { showLogin(); return Promise.resolve(); }
    return rpc('qz_is_admin', {}).then(function (isAdmin) {
      if (!isAdmin) {
        $('#panel').hidden = true;
        $('#notAdmin').hidden = false;
        $('#loginCard').hidden = true;
        $('#who').textContent = '';
        return;
      }
      $('#loginCard').hidden = true;
      $('#notAdmin').hidden = true;
      $('#panel').hidden = false;
      $('#who').textContent = 'حساب الأدمن: ' + (sessionStorage.getItem(EM) || '');
      return Promise.all([loadRequests(), loadAudit(), loadInbox(), loadAccounts()]);
    }).catch(function () { showLogin(); });
  }
  function showLogin() {
    $('#loginCard').hidden = false;
    $('#panel').hidden = true;
  }

  function loadRequests() {
    var body = $('#reqRows');
    return Promise.all([
      rest('password_requests?select=id,user_ref,requested_at,status,handled_by,handled_at&status=eq.open&order=requested_at.desc&limit=100'),
      rest('instructors?select=email,full_name,role,is_admin,must_change_password&order=added_at.asc')
    ]).then(function (res) {
      var reqs = res[0] || [], trs = res[1] || [];
      /* الطلبات المتكررة لنفس الحساب بتتدمج في صف واحد بعدد المرات،
         لأن المطلوب إجراء واحد لكل حساب مش صف لكل ضغطة. */
      var seenReq = {}, groupedReqs = [];
      reqs.forEach(function (r) {
        var k = String(r.user_ref || '').toLowerCase();
        if (seenReq[k]) { seenReq[k].n++; return; }
        r.n = 1; seenReq[k] = r; groupedReqs.push(r);
      });
      $('#reqCount').textContent = groupedReqs.length
        ? ('الطلبات المفتوحة: ' + groupedReqs.length + (reqs.length > groupedReqs.length ? ' (بعد دمج ' + (reqs.length - groupedReqs.length) + ' طلب مكرر)' : ''))
        : 'لا توجد طلبات مفتوحة.';
      body.innerHTML = groupedReqs.map(function (r) {
        return '<tr><td>' + esc(when(r.requested_at)) + (r.n > 1 ? ' <span class="muted">×' + r.n + '</span>' : '') + '</td><td dir="ltr">' + esc(r.user_ref) + '</td>' +
          '<td><button class="btn-sm" data-set="' + esc(r.user_ref) + '">تعيين كلمة سر مؤقتة</button></td></tr>';
      }).join('') || '<tr><td colspan="3">لا توجد طلبات مفتوحة.</td></tr>';

      var box = $('#trRows');
      box.innerHTML = trs.map(function (t) {
        return '<tr><td dir="ltr">' + esc(t.email) + '</td><td>' + esc(t.full_name || '—') + '</td>' +
          '<td>' + esc(roleAr(t.role)) + '</td>' +
          '<td>' + (t.must_change_password ? 'مطلوب تغيير' : '—') + '</td>' +
          '<td><button class="btn-sm" data-set="' + esc(t.email) + '">تعيين كلمة سر مؤقتة</button></td></tr>';
      }).join('');
    }).catch(function () {
      body.innerHTML = '<tr><td colspan="3">تعذر تحميل الطلبات.</td></tr>';
    });
  }

  function setTemp(email) {
    var out = $('#tempOut');
    say(out, 'جارٍ التعيين…', true);
    rpc('qz_set_temp_password', { p_email: email }).then(function (pw) {
      var v = typeof pw === 'string' ? pw : (pw && pw.qz_set_temp_password) || '';
      out.hidden = false;
      out.innerHTML = '<div style="padding:10px 12px;border:1px dashed var(--qz-navy, #13315c);border-radius:10px;background:#f8fafc">' +
        '<div style="font-size:13.5px;color:#475569">كلمة المرور المؤقتة لـ <b dir="ltr">' + esc(email) + '</b> (تظهر مرة واحدة):</div>' +
        '<div style="font:700 20px/1.6 monospace;letter-spacing:2px;margin-top:6px" dir="ltr">' + esc(v) + '</div>' +
        '<div style="font-size:13.5px;color:#b91c1c;margin-top:6px">سلّمها للمدرب شفهيًا. سيُطلب منه تغييرها عند أول دخول.</div></div>';
      loadRequests();
    }).catch(function (e) {
      say(out, 'تعذر التعيين: ' + String(e.message || e).slice(0, 80), false);
    });
  }

  function auditQuery() {
    var q = 'audit_log?select=id,at,actor,actor_role,action,entity,entity_id,details&order=at.desc&limit=200';
    function isoDate(v) {
      var s = String(v || '').replace(/[^0-9\/\-]/g, '').trim();
      if (!s) return '';
      var m = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(s);
      if (!m) return '';
      return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    }
    var from = isoDate(($('#auFrom') || {}).value), to = isoDate(($('#auTo') || {}).value);
    var who = (($('#auWho') || {}).value || '').trim();
    var act = (($('#auAct') || {}).value || '').trim();
    var txt = (($('#auTxt') || {}).value || '').trim();
    if (from) q += '&at=gte.' + encodeURIComponent(from + 'T00:00:00');
    if (to) q += '&at=lte.' + encodeURIComponent(to + 'T23:59:59');
    if (who) q += '&actor=ilike.' + encodeURIComponent('*' + who + '*');
    if (act) q += '&action=eq.' + encodeURIComponent(act);
    if (txt) q += '&or=(entity_id.ilike.*' + encodeURIComponent(txt) + '*,details::text.ilike.*' + encodeURIComponent(txt) + '*)';
    return q;
  }
  var AUDIT_ROWS = [];
  /* تفاصيل الحركة تظهر كلام مفهوم بدل JSON خام */
  function detailsText(d) {
    if (!d) return '—';
    if (typeof d === 'string') return d;
    var labels = {
      group_id: 'المجموعة', session_id: 'الجلسة', session: 'الجلسة', day_no: 'اليوم',
      name: 'الاسم', trainee_name: 'المتدرب', code: 'الكود', email: 'البريد', role: 'الدور',
      question_id: 'السؤال', count: 'العدد', status: 'الحالة', from: 'من', to: 'إلى',
      result: 'النتيجة', minutes: 'الدقائق', title: 'العنوان', reason: 'السبب'
    };
    return Object.keys(d).map(function (k) {
      var v = d[k];
      if (v === null || v === undefined || v === '') return '';
      if (typeof v === 'object') v = JSON.stringify(v);
      return (labels[k] || k) + ': ' + v;
    }).filter(function (x) { return x; }).join(' · ') || '—';
  }
  function loadAudit() {
    var body = $('#auRows');
    return rest(auditQuery()).then(function (rows) {
      AUDIT_ROWS = rows || [];
      $('#auCount').textContent = 'عدد الصفوف المعروضة: ' + AUDIT_ROWS.length;
      body.innerHTML = AUDIT_ROWS.map(function (r) {
        return '<tr><td>' + esc(when(r.at)) + '</td><td dir="ltr">' + esc(r.actor || '—') + '</td>' +
          '<td>' + esc(r.actor_role || '—') + '</td><td>' + esc(r.action) + '</td>' +
          '<td>' + esc(r.entity || '—') + '</td><td dir="ltr">' + esc(r.entity_id || '—') + '</td>' +
          '<td dir="ltr" style="max-width:260px;overflow:hidden;text-overflow:ellipsis">' + esc(detailsText(r.details)) + '</td></tr>';
      }).join('') || '<tr><td colspan="7">لا توجد حركات مسجلة.</td></tr>';
    }).catch(function () {
      body.innerHTML = '<tr><td colspan="7">تعذر تحميل السجل.</td></tr>';
    });
  }

  var INBOX = [];
  function loadInbox() {
    return rest('admin_inbox?select=id,at,kind,title,body,link,severity,read_at&order=at.desc&limit=100').then(function (rows) {
      INBOX = rows || [];
      var unread = INBOX.filter(function (r) { return !r.read_at; }).length;
      $('#inbCount').textContent = 'غير المقروء: ' + unread;
      $('#inbRows').innerHTML = INBOX.map(function (r) {
        return '<tr' + (r.read_at ? '' : ' style="background:#f8fafc"') + '><td>' + esc(when(r.at)) + '</td>' +
          '<td>' + esc(r.kind) + '</td><td>' + esc(r.title) + '<div style="font-size:13.5px;color:#64748b">' + esc(r.body || '') + '</div></td>' +
          '<td>' + (r.severity === 'warn' ? 'تنبيه' : 'خبر') + '</td>' +
          '<td>' + (r.link ? '<a class="btn-sm" href="' + esc(r.link) + '">فتح</a> ' : '') +
          (r.read_at ? '<span style="color:#64748b;font-size:13.5px">مقروء</span>' :
            '<button class="btn-sm" data-read="' + r.id + '">مقروء</button>') + '</td></tr>';
      }).join('') || '<tr><td colspan="5">لا توجد رسائل.</td></tr>';
    }).catch(function () {
      $('#inbRows').innerHTML = '<tr><td colspan="5">تعذر تحميل الصندوق.</td></tr>';
    });
  }

  var ROLE_AR = { admin: 'أدمن', supervisor: 'مشرف', trainer: 'مدرب', data_entry: 'مدخل بيانات', viewer: 'مشاهد' };
  function roleAr(r) { return ROLE_AR[r] || (r || '—'); }

  function loadAccounts() {
    var box = document.getElementById('accRows');
    return rest('instructors?select=email,full_name,role,is_active,must_change_password&order=added_at.asc').then(function (rows) {
      var roles = ['admin','supervisor','trainer','data_entry','viewer'];
      box.innerHTML = (rows || []).map(function (a) {
        var opts = roles.map(function (r) {
          return '<option value="' + r + '"' + (a.role === r ? ' selected' : '') + '>' + roleAr(r) + '</option>';
        }).join('');
        return '<tr><td dir="ltr">' + esc(a.email) + '</td><td>' + esc(a.full_name || '—') + '</td>' +
          '<td><span class="role-now">' + esc(roleAr(a.role)) + '</span> ' +
          '<button class="btn-sm role-chg" type="button" data-chg="1">تغيير</button>' +
          '<select class="role-edit" hidden data-role="' + esc(a.email) + '">' + opts + '</select></td>' +
          '<td>' + (a.is_active ? 'مفعّل' : 'موقوف') + '</td><td>—</td>' +
          '<td><button class="btn-sm" data-act="' + esc(a.email) + '" data-on="' + (a.is_active ? '0' : '1') + '">' +
          (a.is_active ? 'إيقاف' : 'تفعيل') + '</button> ' +
          '<button class="btn-sm" data-set="' + esc(a.email) + '">إعادة تعيين</button></td></tr>';
      }).join('') || '<tr><td colspan="6">لا توجد حسابات.</td></tr>';
    }).catch(function () { box.innerHTML = '<tr><td colspan="6">تعذر تحميل الحسابات.</td></tr>'; });
  }

  function tempPw() {
    var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ', b = '23456789', s = '';
    for (var i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)];
    for (var j = 0; j < 4; j++) s += b[Math.floor(Math.random() * b.length)];
    return s;
  }

  function createAccount() {
    var em = document.getElementById('nuEmail'), nm = document.getElementById('nuName'), rl = document.getElementById('nuRole');
    var msg = document.getElementById('nuMsg'), out = document.getElementById('nuOut');
    var mail_ = String(em.value || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail_)) { say(msg, 'يجب إدخال بريد إلكتروني صالح.', false); return; }
    if (['trainer', 'supervisor', 'data_entry', 'viewer', 'admin'].indexOf(rl.value) < 0) { say(msg, 'يجب اختيار دور الحساب.', false); return; }
    var pw = tempPw();
    say(msg, 'جارٍ الإنشاء…', true);
    rpc('qz_admin_create_user', { p_email: mail_, p_full_name: (nm.value || '').trim() || mail_, p_role: rl.value, p_password: pw })
      .then(function () {
        out.hidden = false;
        out.innerHTML = '<div style="padding:10px 12px;border:1px dashed var(--qz-navy, #13315c);border-radius:10px;background:#f8fafc">' +
          '<div style="font-size:13.5px;color:#475569">الحساب: <b dir="ltr">' + esc(mail_) + '</b> — كلمة المرور المؤقتة (تظهر مرة واحدة):</div>' +
          '<div style="font:700 20px/1.6 monospace;letter-spacing:2px;margin-top:6px" dir="ltr">' + esc(pw) + '</div>' +
          '<div style="font-size:13.5px;color:#b91c1c;margin-top:6px">سيُطلب من المستخدم تغييرها عند أول دخول.</div></div>';
        say(msg, 'تم إنشاء الحساب.', true);
        em.value = ''; nm.value = '';
        loadAccounts();
      })
      .catch(function (e) { say(msg, /البريد مستخدم|23505/.test(String(e.message)) ? 'البريد مستخدم بالفعل.' : 'تعذّر إنشاء الحساب.', false); });
  }

  function setRole(email, role) {
    rpc('qz_admin_set_role', { p_email: email, p_role: role })
      .then(function () { loadAccounts(); })
      .catch(function () { loadAccounts(); });
  }

  function setActive(email, on) {
    rpc('qz_admin_set_active', { p_email: email, p_active: on })
      .then(function () { loadAccounts(); })
      .catch(function () { loadAccounts(); });
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t) return;
    if (t.id === 'lgBtn') { login(); return; }
    if (t.id === 'outBtn') {
      try { sessionStorage.removeItem(TK); sessionStorage.removeItem(EM); } catch (err) {}
      showLogin();
      return;
    }
    if (t.getAttribute && t.getAttribute('data-set')) { setTemp(t.getAttribute('data-set')); return; }
    if (t.id === 'nuBtn') { createAccount(); return; }
    if (t.getAttribute && t.getAttribute('data-act')) { setActive(t.getAttribute('data-act'), t.getAttribute('data-on') === '1'); return; }
    if (t.id === 'auGo') { loadAudit(); return; }
    if (t.id === 'auCsv') {
      download('audit-log.csv', csv(AUDIT_ROWS.map(function (r) {
        return { at: when(r.at), actor: r.actor, actor_role: r.actor_role, action: r.action, entity: r.entity, entity_id: r.entity_id, details: r.details };
      }), ['at', 'actor', 'actor_role', 'action', 'entity', 'entity_id', 'details']));
      return;
    }
    if (t.id === 'inbGo') { loadInbox(); return; }
    if (t.getAttribute && t.getAttribute('data-chg')) {
      var sel = t.parentNode && t.parentNode.querySelector('select[data-role]');
      if (sel) { sel.hidden = !sel.hidden; if (!sel.hidden) sel.focus(); }
      return;
    }
    if (t.getAttribute && t.getAttribute('data-read')) {
      rest('admin_inbox?id=eq.' + t.getAttribute('data-read'), {
        method: 'PATCH', body: JSON.stringify({ read_at: new Date().toISOString() })
      }).then(loadInbox).catch(function () {});
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t && t.getAttribute && t.getAttribute('data-role')) { setRole(t.getAttribute('data-role'), t.value); }
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
