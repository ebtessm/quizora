/* ============================================================================
   نسخة المعاينة على جيت هاب — بديل مؤقت لـ server/api.asp
   الصفحات بتطلب api.asp زي ما هي؛ الملف ده بيعترض الطلب ويرد ببيانات تجريبية
   من mock-data.js. حزمة السيرفر اللي هتتسطّب على اللابتوب ما فيهاش الملف ده.
   ============================================================================ */
(function () {
  'use strict';
  var KEY = 'qz-preview-state-v1';
  var LOGIN_KEY = 'qz-preview-login';
  var today = function () {
    var n = new Date();
    return n.getFullYear() + '-' + ('0' + (n.getMonth() + 1)).slice(-2) + '-' + ('0' + n.getDate()).slice(-2);
  };

  function fresh() {
    var d = JSON.parse(JSON.stringify(window.QZ_MOCK_DATA));
    d._seq = 100000;
    return d;
  }
  var D;
  try { var raw = sessionStorage.getItem(KEY); D = raw ? JSON.parse(raw) : fresh(); }
  catch (e) { D = fresh(); }
  if (!D || !D.sessions) D = fresh();
  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} }

  function nextId() { D._seq = (D._seq || 100000) + 1; return D._seq; }
  function sessionById(id) {
    for (var i = 0; i < D.sessions.length; i++) if (String(D.sessions[i].id) === String(id)) return D.sessions[i];
    return null;
  }
  function subjectById(id) {
    for (var i = 0; i < D.subjects.length; i++) if (D.subjects[i].id === id) return D.subjects[i];
    return null;
  }
  function groupById(id) {
    for (var i = 0; i < D.groups.length; i++) if (D.groups[i].id === id) return D.groups[i];
    return null;
  }
  function isOpen(s) {
    if (s.open_override === 1) return true;
    if (s.open_override === 0) return false;
    return today() >= String(s.session_date).slice(0, 10);
  }
  function questionsOf(sid) { return D.questions.filter(function (q) { return String(q.session_id) === String(sid); }); }
  function pct(score, total) { return total ? Math.round((score / total) * 1000) / 10 : null; }

  /* ------------------------------------------------------------------ bootstrap */
  function bootstrap(p) {
    var g = groupById(p.group);
    if (!g) return { error: 'missing group' };
    var subs = D.subjects.map(function (s) {
      return { id: s.id, name: s.name, short_name: s.short_name, book_title: s.book_title,
               book_pages: s.book_pages, color1: s.color1, color2: s.color2 };
    });
    var sess = D.sessions.filter(function (s) { return s.group_id === p.group; })
      .sort(function (a, b) { return a.day_no - b.day_no; })
      .map(function (s) {
        var o = {};
        for (var k in s) o[k] = s[k];
        o.questions = isOpen(s) ? questionsOf(s.id).sort(function (a, b) { return a.position - b.position; }) : [];
        return o;
      });
    return { id: g.id, name: g.name, subjects: subs, sessions: sess };
  }

  /* ------------------------------------------------------------- المتدربة */
  function demoName(group) {
    var t = (D.trainees && D.trainees[group]) || [];
    return t[0] || 'متدربة';
  }
  function progress() {
    var g = (window.QUIZORA_GROUP || 'G1');
    var name = demoName(g);
    var atts = D.attempts.filter(function (a) { return a.trainee_name === name; }).map(function (a) {
      return { id: a.id, session_id: a.session_id, score: a.score, total: a.total,
               duration_seconds: a.duration_seconds, submitted_at: a.submitted_at, timed_out: a.timed_out };
    });
    var marks = D.marks.map(function (m) { return { session_id: m.session_id, marked_at: m.marked_at }; });
    return { attempts: atts, marks: marks };
  }
  /* نفس قواعد التقدير في assets/logic.js وأنواع الأسئلة الستة */
  function normText(v) {
    var t = String(v === null || v === undefined ? '' : v);
    t = t.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
    t = t.replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627');
    t = t.replace(/\u0649/g, '\u064A').replace(/\u0626/g, '\u064A').replace(/\u0624/g, '\u0648').replace(/\u0629/g, '\u0647');
    t = t.replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); });
    return t.replace(/\s+/g, ' ').replace(/^ | $/g, '').toLowerCase();
  }
  function jparse(t, d) { try { return JSON.parse(t); } catch (e) { return d; } }
  function qCorrect(q, a) {
    var t = q.question_type || 'single';
    if (t === 'fill') {
      var g = normText(a && a.text);
      if (!g) return false;
      var acc = String(q.answer_text || '').split('|').map(normText);
      for (var i = 0; i < acc.length; i++) if (acc[i] && acc[i] === g) return true;
      return false;
    }
    if (t === 'multi') {
      var key = jparse(q.answer_json, []);
      var got = Array.isArray(a && a.chosen) ? a.chosen.map(Number) : [];
      if (!got.length || got.length !== key.length) return false;
      var x = got.slice().sort(function (m, n) { return m - n; });
      var y = key.map(Number).sort(function (m, n) { return m - n; });
      for (var k = 0; k < x.length; k++) if (x[k] !== y[k]) return false;
      return true;
    }
    if (t === 'order') {
      var seq = jparse(q.answer_json, []);
      var cur = Array.isArray(a && a.chosen) ? a.chosen.map(Number) : [];
      if (cur.length !== seq.length) return false;
      for (var m = 0; m < cur.length; m++) if (cur[m] !== Number(seq[m])) return false;
      return true;
    }
    if (t === 'drag') {
      var d = jparse(q.answer_json, { items: [] });
      var items = d.items || [];
      var placed = Array.isArray(a && a.chosen) ? a.chosen : [];
      if (!items.length || placed.length !== items.length) return false;
      for (var j = 0; j < items.length; j++) if (Number(placed[j]) !== Number(items[j].g)) return false;
      return true;
    }
    return a && a.chosen !== null && a.chosen !== undefined && Number(a.chosen) === Number(q.answer_index);
  }

  function submit(p) {
    var s = sessionById(p.session);
    if (!s) return { error: 'missing fields' };
    var qs = questionsOf(p.session);
    var given = [];
    try { given = JSON.parse(p.answers || '[]'); } catch (e) { given = []; }
    var score = 0;
    given.forEach(function (a) {
      var q = null;
      for (var i = 0; i < qs.length; i++) if (String(qs[i].id) === String(a.question_id)) q = qs[i];
      if (q && qCorrect(q, a)) score++;
    });
    var at = new Date();
    var id = 'att-live-' + nextId();
    var name = (p.name || '').trim() || 'متدرب';
    D.attempts.push({ id: id, group_id: p.group || s.group_id, session_id: s.id, trainee_name: name,
      device_id: p.device || 'preview', score: score, total: qs.length,
      duration_seconds: Number(p.seconds) || 0,
      submitted_at: at.getFullYear() + '-' + ('0' + (at.getMonth() + 1)).slice(-2) + '-' + ('0' + at.getDate()).slice(-2) +
        'T' + ('0' + at.getHours()).slice(-2) + ':' + ('0' + at.getMinutes()).slice(-2) + ':' + ('0' + at.getSeconds()).slice(-2),
      timed_out: p.timedout === '1' ? 1 : 0 });
    save();
    return { id: id, score: score, total: qs.length, at: at.toISOString(), seconds: Number(p.seconds) || 0 };
  }
  function markMaterial(p) {
    if (!D.marks.some(function (m) { return String(m.session_id) === String(p.session); })) {
      D.marks.push({ session_id: Number(p.session), marked_at: new Date().toISOString(), device_id: 'preview' });
      save();
    }
    return { ok: true };
  }
  function codeEnter(p) {
    var code = String(p.code || '').toUpperCase().trim();
    var c = D.trainee_codes.filter(function (x) { return x.code === code; })[0];
    if (!c) return { error: 'code not found' };
    if (!Number(c.is_active)) return { error: 'code inactive' };
    return { code: c.code, group_id: c.group_id, session_id: c.session_id,
             full_name: c.full_name, job_title: c.job_title, department: c.department };
  }
  function myLeaves(p) {
    var mine = D.leaves.filter(function (l) { return l.group_id === p.group && l.code && l.code === p.code; });
    var grp = D.leaves.filter(function (l) { return l.group_id === p.group && !l.code; });
    var strip = function (l) { return { id: l.id, from_date: l.from_date, to_date: l.to_date, kind: l.kind, note: l.note }; };
    return { mine: mine.map(strip), group: grp.map(strip) };
  }
  function myAttendance(p) {
    return D.attendance.filter(function (a) { return a.group_id === p.group && a.code === p.code; })
      .map(function (a) {
        var s = sessionById(a.session_id) || {};
        return { session_id: a.session_id, status: a.status, note: a.note, recorded_at: a.recorded_at,
                 day_no: s.day_no, session_date: s.session_date, subject_id: s.subject_id, title: s.title };
      });
  }
  function settings() { return { timer_enabled: !!D.settings.timer_enabled, portal_note: D.settings.portal_note || '' }; }

  /* ------------------------------------------------------------------ المدرب */
  function loggedIn() {
    try { return sessionStorage.getItem(LOGIN_KEY) !== '0'; } catch (e) { return true; }
  }
  function login() {
    try { sessionStorage.setItem(LOGIN_KEY, '1'); } catch (e) {}
    return { email: 'instructor' };
  }
  function whoami() { return loggedIn() ? { email: 'instructor' } : null; }
  function trainersList() {
    return D.instructors.map(function (t) {
      var o = {};
      for (var k in t) o[k] = t[k];
      o.sessions_count = D.sessions.filter(function (s) { return s.instructor === t.full_name; }).length;
      return o;
    });
  }
  function trainerSave(p) {
    var name = String(p.full_name || '').trim();
    if (p.trainer_id) {
      var t = D.instructors.filter(function (x) { return String(x.id) === String(p.trainer_id); })[0];
      if (!t) return { error: 'trainer not found' };
      if (name) {
        D.sessions.forEach(function (s) { if (s.instructor === t.full_name) s.instructor = name; });
        t.full_name = name;
      }
      if (p.code) t.code = p.code;
      if (p.phone) t.phone = p.phone;
      if (p.email) t.email = p.email;
      if (p.is_active !== undefined && p.is_active !== '') t.is_active = Number(p.is_active);
      save();
      return { id: t.id };
    }
    var id = Math.max.apply(null, D.instructors.map(function (x) { return x.id; }).concat([1000])) + 1;
    D.instructors.push({ id: id, code: p.code || ('TR-' + id), full_name: name,
      email: p.email || ('trainer' + id + '@quizora.local'), phone: p.phone || '',
      is_active: p.is_active === undefined ? 1 : Number(p.is_active), emp_id: null,
      added_at: new Date().toISOString().slice(0, 19).replace('T', ' '), sessions_count: 0 });
    save();
    return { id: id };
  }
  function subjectsList() {
    return D.subjects.map(function (s) {
      var o = {};
      for (var k in s) o[k] = s[k];
      o.sessions_count = D.sessions.filter(function (x) { return x.subject_id === s.id; }).length;
      o.questions_count = D.questions.filter(function (q) {
        var ss = sessionById(q.session_id);
        return ss && ss.subject_id === s.id;
      }).length;
      return o;
    });
  }
  function subjectSave(p) {
    var id = String(p.subject_id || '').trim().toUpperCase();
    if (!id || !p.subject_name) return { error: 'missing id or name' };
    var s = subjectById(id);
    if (s) {
      s.name = p.subject_name;
      if (p.subject_short) s.short_name = p.subject_short;
      if (p.book_title) s.book_title = p.book_title;
      if (p.book_pages !== undefined && p.book_pages !== '') s.book_pages = Number(p.book_pages);
    } else {
      D.subjects.push({ id: id, name: p.subject_name, short_name: p.subject_short || p.subject_name,
        book_title: p.book_title || '', book_pages: Number(p.book_pages) || 0,
        color1: '#1d3f83', color2: '#416bbf' });
    }
    save();
    return { ok: true };
  }
  function trainerSubjectsSave(p) {
    var tid = Number(p.trainer_id);
    if (!D.instructors.some(function (x) { return x.id === tid; })) return { error: 'instructor not found' };
    D.instructor_subjects = D.instructor_subjects.filter(function (x) { return x.instructor_id !== tid; });
    String(p.subjects || '').split(',').forEach(function (s) {
      s = s.trim();
      if (s) D.instructor_subjects.push({ instructor_id: tid, subject_id: s });
    });
    save();
    return { ok: true };
  }
  function manageSessions(p) {
    return D.sessions.filter(function (s) { return s.group_id === p.group; })
      .sort(function (a, b) { return a.day_no - b.day_no; })
      .map(function (s) {
        var o = {};
        for (var k in s) o[k] = s[k];
        var su = subjectById(s.subject_id);
        o.subject_name = su ? su.name : s.subject_id;
        return o;
      });
  }
  function sessionUpdate(p) {
    var s = sessionById(p.session);
    if (!s) return { error: 'invalid session' };
    var changes = [];
    function set(field, val, label) {
      if (val === undefined || val === null || val === '') return;
      if (String(s[field] === null ? '' : s[field]) === String(val)) return;
      changes.push({ field: label, old_value: String(s[field] === null ? '' : s[field]), new_value: String(val) });
      s[field] = val;
    }
    set('subject_id', p.subject, 'subject');
    set('instructor', p.instructor, 'instructor');
    set('session_date', p.date, 'date');
    if (p.pre_minutes) set('pre_test_minutes', Number(p.pre_minutes), 'pre_minutes');
    if (p.post_minutes) set('post_test_minutes', Number(p.post_minutes), 'post_minutes');
    set('material_name', p.material_name, 'material_name');
    set('material_file', p.material_file, 'material_file');
    if (changes.length) {
      D.audit.push({ session_id: s.id, changed_at: new Date().toISOString().slice(0, 19).replace('T', ' '),
        changed_by: p.by || 'instructor', changes: JSON.stringify(changes) });
    }
    save();
    return { ok: true };
  }
  function sessionAudit(p) {
    return D.audit.filter(function (a) { return String(a.session_id) === String(p.session); })
      .map(function (a) { return { changed_at: a.changed_at, changed_by: a.changed_by, changes: a.changes }; });
  }
  function codesList(p) {
    return D.trainee_codes.filter(function (c) { return String(c.session_id) === String(p.session); })
      .map(function (c) {
        return { id: c.id, code: c.code, full_name: c.full_name, job_title: c.job_title,
                 department: c.department, is_active: c.is_active, entered_at: c.entered_at };
      });
  }
  function codesGenerate(p) {
    var s = sessionById(p.session);
    if (!s) return { error: 'invalid session' };
    var n = Math.max(1, Math.min(60, Number(p.count) || 10));
    var have = D.trainee_codes.filter(function (c) { return String(c.session_id) === String(s.id); }).length;
    for (var i = 0; i < n; i++) {
      D.trainee_codes.push({ id: nextId(), session_id: s.id, group_id: s.group_id,
        code: 'Q' + s.group_id[1] + String(s.day_no).padStart(2, '0') + String(have + i + 1).padStart(2, '0'),
        full_name: '—', job_title: '', department: '', is_active: 1, entered_at: null });
    }
    save();
    return codesList({ session: s.id });
  }
  function codeUpdate(p) {
    var c = D.trainee_codes.filter(function (x) { return String(x.id) === String(p.code_id); })[0];
    if (!c) return { error: 'invalid id' };
    if (p.full_name) c.full_name = p.full_name;
    if (p.job_title !== undefined) c.job_title = p.job_title;
    if (p.department !== undefined) c.department = p.department;
    if (p.active !== undefined && p.active !== '') c.is_active = Number(p.active);
    save();
    return { ok: true };
  }
  function codesExport(p) {
    return D.trainee_codes.filter(function (c) { return c.group_id === p.group; }).map(function (c) {
      var s = sessionById(c.session_id) || {};
      return { code: c.code, full_name: c.full_name, job_title: c.job_title, department: c.department,
               state: Number(c.is_active) ? 'مفعل' : 'موقوف', entered_at: c.entered_at || '',
               day_no: s.day_no, session_date: s.session_date, subject_id: s.subject_id };
    });
  }
  function attendanceList(p) {
    var rows = [];
    D.trainee_codes.filter(function (c) { return String(c.session_id) === String(p.session); })
      .forEach(function (c) {
        var s = sessionById(c.session_id) || {};
        var a = D.attendance.filter(function (x) { return String(x.session_id) === String(c.session_id) && x.code === c.code; })[0];
        rows.push({ session_id: c.session_id, code: c.code, trainee_name: (a && a.trainee_name) || c.full_name,
          status: a ? a.status : null, note: a ? a.note : null, recorded_at: a ? a.recorded_at : null,
          day_no: s.day_no, session_date: s.session_date, title: s.title });
      });
    return rows;
  }
  function attendanceSave(p) {
    if (!p.session || !p.code) return { error: 'missing session or code' };
    var s = sessionById(p.session);
    var a = D.attendance.filter(function (x) { return String(x.session_id) === String(p.session) && x.code === String(p.code).toUpperCase(); })[0];
    var nm = p.full_name || ((D.trainee_codes.filter(function (c) { return c.code === p.code; })[0] || {}).full_name);
    if (a) { a.status = p.status; a.note = p.att_note || null; a.recorded_at = new Date().toISOString().slice(0, 19).replace('T', ' '); }
    else D.attendance.push({ session_id: Number(p.session), code: String(p.code).toUpperCase(), trainee_name: nm,
      status: p.status, note: p.att_note || null, recorded_at: new Date().toISOString().slice(0, 19).replace('T', ' '),
      group_id: s ? s.group_id : '', day_no: s ? s.day_no : null, session_date: s ? s.session_date : null, title: s ? s.title : null });
    save();
    return { ok: true };
  }
  function leavesList(p) {
    return D.leaves.filter(function (l) { return l.group_id === p.group; });
  }
  function leaveSave(p) {
    if (!p.name && !p.leave_id) return { error: 'missing name' };
    if (!p.from_date || !p.to_date) return { error: 'missing dates' };
    D.leaves.push({ id: nextId(), group_id: p.group, code: null, trainee_name: p.name || null,
      from_date: p.from_date, to_date: p.to_date, kind: p.kind || '', note: p.note || '' });
    save();
    return { ok: true };
  }
  function leaveDelete(p) {
    D.leaves = D.leaves.filter(function (l) { return String(l.id) !== String(p.leave_id); });
    save();
    return { ok: true };
  }

  /* -------------------------------------------------- إحصائية التطوير والامتحانات */
  function lastAttempt(name, group, phase) {
    var list = D.attempts.filter(function (a) {
      if (a.group_id !== group || a.trainee_name !== name) return false;
      var s = sessionById(a.session_id);
      return s && s.phase === phase;
    }).sort(function (a, b) { return String(a.submitted_at) < String(b.submitted_at) ? 1 : -1; });
    return list[0] || null;
  }
  function tries(name, group, phase) {
    return D.attempts.filter(function (a) {
      if (a.group_id !== group || a.trainee_name !== name) return false;
      var s = sessionById(a.session_id);
      return s && s.phase === phase;
    }).length;
  }
  function devStats(p) {
    var trainees = [], rows = [];
    D.groups.forEach(function (g) {
      if (p.group && g.id !== p.group) return;
      var names = (D.trainees && D.trainees[g.id]) || [];
      names.forEach(function (nm) {
        var pre = lastAttempt(nm, g.id, 'pre'), post = lastAttempt(nm, g.id, 'post');
        var preP = pre ? pct(pre.score, pre.total) : null, postP = post ? pct(post.score, post.total) : null;
        rows.push({ group_id: g.id, trainee_name: nm,
          pre_pct: preP, pre_score: pre ? pre.score : null, pre_total: pre ? pre.total : null, pre_at: pre ? pre.submitted_at : null,
          post_pct: postP, post_score: post ? post.score : null, post_total: post ? post.total : null, post_at: post ? post.submitted_at : null,
          diff: (preP !== null && postP !== null) ? Math.round((postP - preP) * 10) / 10 : null,
          pre_tries: tries(nm, g.id, 'pre'), post_tries: tries(nm, g.id, 'post') });
      });
      var mine = rows.filter(function (r) { return r.group_id === g.id; });
      var withPre = mine.filter(function (r) { return r.pre_pct !== null; });
      var withPost = mine.filter(function (r) { return r.post_pct !== null; });
      var paired = mine.filter(function (r) { return r.pre_pct !== null && r.post_pct !== null; });
      var av = function (arr) { return arr.length ? Math.round((arr.reduce(function (a, b) { return a + b; }, 0) / arr.length) * 10) / 10 : null; };
      trainees = trainees.concat(mine);
      D._groups = D._groups || {};
      D._groups[g.id] = {
        group_id: g.id, group_name: g.name,
        has_pre: D.sessions.some(function (s) { return s.group_id === g.id && s.phase === 'pre'; }) ? 1 : 0,
        has_post: D.sessions.some(function (s) { return s.group_id === g.id && s.phase === 'post'; }) ? 1 : 0,
        with_pre: withPre.length, with_post: withPost.length, paired: paired.length,
        pre_avg: av(withPre.map(function (r) { return r.pre_pct; })),
        post_avg: av(withPost.map(function (r) { return r.post_pct; })),
        diff_avg: paired.length ? Math.round((av(paired.map(function (r) { return r.post_pct - r.pre_pct; }))) * 10) / 10 : null,
        improved: paired.filter(function (r) { return r.post_pct > r.pre_pct; }).length,
        same_score: paired.filter(function (r) { return r.post_pct === r.pre_pct; }).length,
        declined: paired.filter(function (r) { return r.post_pct < r.pre_pct; }).length
      };
    });
    var groups = Object.keys(D._groups || {}).map(function (k) { return D._groups[k]; })
      .filter(function (g) { return !p.group || g.group_id === p.group; });
    return { meta: { generated_at: new Date().toISOString().slice(0, 16).replace('T', ' '), group_filter: p.group || null,
             trainees: trainees.length, paired: trainees.filter(function (t) { return t.pre_pct !== null && t.post_pct !== null; }).length },
             trainees: trainees, groups: groups };
  }
  function examSessions(p) {
    var action = String(p.exam_action || 'list').toLowerCase();
    if (action === 'list') {
      return D.sessions.filter(function (s) {
        return (s.phase === 'pre' || s.phase === 'post') && (!p.group || s.group_id === p.group);
      }).sort(function (a, b) {
        if (a.group_id !== b.group_id) return a.group_id < b.group_id ? -1 : 1;
        return (a.phase === 'pre' ? 0 : 1) - (b.phase === 'pre' ? 0 : 1);
      }).map(function (s) {
        var gs = D.sessions.filter(function (x) { return x.group_id === s.group_id && x.phase === 'session'; });
        var dates = gs.map(function (x) { return x.session_date; }).sort();
        return { id: s.id, group_id: s.group_id, phase: s.phase, session_date: s.session_date,
          minutes: s.phase === 'pre' ? s.pre_test_minutes : s.post_test_minutes,
          attempts: D.attempts.filter(function (a) { return String(a.session_id) === String(s.id); }).length,
          first_session: dates[0] || null, last_session: dates[dates.length - 1] || null };
      });
    }
    if (action === 'delete') {
      var before = D.sessions.length;
      D.sessions = D.sessions.filter(function (s) {
        return !(String(s.id) === String(p.exam_id) && (s.phase === 'pre' || s.phase === 'post'));
      });
      save();
      return { ok: true, deleted: D.sessions.length < before };
    }
    if (!p.group || (p.phase !== 'pre' && p.phase !== 'post')) return { error: 'missing group or phase' };
    var have = D.sessions.filter(function (s) { return s.group_id === p.group && s.phase === p.phase; })[0];
    if (have) return { ok: true, exists: true, id: have.id };
    var gs2 = D.sessions.filter(function (s) { return s.group_id === p.group && s.phase === 'session'; });
    if (!gs2.length) return { error: 'no sessions in group' };
    var dates2 = gs2.map(function (s) { return s.session_date; }).sort();
    var d = p.exam_date;
    if (!d) {
      var base = new Date(p.phase === 'pre' ? dates2[0] : dates2[dates2.length - 1]);
      base.setDate(base.getDate() + (p.phase === 'pre' ? -1 : 1));
      d = base.toISOString().slice(0, 10);
    }
    var mins = Math.max(1, Math.min(300, Number(p.exam_minutes) || 20));
    var id = Math.max.apply(null, D.sessions.map(function (s) { return s.id; })) + 1;
    D.sessions.push({ id: id, group_id: p.group, day_no: p.phase === 'pre' ? 900 : 901, session_date: d,
      weekday: null, start_time: '09:00', end_time: '10:00', subject_id: gs2[0].subject_id,
      instructor: gs2[0].instructor, title: p.phase === 'pre' ? 'اختبار قبل التدريب' : 'اختبار بعد التدريب',
      summary: null, topics_json: '[]', page_from: null, page_to: null, pdf_path: null, pdf_page: null,
      material_available: 0, test_minutes: mins, has_test: 1, phase: p.phase,
      pre_test_minutes: p.phase === 'pre' ? mins : 10, post_test_minutes: p.phase === 'post' ? mins : 10,
      material_file: null, material_size: null, timer_enabled: 1, open_override: 1 });
    save();
    return { ok: true, exists: false, id: id, phase: p.phase, date: d, minutes: mins };
  }

  /* -------------------------------------------------------------- إدارة المواهب */
  function catalogue() {
    return {
      groups: D.groups,
      subjects: D.subjects,
      sessions: D.sessions.map(function (s) {
        return { id: s.id, group_id: s.group_id, day_no: s.day_no, session_date: s.session_date,
                 subject_id: s.subject_id, instructor: s.instructor, title: s.title,
                 open_override: s.open_override, timer_enabled: s.timer_enabled, page_from: s.page_from };
      })
    };
  }
  function instructorAttempts(p) {
    return { attempts: D.attempts.filter(function (a) {
      if (p.group && a.group_id !== p.group) return false;
      if (p.session && String(a.session_id) !== String(p.session)) return false;
      return true;
    }).sort(function (a, b) { return String(a.submitted_at) < String(b.submitted_at) ? 1 : -1; })
      .map(function (a) {
        return { id: a.id, trainee_name: a.trainee_name, group_id: a.group_id, session_id: a.session_id,
                 score: a.score, total: a.total, duration_seconds: a.duration_seconds,
                 submitted_at: a.submitted_at, timed_out: a.timed_out };
      }) };
  }
  function control(p) {
    var s = sessionById(p.session);
    if (!s) return { error: 'invalid session' };
    if (p.open !== undefined && p.open !== '') s.open_override = (p.open === 'auto' ? null : Number(p.open));
    if (p.timer !== undefined && p.timer !== '') s.timer_enabled = Number(p.timer);
    save();
    return { id: s.id, open_override: s.open_override, timer_enabled: s.timer_enabled };
  }
  function deleteAttempt(p) {
    D.attempts = D.attempts.filter(function (a) { return String(a.id) !== String(p.id); });
    save();
    return { ok: true };
  }

  /* ------------------------------------------------------------------ التوجيه */
  var ACTIONS = {
    bootstrap: bootstrap, settings: settings, progress: progress, submit: submit,
    material: markMaterial, code_enter: codeEnter, myleaves: myLeaves, myattendance: myAttendance,
    login: login, logout: function () { try { sessionStorage.setItem(LOGIN_KEY, '0'); } catch (e) {} return { ok: true }; },
    whoami: whoami,
    trainers_list: trainersList, trainer_save: trainerSave,
    subjects_list: subjectsList, subject_save: subjectSave,
    trainer_subjects_list: function () { return D.instructor_subjects; },
    trainer_subjects_save: trainerSubjectsSave,
    manage_sessions: manageSessions, session_update: sessionUpdate, session_audit: sessionAudit,
    session_material: function (p) { var s = sessionById(p.session) || {}; return { material_file: s.material_file, material_name: s.material_name, pdf_path: s.pdf_path, material_size: s.material_size }; },
    codes_list: codesList, codes_generate: codesGenerate, code_update: codeUpdate, codes_export: codesExport,
    attendance_list: attendanceList, attendance_save: attendanceSave,
    leaves_list: leavesList, leave_save: leaveSave, leave_delete: leaveDelete,
    pdf_files: function () { return ['email.pdf', 'excel.pdf', 'powerpoint.pdf', 'windows.pdf', 'word.pdf']; },
    catalogue: catalogue, instructor_attempts: instructorAttempts, control: control, delete_attempt: deleteAttempt,
    devstats: devStats, exam_sessions: examSessions,
    diag: function () { return { ok: true, note: 'نسخة معاينة: البيانات تجريبية، مفيش قاعدة بيانات.' }; },
    questions_export: function () {
      return D.questions.map(function (q) {
        var s = sessionById(q.session_id) || {};
        return { id: q.id, group_id: s.group_id, day_no: s.day_no, subject: s.subject_id,
                 position: q.position, body: q.body, choices_json: q.choices_json,
                 answer_index: q.answer_index, page_label: q.page_label, note: q.note,
                 question_type: q.question_type || 'single',
                 answer_text: q.answer_text || null, answer_json: q.answer_json || null };
      });
    }
  };

  var NEED_LOGIN = ['catalogue', 'instructor_attempts', 'control', 'delete_attempt', 'devstats', 'exam_sessions',
    'session_update', 'session_audit', 'codes_generate', 'codes_list', 'code_update', 'codes_export',
    'session_material', 'pdf_files', 'manage_sessions', 'questions_export', 'leaves_list', 'leave_save',
    'leave_delete', 'trainers_list', 'trainer_save', 'subjects_list', 'subject_save',
    'trainer_subjects_list', 'trainer_subjects_save', 'attendance_list', 'attendance_save', 'diag'];

  function params(url, init) {
    var p = {};
    var q = String(url).split('?')[1] || '';
    if (q) new URLSearchParams(q).forEach(function (v, k) { p[k] = v; });
    var body = init && init.body;
    if (body) {
      try {
        if (typeof body === 'string') new URLSearchParams(body).forEach(function (v, k) { p[k] = v; });
        else if (body.forEach) body.forEach(function (v, k) { p[k] = v; });
      } catch (e) {}
    }
    return p;
  }

  function json(obj) {
    return new Response(JSON.stringify(obj), {
      status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  var realFetch = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = function (input, init) {
    var url = (typeof input === 'string') ? input : ((input && input.url) || '');
    if (url.indexOf('api.asp') >= 0) {
      var p = params(url, init);
      var a = String(p.a || '').toLowerCase();
      if (!a) return Promise.resolve(json({ error: 'missing action' }));
      if (NEED_LOGIN.indexOf(a) >= 0 && !loggedIn()) return Promise.resolve(json({ error: 'unauthorized' }));
      var fn = ACTIONS[a];
      if (!fn) return Promise.resolve(json({ error: 'unknown action' }));
      var out;
      try { out = fn(p); } catch (e) { out = { error: 'preview mock error: ' + (e && e.message) }; }
      return Promise.resolve(json(out));
    }
    if (url.indexOf('upload.asp') >= 0) {
      return Promise.resolve(json({ error: 'رفع الملفات من الشاشة مش متاح في نسخة المعاينة' }));
    }
    /* فهرس الكتب (البحث والتلخيص) في مجلد المعاينة، وملفات الكتب نفسها من الموقع الأصلي */
    var m = String(url).match(/^(.*?)\/pdf\/index\/([^\/?#]+\.json)(\?.*)?$/);
    if (m && m[1].indexOf('/preview') < 0) {
      return realFetch(m[1] + '/preview/pdf/index/' + m[2] + (m[3] || ''));
    }
    return realFetch ? realFetch(input, init) : Promise.reject(new Error('no fetch'));
  };

  /* ------------------------------------------------------------------ المعاينة */
  function scriptBase() {
    try {
      var s = document.currentScript && document.currentScript.src;
      if (s) return s.replace(/mock-api\.js(\?.*)?$/, '');
    } catch (e) {}
    return 'assets/';
  }
  var BASE = scriptBase();
  var ROOT = BASE.replace(/assets\/?$/, '');

  function prefilled() {
    var m = location.pathname.match(/\/g(\d)\//i);
    var g = m ? ('G' + m[1]) : 'G1';
    var names = (D.trainees && D.trainees[g]) || [];
    var name = names[0];
    if (!name) return;
    var c = D.trainee_codes.filter(function (x) { return x.group_id === g && x.full_name === name; })[0];
    if (!c) return;
    var cur = null;
    try { cur = JSON.parse(localStorage.getItem('quizora-code-v1') || 'null'); } catch (e) {}
    if (!cur || cur.group_id !== g) {
      try {
        localStorage.setItem('quizora-code-v1', JSON.stringify({ code: c.code, group_id: g,
          session_id: c.session_id, full_name: name, job_title: c.job_title, department: c.department }));
      } catch (e) {}
    }
    try { sessionStorage.setItem('quizora-unlocked', '1'); } catch (e) {}
  }
  prefilled();

  /* روابط الكتب: الملفات نفسها موجودة في الموقع الأصلي، فجذر التطبيق يبقى فوق preview */
  function setBaseUrl() {
    var cfg = window.QUIZORA_CONFIG || {};
    if (!cfg.baseUrl) {
      var live = ROOT.replace(/preview\/$/, '');
      cfg.baseUrl = live || '/';
      window.QUIZORA_CONFIG = cfg;
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setBaseUrl);
  else setBaseUrl();

  function banner() {
    var a = document.createElement('a');
    a.href = ROOT + 'index.html';
    a.setAttribute('style', 'position:fixed;left:12px;bottom:12px;z-index:99998;background:#13315c;color:#fff;' +
      'font:600 11.5px/1 "Noto Sans Arabic",system-ui,sans-serif;padding:8px 12px;border-radius:999px;' +
      'text-decoration:none;box-shadow:0 6px 18px rgba(15,23,42,.28);opacity:.92');
    a.textContent = 'معاينة · البيانات من قاعدة البيانات';
    a.title = 'الرجوع لصفحة المعاينة';
    document.body.appendChild(a);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', banner);
  else banner();
})();
