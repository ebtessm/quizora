/* ============================================================================
   كويزورا — وصلة إدارة الجلسات بقاعدة البيانات (Supabase)
   تنفّذ نفس إجراءات server/api.asp على الجداول السحابية.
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
  function setTok(t, e) {
    try {
      if (t) { sessionStorage.setItem(TK, t); sessionStorage.setItem(EM, e || ''); }
      else { sessionStorage.removeItem(TK); sessionStorage.removeItem(EM); }
    } catch (err) {}
  }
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
  function genCode() {
    var a = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', s = '';
    for (var i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)];
    return s;
  }

  var ACTIONS = {
    /* ------------------------------ الهوية ------------------------------- */
    whoami: function () {
      if (!tok()) return Promise.resolve({});
      return rest('instructors?select=email,full_name&limit=1').then(function (rows) {
        return { email: (rows && rows[0] && rows[0].email) || email() || 'instructor' };
      }).catch(function () { return {}; });
    },

    login: function (p) {
      var mail = p.email || email();
      mail = /@/.test(String(mail)) ? String(mail).trim() : String(mail).trim() + '@quizora.app';
      if (!mail) return Promise.resolve({ error: 'سجّل الدخول من لوحة المدرب أولًا.' });
      return fetch(BASE + '/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: { 'apikey': ANON, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: mail, password: p.password || '' })
      }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok || !res.j.access_token) return { error: 'بيانات الدخول غير صحيحة.' };
          setTok(res.j.access_token, mail);
          return { email: mail };
        });
    },

    /* ----------------------------- الكتالوج ------------------------------ */
    catalogue: function () {
      return Promise.all([
        rest('subjects?select=id,name&order=id'),
        rest('groups?select=id,name&order=id')
      ]).then(function (res) { return { subjects: res[0] || [], groups: res[1] || [] }; });
    },

    manage_sessions: function (p) {
      return Promise.all([
        rest('sessions?select=*&group_id=eq.' + q(p.group) + '&order=day_no.asc'),
        rest('subjects?select=id,name,short_name')
      ]).then(function (res) {
        var map = {};
        (res[1] || []).forEach(function (s) { map[s.id] = s; });
        return (res[0] || []).map(function (s) {
          var sub = map[s.subject_id] || {};
          s.subject_name = sub.name || s.subject_id || '';
          return s;
        });
      });
    },

    session_update: function (p) {
      var body = {};
      if (p.subject !== undefined) body.subject_id = p.subject;
      if (p.instructor !== undefined) body.instructor = p.instructor;
      if (p.date !== undefined) body.session_date = p.date;
      if (p.pre_minutes !== undefined && p.pre_minutes !== '') body.pre_test_minutes = Number(p.pre_minutes);
      if (p.post_minutes !== undefined && p.post_minutes !== '') body.post_test_minutes = Number(p.post_minutes);
      if (p.material_name !== undefined) body.material_name = p.material_name;
      if (p.material_file !== undefined) body.material_file = p.material_file;
      if (p.material_size !== undefined) body.material_size = Number(p.material_size) || null;
      var sid = Number(p.session);
      return rest('sessions?id=eq.' + q(sid), { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'Prefer': 'return=minimal' }, body: JSON.stringify(body) })
        .then(function () {
          return rest('session_audit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
            body: JSON.stringify([{ session_id: sid, changed_by: p.by || email() || 'instructor', old_row: {}, new_row: body, changes: JSON.stringify(Object.keys(body)) }])
          }).catch(function () {});
        })
        .then(function () { return { ok: true }; });
    },

    session_audit: function (p) {
      return rest('session_audit?select=changed_at,changed_by,changes&session_id=eq.' + q(p.session) + '&order=changed_at.desc&limit=50');
    },

    /* ------------------------------- الأكواد ----------------------------- */
    codes_list: function (p) {
      return Promise.all([
        rest('session_codes?select=id,code,session_id,group_id,trainee_name,active,created_at&session_id=eq.' + q(p.session) + '&order=created_at.asc'),
        rest('code_entries?select=code_id,entered_at,name,job_title,department')
      ]).then(function (res) {
        var ent = {};
        (res[1] || []).forEach(function (e) { if (e.code_id) ent[e.code_id] = e; });
        return (res[0] || []).map(function (c) {
          var e = ent[c.id] || {};
          return {
            id: c.id, code: c.code, full_name: c.trainee_name || e.name || '',
            job_title: e.job_title || '', department: e.department || '',
            is_active: c.active ? 1 : 0, entered_at: e.entered_at || null
          };
        });
      });
    },

    codes_generate: function (p) {
      var n = Math.max(1, Math.min(60, Number(p.count) || 1));
      var sid = Number(p.session);
      return rest('sessions?select=group_id&id=eq.' + q(sid)).then(function (rows) {
        var gid = (rows && rows[0] && rows[0].group_id) || '';
        var list = [];
        for (var i = 0; i < n; i++) list.push({ code: genCode(), kind: 'session', session_id: sid, group_id: gid, active: true });
        return rest('session_codes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Prefer': 'return=representation' },
          body: JSON.stringify(list)
        });
      });
    },

    code_update: function (p) {
      var body = {};
      if (p.full_name !== undefined) body.trainee_name = p.full_name;
      if (p.active !== undefined) body.active = String(p.active) === '1';
      return rest('session_codes?id=eq.' + q(p.code_id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
        body: JSON.stringify(body)
      }).then(function () { return { ok: true }; });
    },

    codes_export: function (p) {
      return Promise.all([
        rest('session_codes?select=id,code,session_id,group_id,trainee_name,active&group_id=eq.' + q(p.group)),
        rest('sessions?select=id,day_no,session_date,subject_id&group_id=eq.' + q(p.group)),
        rest('code_entries?select=code_id,entered_at,name,job_title,department')
      ]).then(function (res) {
        var sm = {}, em = {};
        (res[1] || []).forEach(function (s) { sm[s.id] = s; });
        (res[2] || []).forEach(function (e) { if (e.code_id) em[e.code_id] = e; });
        return (res[0] || []).map(function (c) {
          var s = sm[c.session_id] || {}, e = em[c.id] || {};
          return {
            code: c.code, full_name: c.trainee_name || e.name || '', job_title: e.job_title || '', department: e.department || '',
            state: c.active ? 'مفعل' : 'موقوف', entered_at: e.entered_at || '',
            day_no: s.day_no || '', session_date: s.session_date || '', subject_id: s.subject_id || ''
          };
        });
      });
    },

    /* ---------------------------- قبل وبعد ------------------------------- */
    exam_sessions: function (p) {
      var action = String(p.exam_action || 'list').toLowerCase();
      if (action === 'delete') {
        return rest('sessions?id=eq.' + q(p.exam_id) + '&phase=in.(pre,post)', { method: 'DELETE', headers: { 'Prefer': 'return=minimal' } })
          .then(function () { return { ok: true }; });
      }
      return Promise.all([
        rest('sessions?select=id,group_id,phase,session_date,pre_test_minutes,post_test_minutes,title&phase=in.(pre,post)'),
        rest('attempts?select=session_id')
      ]).then(function (res) {
        var counts = {};
        (res[1] || []).forEach(function (a) { counts[a.session_id] = (counts[a.session_id] || 0) + 1; });
        return (res[0] || []).filter(function (s) { return !p.group || s.group_id === p.group; })
          .map(function (s) {
            return {
              id: s.id, group_id: s.group_id, phase: s.phase, session_date: s.session_date,
              minutes: s.phase === 'pre' ? s.pre_test_minutes : s.post_test_minutes,
              attempts: counts[s.id] || 0
            };
          });
      });
    },

    /* ----------------------------- المدربون ------------------------------ */
    trainers_list: function () {
      return rest('instructors?select=email,full_name').then(function (rows) {
        return (rows || []).map(function (t) { return { full_name: t.full_name || t.email, email: t.email, is_active: 1 }; });
      });
    },

    /* ------------------------------ الإجازات ----------------------------- */
    leaves_list: function (p) {
      return rest('trainee_leaves?select=*&group_id=eq.' + q(p.group) + '&order=from_date.asc');
    },
    leave_save: function (p) {
      return rest('trainee_leaves', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
        body: JSON.stringify([{
          group_id: p.group, trainee_name: p.name || null, from_date: p.from_date, to_date: p.to_date,
          kind: p.kind || null, note: p.note || null, created_by: p.by || email() || 'instructor'
        }])
      }).then(function () { return { ok: true }; });
    },
    leave_delete: function (p) {
      return rest('trainee_leaves?id=eq.' + q(p.leave_id || p.id), { method: 'DELETE', headers: { 'Prefer': 'return=minimal' } })
        .then(function () { return { ok: true }; });
    },

    /* ------------------------------ الحضور ------------------------------- */
    attendance_seed: function (p) {
      var sid = p.session;
      if (!sid) return Promise.resolve({ error: 'اختر جلسة أولًا.' });
      return Promise.all([
        rest('session_codes?select=code,trainee_name,active&session_id=eq.' + q(sid)),
        rest('session_attendance?select=code&session_id=eq.' + q(sid))
      ]).then(function (res) {
        var have = {};
        (res[1] || []).forEach(function (r) { have[r.code] = 1; });
        var add = (res[0] || []).filter(function (c) {
          return c.active !== false && c.code && !have[c.code];
        });
        if (!add.length) return { added: 0 };
        return rest('session_attendance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify(add.map(function (c) {
            return { session_id: Number(sid), code: c.code, trainee_name: c.trainee_name || '', status: 'غائب', recorded_by: p.by || email() || 'instructor' };
          }))
        }).then(function () { return { added: add.length }; });
      }).catch(function (e) { return { error: String(e.message || e).slice(0, 160) }; });
    },

    attendance_list: function (p) {
      var qs = 'session_attendance?select=*&order=session_id.asc';
      if (p.session) qs += '&session_id=eq.' + q(p.session);
      return Promise.all([
        rest(qs),
        rest('sessions?select=id,day_no,session_date,title,group_id' + (p.session ? '&id=eq.' + q(p.session) : '&group_id=eq.' + q(p.group)))
      ]).then(function (res) {
        var sm = {};
        (res[1] || []).forEach(function (s) { sm[s.id] = s; });
        return (res[0] || []).filter(function (a) { return sm[a.session_id]; }).map(function (a) {
          var s = sm[a.session_id] || {};
          return {
            session_id: a.session_id, code: a.code, trainee_name: a.trainee_name,
            status: a.status, note: a.note, recorded_at: a.recorded_at,
            day_no: s.day_no, session_date: s.session_date, title: s.title
          };
        });
      });
    },
    attendance_seed: function (p) {
      return rest('session_codes?select=code,trainee_name&session_id=eq.' + q(p.session) + '&active=is.true').then(function (codes) {
        var rows = (codes || []).filter(function (c) { return c.code; }).map(function (c) {
          return { session_id: Number(p.session), code: c.code, status: 'absent', recorded_by: p.by || email() || 'instructor' };
        });
        if (!rows.length) return { ok: true, added: 0 };
        return rest('session_attendance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify(rows)
        }).then(function () { return { ok: true, added: rows.length }; });
      });
    },

    attendance_save: function (p) {
      return rest('session_attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Prefer': 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify([{
          session_id: Number(p.session), code: p.code, status: p.status,
          recorded_by: p.by || email() || 'instructor'
        }])
      }).then(function () { return { ok: true }; });
    },

    /* ------------------------------ الملفات ------------------------------ */
    pdf_files: function () {
      return fetch(BASE + '/storage/v1/object/list/materials', {
        method: 'POST',
        headers: headers({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ prefix: '', limit: 200, offset: 0, sortBy: { column: 'name', order: 'asc' } })
      }).then(function (r) { return r.ok ? r.json() : []; })
        .then(function (rows) {
          return (rows || []).filter(function (x) { return /\.pdf$/i.test(x.name || ''); })
            .map(function (x) { return { name: x.name, size: (x.metadata && x.metadata.size) || 0 }; });
        });
    }
  };

  function upload(sessionId, file) {
    var name = String(file.name || 'material.pdf').replace(/[^A-Za-z0-9._-]/g, '_');
    var path = 'session-' + sessionId + '-' + name;
    return fetch(BASE + '/storage/v1/object/materials/' + encodeURIComponent(path), {
      method: 'POST',
      headers: headers({ 'Content-Type': file.type || 'application/pdf', 'x-upsert': 'true' }),
      body: file
    }).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { return { error: t.slice(0, 160) }; });
      var pub = BASE + '/storage/v1/object/public/materials/' + path;
      return { ok: true, file: pub, path: path, size: file.size, url: pub };
    });
  }

  root.QZ_MANAGE = {
    upload: upload,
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
