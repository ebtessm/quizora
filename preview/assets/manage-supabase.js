/* ============================================================================
   مواهب — وصلة إدارة الجلسات بقاعدة البيانات (Supabase)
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
      if (!r.ok) return r.text().then(function (t) { var error = new Error(t.slice(0, 160)); error.status = r.status; throw error; });
      return r.text().then(function (t) { return t ? JSON.parse(t) : null; });
    });
  }
  function q(v) { return encodeURIComponent(String(v)); }
  function rpc(name, body) {
    return rest('rpc/' + name, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
  }
  function genCode() {
    var a = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', s = '';
    for (var i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)];
    return s;
  }

  var ACTIONS = {
    /* ------------------------------ الهوية ------------------------------- */
    whoami: function () {
      if (!tok()) return Promise.resolve({});
      return rest('rpc/qz_staff_scope',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(function(rows) {
        var user = rows && rows[0];
        return user && user.staff_role !== 'anon' ? { email:email(), role:user.staff_role, sessionIds:user.session_ids || [] } : {};
      }).catch(function (error) {
        if (error.status === 401) { setTok('', ''); return { expired:true }; }
        return { unavailable:true };
      });
    },

    /* صلاحيات الأكواد */
    code_access_matrix: function (p) {
      return rpc('qz_code_access_matrix', { p_group: (p && p.group) || 'G1' });
    },
    set_code_access: function (p) {
      return rpc('qz_set_code_access', { p_code: (p && p.code) || '', p_sessions: (p && p.sessions) || [] });
    },

    /* صلاحيات الأكواد */
    code_access_matrix: function (p) {
      return rpc('qz_code_access_matrix', { p_group: (p && p.group) || 'G1' });
    },
    set_code_access: function (p) {
      return rpc('qz_set_code_access', { p_code: (p && p.code) || '', p_sessions: (p && p.sessions) || [] });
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
          if (window.QZ_SESSION) window.QZ_SESSION.clearTrainee();
          setTok(res.j.access_token, mail);
          return { email: mail };
        });
    },

    /* ----------------------------- الكتالوج ------------------------------ */
    catalogue: function () {
      return Promise.all([
        rest('subjects?select=id,name&order=id'),
        rest('groups?select=id,name&archived_at=is.null&order=id')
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

    session_attempts: function (p) {
      return rest('rpc/session_attempts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_id: Number(p.session) })
      });
    },

    session_delete: function (p) {
      return rest('rpc/delete_session', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_id: Number(p.session) })
      }).then(function (r) { return { ok: true, result: r }; });
    },

    session_create: function (p) {
      return rest('rpc/create_session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          p_group: p.group, p_subject: p.subject, p_instructor: p.instructor,
          p_date: p.date, p_start: p.start || null, p_minutes: Number(p.minutes) || 45
        })
      }).then(function (r) { return { ok: true, result: r }; });
    },

    session_update: function (p) {
      var body = {};
      if (p.subject !== undefined) body.subject_id = p.subject;
      if (p.instructor !== undefined) body.instructor = p.instructor;
      if (p.date !== undefined) body.session_date = p.date;
      if (p.start !== undefined && /^\d{1,2}:\d{2}$/.test(String(p.start).trim())) {
        var hm = String(p.start).trim().split(':');
        body.start_time = ('0' + hm[0]).slice(-2) + ':' + hm[1] + ':00';
        /* وقت النهاية يتحرك مع وقت البداية بنفس المدة */
        var mins = Number(p.minutes);
        if (mins > 0) {
          var total = (Number(hm[0]) * 60 + Number(hm[1]) + mins) % (24 * 60);
          body.end_time = ('0' + Math.floor(total / 60)).slice(-2) + ':' + ('0' + (total % 60)).slice(-2) + ':00';
        }
      }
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
        rest('session_codes?select=id,code,session_id,group_id,trainee_name,active,cancelled_at,created_at&session_id=eq.' + q(p.session) + '&order=created_at.asc'),
        rest('code_entries?select=code_id,entered_at,name,job_title,department')
      ]).then(function (res) {
        var ent = {};
        (res[1] || []).forEach(function (e) { if (e.code_id) ent[e.code_id] = e; });
        return (res[0] || []).map(function (c) {
          var e = ent[c.id] || {};
          return {
            id: c.id, code: c.code, full_name: c.trainee_name || e.name || '',
            job_title: e.job_title || '', department: e.department || '',
            is_active: c.active ? 1 : 0, cancelled: !!c.cancelled_at, entered_at: e.entered_at || null
          };
        });
      });
    },

    code_cancel: function (p) {
      return rpc('qz_cancel', { p_kind: 'code', p_id: String(p.code), p_reason: p.reason || null })
        .then(function (r) { var x = Array.isArray(r) ? r[0] : r; return x || { ok: false }; });
    },

    code_uncancel: function (p) {
      return rpc('qz_uncancel', { p_kind: 'code', p_id: String(p.code) })
        .then(function (r) { var x = Array.isArray(r) ? r[0] : r; return x || { ok: false }; });
    },

    codes_generate: function (p) {
      var n = Number(p.count);
      var name = String(p.name || '').trim();
      if (!Number.isInteger(n) || n < 1 || n > 60) return Promise.resolve({ error: 'عدد الأكواد يجب أن يكون عددًا صحيحًا من 1 إلى 60.' });
      var sid = Number(p.session);
      if (!sid) return Promise.resolve({ error: 'الجلسة غير موجودة.' });
      return rpc('qz_generate_codes', { p_session_id: sid, p_count: n, p_name: name || null }).then(function (rows) {
        if (Array.isArray(rows)) return rows;
        return { error: (rows && rows.message) || 'تعذّر توليد الأكواد.' };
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
    session_cancel: function (p) {
      return rpc('qz_session_cancel', { p_session: Number(p.session), p_reason: p.reason || null })
        .then(function (r) { var x = Array.isArray(r) ? r[0] : r; return x || { ok: false }; });
    },

    session_uncancel: function (p) {
      return rpc('qz_session_uncancel', { p_session: Number(p.session) })
        .then(function (r) { var x = Array.isArray(r) ? r[0] : r; return x || { ok: false }; });
    },

    exam_questions: function (p) {
      return rpc('qz_exam_questions', { p_session: Number(p.session) }).then(function (r) {
        var x = Array.isArray(r) ? r[0] : r; return x || { ok: false };
      });
    },

    exam_bank: function (p) {
      return rpc('qz_bank_questions', { p_group: p.group, p_subject: p.subject, p_session: Number(p.session) }).then(function (r) {
        var x = Array.isArray(r) ? r[0] : r; return x || { ok: false, bank: [] };
      });
    },

    exam_edit: function (p) {
      return rpc('qz_exam_edit', {
        p_session: Number(p.session), p_action: p.action,
        p_question_id: p.question_id ? Number(p.question_id) : null,
        p_source_question: p.source_question ? Number(p.source_question) : null,
        p_minutes: p.minutes ? Number(p.minutes) : null,
        p_draw_count: p.draw_count ? Number(p.draw_count) : null
      }).then(function (r) { var x = Array.isArray(r) ? r[0] : r; return x || { ok: false }; });
    },

    exam_sessions: function (p) {
      var action = String(p.exam_action || 'list').toLowerCase();
      if (action === 'create') {
        var subs = ['windows', 'word', 'excel', 'powerpoint', 'email'];
        var mins = Number(p.exam_minutes) || 20;
        return Promise.all(subs.map(function (s) {
          return rpc('qz_prepost_build', { p_group: p.group, p_subject: s, p_minutes: mins })
            .then(function (r) { var x = Array.isArray(r) ? r[0] : r; return x || { ok: false }; })
            .catch(function (e) { return { ok: false, reason: String(e) }; });
        })).then(function (list) {
          var ok = list.filter(function (x) { return x && x.ok; }).length;
          return { ok: ok > 0, built: ok, results: list };
        });
      }
      if (action === 'delete') {
        return rpc('qz_session_cancel', { p_session: Number(p.exam_id), p_reason: 'إلغاء اختبار من شاشة الإدارة' })
          .then(function (r) { var x = Array.isArray(r) ? r[0] : r; return x || { ok: false }; });
      }
      return Promise.all([
        rest('sessions?select=id,group_id,phase,session_date,pre_test_minutes,post_test_minutes,title,cancelled_at&phase=in.(pre,post)'),
        rest('attempts?select=session_id')
      ]).then(function (res) {
        var counts = {};
        (res[1] || []).forEach(function (a) { counts[a.session_id] = (counts[a.session_id] || 0) + 1; });
        return (res[0] || []).filter(function (s) { return !p.group || s.group_id === p.group; })
          .map(function (s) {
            return {
              id: s.id, group_id: s.group_id, phase: s.phase, session_date: s.session_date, cancelled: !!s.cancelled_at,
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
    leave_trainees: function (p) {
      if (!p.group) return Promise.resolve([]);
      var names = new Set();
      var base = 'session_codes?select=trainee_name&group_id=eq.' + q(p.group) + '&trainee_name=not.is.null&order=id.asc&limit=500&offset=';
      function batch(offset) {
        return rest(base + offset).then(function (rows) {
          (rows || []).forEach(function(r) { var name = (r.trainee_name || '').trim(); if (name) names.add(name); });
          return rows && rows.length === 500 ? batch(offset + rows.length) : Array.from(names).sort(function(a,b) { return a.localeCompare(b,'ar'); });
        });
      }
      return batch(0);
    },
    leaves_list: function (p) {
      return rest('trainee_leaves?select=*&group_id=eq.' + q(p.group) + '&order=from_date.asc');
    },
    leave_save: function (p) {
      if (!p.group || !p.from_date || !p.to_date || p.from_date > p.to_date) {
        return Promise.resolve({ error: 'نطاق تاريخ الإجازة غير صالح.' });
      }
      function normName(name) { return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
      var group = p.group;
      var name = normName(p.name);
      return rest('trainee_leaves?select=trainee_name&group_id=eq.' + q(group) +
        '&from_date=eq.' + q(p.from_date) + '&to_date=eq.' + q(p.to_date)).then(function (rows) {
        if ((rows || []).some(function (r) { return normName(r.trainee_name) === name; })) {
          return { error: 'هذه الإجازة مسجلة بالفعل.' };
        }
        return rest('trainee_leaves', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
          body: JSON.stringify([{
            group_id: group, trainee_name: p.name || null, from_date: p.from_date, to_date: p.to_date,
            kind: p.kind || null, note: p.note || null, created_by: p.by || email() || 'instructor'
          }])
        }).then(function () { return { ok: true }; });
      });
    },
    leave_delete: function (p) {
      return rpc('qz_leave_cancel', { p_leave: Number(p.leave_id || p.id), p_reason: p.reason || 'إلغاء من شاشة الإجازات' })
        .then(function (r) { var x = Array.isArray(r) ? r[0] : r; return x || { ok: false }; });
    },

    leave_uncancel: function (p) {
      return rpc('qz_leave_uncancel', { p_leave: Number(p.leave_id || p.id) })
        .then(function (r) { var x = Array.isArray(r) ? r[0] : r; return x || { ok: false }; });
    },

    /* ------------------------------ الحضور ------------------------------- */
    attendance_list: function (p) {
      if (!p.session) return Promise.resolve([]);
      var sid = q(p.session);
      return Promise.all([
        rest('sessions?select=id,day_no,session_date,title,group_id&id=eq.' + sid + '&group_id=eq.' + q(p.group)),
        rest('session_attendance?select=*&session_id=eq.' + sid),
        rest('session_codes?select=code,trainee_name&session_id=eq.' + sid + '&active=is.true&order=created_at.asc')
      ]).then(function (res) {
        var session = (res[0] || [])[0];
        if (!session) return [];
        var rows = new Map();
        (res[2] || []).forEach(function (c) {
          if (c.code) rows.set(c.code, { code: c.code, trainee_name: c.trainee_name, status: '' });
        });
        (res[1] || []).forEach(function (a) {
          if (!a.code) return;
          var planned = rows.get(a.code);
          rows.set(a.code, Object.assign({}, a, {
            trainee_name: a.trainee_name || (planned && planned.trainee_name) || ''
          }));
        });
        return Array.from(rows.values(), function (a) {
          return Object.assign({ session_id: session.id }, a, {
            day_no: session.day_no, session_date: session.session_date, title: session.title
          });
        });
      });
    },
    attendance_save: function (p) {
      if (!p.session || !p.code || ['present', 'excused', 'absent'].indexOf(p.status) < 0) {
        return Promise.resolve({ error: 'بيانات الحضور غير صالحة.' });
      }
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
