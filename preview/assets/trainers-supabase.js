/* ============================================================================
   مواهب — وصلة إدخال البيانات (المدربون والمقررات) بقاعدة البيانات
   ============================================================================ */
(function (root) {
  'use strict';

  var CFG = root.QUIZORA_CONFIG || {};
  var BASE = String(CFG.supabaseUrl || '').replace(/\/+$/, '');
  var ANON = String(CFG.supabaseAnonKey || '');
  var TK = 'quizora-instructor-token';
  var EM = 'quizora-instructor-email';

  function tok() { try { return sessionStorage.getItem(TK) || ''; } catch (e) { return ''; } }
  function email() { try { return sessionStorage.getItem(EM) || ''; } catch (e) { return ''; } }
  function headers(extra) {
    var h = { 'apikey': ANON, 'Authorization': 'Bearer ' + (tok() || ANON) };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  function rest(path, opts) {
    opts = opts || {};
    opts.headers = headers(opts.headers);
    return fetch(BASE + '/rest/v1/' + path, opts).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error(t.slice(0, 160)); });
      return r.text().then(function (t) { return t ? JSON.parse(t) : null; });
    });
  }
  function q(v) { return encodeURIComponent(String(v)); }
  function write(path, body, prefer) {
    return rest(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Prefer': prefer || 'return=minimal' },
      body: JSON.stringify(body)
    });
  }
  function patch(path, body) {
    return rest(path, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
      body: JSON.stringify(body)
    });
  }

  function trainersAll() {
    return rest('instructors?select=id,code,full_name,phone,email,is_active&order=id');
  }
  /* توحيد الاسم: بدون ألقاب (م. / أ. / د.) ومسافات زائدة */
  function normName(v) {
    if (window.QZ_NAMES && window.QZ_NAMES.norm) return window.QZ_NAMES.norm(v);
    return String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ').trim();
  }
  /* عدد الجلسات المربوطة بكل مدرب من جدول sessions */
  function sessionCounts() {
    return rest('sessions?select=instructor').then(function (rows) {
      var count = {};
      (rows || []).forEach(function (s) {
        var k = normName(s.instructor);
        if (k) count[k] = (count[k] || 0) + 1;
      });
      return count;
    }).catch(function () { return {}; });
  }

  var ACTIONS = {
    whoami: function () {
      if (!tok()) return Promise.resolve({});
      return rest('rpc/qz_role', {method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(function (role) {
        return { email: email(), role: role };
      }).catch(function () { return {}; });
    },

    login: function (p) {
      var mail = p.email || email();
      mail = /@/.test(String(mail)) ? String(mail).trim() : String(mail).trim() + '@talents.app';
      if (!mail) return Promise.resolve({ error: 'سجّل الدخول من إدارة المواهب أولًا.' });
      return fetch(BASE + '/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: { 'apikey': ANON, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: mail, password: p.password || '' })
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok || !res.j.access_token) return { error: 'بيانات الدخول غير صحيحة.' };
          sessionStorage.setItem(TK, res.j.access_token);
          sessionStorage.setItem(EM, mail);
          return { email: mail };
        });
    },

    subjects_list: function () {
      return rest('subjects?select=id,name,short_name,book_title,book_pages&order=id');
    },

    subject_save: function (p) {
      var body = {};
      if (p.subject_name !== undefined) body.name = p.subject_name;
      if (p.subject_short !== undefined) body.short_name = p.subject_short;
      if (p.book_title !== undefined) body.book_title = p.book_title;
      if (p.book_pages !== undefined) body.book_pages = p.book_pages === '' ? null : Number(p.book_pages);
      var id = p.subject_id;
      return rest('subjects?select=id&id=eq.' + q(id)).then(function (rows) {
        if (rows && rows.length) return patch('subjects?id=eq.' + q(id), body);
        body.id = id;
        return write('subjects', [body]);
      }).then(function () { return { ok: true }; });
    },

    trainers_list: function () {
      return Promise.all([trainersAll(), sessionCounts()]).then(function (res) {
        var counts = res[1] || {};
        return (res[0] || []).map(function (t) {
          var name = t.full_name || t.email || '';
          return {
            id: t.id, code: t.code || '', full_name: name,
            phone: t.phone || '', email: t.email || '', is_active: t.is_active ? 1 : 0,
            sessions_count: counts[normName(name)] || 0
          };
        });
      });
    },

    trainer_save: function (p) {
      if (p.trainer_id) {
        var body = {};
        if (p.full_name !== undefined) body.full_name = p.full_name;
        if (p.phone !== undefined) body.phone = p.phone;
        if (p.code !== undefined) body.code = String(p.code || '').trim() || null;
        if (p.phone !== undefined) body.phone = String(p.phone || '').trim() || null;
        return patch('instructors?id=eq.' + q(p.trainer_id), body).then(function () { return { ok: true }; });
      }
      if (!p.email) return Promise.resolve({ error: 'البريد الإلكتروني مطلوب لإضافة مدرب.' });
      return rest('rpc/qz_add_directory_trainer', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({p_name:p.full_name || '',p_email:p.email,p_phone:p.phone || null,p_code:p.code || null})}).then(function () { return { ok: true }; });
    },

    trainer_subjects_list: function () {
      return Promise.all([rest('instructor_subjects?select=instructor_email,subject_id'), trainersAll()])
        .then(function (res) {
          var byEmail = {};
          (res[1] || []).forEach(function (t) { byEmail[t.email] = t.id; });
          return (res[0] || []).map(function (r) {
            return { trainer_id: byEmail[r.instructor_email], subject_id: r.subject_id };
          });
        });
    },

    trainer_subjects_save: function (p) {
      var tid = p.trainer_id;
      var subs = Array.isArray(p.subjects) ? p.subjects : String(p.subjects || '').split(',').filter(Boolean);
      return rest('instructors?select=email&id=eq.' + q(tid)).then(function (rows) {
        var mail = rows && rows[0] && rows[0].email;
        if (!mail) throw new Error('المدرب غير موجود.');
        return rest('instructor_subjects?instructor_email=eq.' + q(mail), { method: 'DELETE', headers: { 'Prefer': 'return=minimal' } })
          .then(function () {
            if (!subs.length) return null;
            return write('instructor_subjects', subs.map(function (s) {
              return { instructor_email: mail, subject_id: String(s) };
            }));
          });
      }).then(function () { return { ok: true }; });
    }
  };

  root.QZ_TRAINERS = {
    mode: 'supabase',
    api: function (action, params) {
      var fn = ACTIONS[action];
      if (!fn) return Promise.resolve({ error: 'إجراء غير معروف: ' + action });
      try {
        return fn(params || {}).catch(function (e) { return { error: String(e && e.message ? e.message : e) }; });
      } catch (e) {
        return Promise.resolve({ error: String(e && e.message ? e.message : e) });
      }
    }
  };
})(window);
