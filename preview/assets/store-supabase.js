/* ============================================================================
   مواهب — وصلة قاعدة البيانات عبر Supabase (PostgREST + Auth)
   لا تستخدم أي مكتبة خارجية: fetch فقط. الأمان كله في سياسات RLS.
   ============================================================================ */
(function (root) {
  'use strict';

  var META = {
    portal: 'مواهب',
    program: 'البرنامج التأهيلي المكثف لمهارات الحاسب الآلي وإدارة الأعمال المكتبية',
    course: 'حزمة مهارات الحاسب المكتبي 2019',
    testMinutes: 10,
    questionsPerTest: 10,
    unlockRule: 'date'
  };

  var SESSION_COLS = [
    'id', 'group_id', 'day_no', 'phase', 'session_date', 'weekday', 'start_time', 'end_time',
    'subject_id', 'instructor', 'title', 'summary', 'topics_json', 'page_from', 'page_to',
    'pdf_path', 'pdf_page', 'material_available', 'material_file', 'material_name', 'material_size', 'test_minutes', 'timer_enabled', 'open_override',
    'questions(id,position,body,choices_json,items_json,question_type:qtype,page_label)'
  ].join(',');

  var TOKEN_KEY = 'quizora-instructor-token';
  var EMAIL_KEY = 'quizora-instructor-email';

  function store(cfg, group) {
    var S = root.QUIZORA_STORE;
    var base = String(cfg.supabaseUrl || '').replace(/\/+$/, '');
    var anon = String(cfg.supabaseAnonKey || '');
    var device = S.deviceId();

    function needConfig() {
      if (!base || !anon) {
        throw new Error('بيانات قاعدة البيانات غير مضبوطة: افتح assets/config.js وأضف supabaseUrl و supabaseAnonKey.');
      }
    }
    function token() { try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
    function setSession(tok, email) {
      try {
        if (tok) { sessionStorage.setItem(TOKEN_KEY, tok); sessionStorage.setItem(EMAIL_KEY, email || ''); }
        else { sessionStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(EMAIL_KEY); }
      } catch (e) {}
    }
    function headers(extra) {
      var h = {
        'apikey': anon,
        'Authorization': 'Bearer ' + (token() || anon),
        'x-device-id': device,
        'Accept': 'application/json'
      };
      if (extra) for (var k in extra) h[k] = extra[k];
      return h;
    }
    function get(path) {
      needConfig();
      return S.jsonFetch(base + '/rest/v1/' + path, { headers: headers() }).catch(wrap401);
    }
    function send(method, path, body, prefer) {
      needConfig();
      var h = headers({ 'Content-Type': 'application/json' });
      if (prefer) h['Prefer'] = prefer;
      return S.jsonFetch(base + '/rest/v1/' + path, {
        method: method, headers: h, body: body === undefined ? undefined : JSON.stringify(body)
      }).catch(wrap401);
    }
    function wrap401(err) {
      if (err && err.status === 401) {
        setSession('', '');
        throw new Error('انتهت جلسة الدخول. سجّل الدخول من جديد.');
      }
      throw err;
    }
    function enc(v) { return encodeURIComponent(v); }

    return {
      mode: 'supabase',
      deviceId: device,
      meta: META,

      /* ---------------- المتدرب ---------------- */
      bootstrap: function () {
        return Promise.all([
          get('groups?select=id,name&id=eq.' + enc(group)),
          get('subjects?select=id,name,short_name,book_title,book_pages,color1,color2'),
          get('sessions?select=' + SESSION_COLS + '&group_id=eq.' + enc(group) + '&cancelled_at=is.null&order=day_no.asc')
        ]).then(function (res) {
          var g = (res[0] || [])[0];
          if (!g) throw new Error('المجموعة ' + group + ' غير موجودة في قاعدة البيانات.');
          var course = S.mapCourse(g, res[1], res[2], META);
          return send('POST', 'rpc/qz_group_instructors', { p_group: group }).then(function (names) {
            if (names && typeof names === 'string') course.meta.instructors = names;
            return course;
          }).catch(function () { return course; });
        });
      },

      settings: function () {
        return get('settings?select=timer_enabled,portal_note&id=eq.1').then(function (rows) {
          var r = (rows || [])[0] || {};
          return { timer: r.timer_enabled !== false, note: r.portal_note || '' };
        });
      },

      /* حالة المتدرب مربوطة بالكود (والاسم المقفول عليه) لا بالمتصفح:
         qz_trainee_history ترجع محاولات صاحب الكود من أي جهاز.
         ولو الدالة لسه مش متنزلة في القاعدة، نرجع لقراءة الجهاز ونفلتر بالاسم
         المقفول على الكود، فلا تتداخل محاولات متدربين على نفس الجهاز. */
      progress: function () {
        var t = S.trainee() || null;
        var code = S.traineeCode();
        var mine = (t && t.full_name) ? String(t.full_name).replace(/\s+/g, ' ').trim().toLowerCase() : '';
        function legacy() {
          return Promise.all([
            get('attempts?select=id,session_id,score,total,duration_seconds,submitted_at,timed_out&order=submitted_at.asc'),
            get('material_marks?select=session_id,marked_at')
          ]).then(function (res) {
            var rows = (res[0] || []).filter(function (a) {
              if (!mine) return true;
              return String(a.trainee_name || '').replace(/\s+/g, ' ').trim().toLowerCase() === mine;
            });
            return S.mapState(rows, res[1]);
          });
        }
        if (!code) return legacy();
        return send('POST', 'rpc/qz_trainee_history', { p_code: code }).then(function (r) {
          var row = Array.isArray(r) ? r[0] : r;
          if (!row || !row.ok) return legacy();
          window.QZ_CODE_KEYED = true;
          return S.mapState(row.attempts || [], row.marks || []);
        }).catch(function () { return legacy(); });
      },

      /* التسليم بقى عن طريق دالة في القاعدة: الكود هو اللي يحدد الاسم والجلسة،
         ومفيش إدخال مباشر على جدول المحاولات من المتصفح. */
      /* سحب أسئلة الاختبار: دالة قاعدة البيانات ترجع أسئلة مفعّلة فقط،
         عشوائية لكل محاولة، وبدون أي عمود إجابة. */
      drawQuestions: function (sessionId, count) {
        var code = null;
        try { if (S.traineeCode) code = S.traineeCode(); } catch (e) {}
        return send('POST', 'rpc/qz_draw_questions', {
          p_session: Number(sessionId),
          p_count: count || null,
          p_code: code || null
        }).then(function (rows) { return S.mapQuestions(rows || []); });
      },

      submitAttempt: function (p) {
        var code = null;
        try { if (S.traineeCode) code = S.traineeCode(); } catch (e) {}
        var body = {
          p_code: code,
          p_session: p.sessionId,
          p_name: (p.name || '').trim() || null,
          p_answers: p.answers || [],
          p_seconds: p.seconds || 0,
          p_timed_out: !!p.timedOut,
          p_started_at: p.startedAt || new Date().toISOString(),
          p_device: device
        };
        return send('POST', 'rpc/qz_attempt_submit', body).then(function (rows) {
          var r = Array.isArray(rows) ? rows[0] : rows;
          if (!r || r.ok === false) throw new Error((r && r.reason) || 'لم يصل تأكيد الحفظ من قاعدة البيانات.');
          return { id: r.id, score: r.score, total: r.total, at: r.at, seconds: r.seconds };
        });
      },

      /* الإجابة الصحيحة تُطلب لسؤال واحد عند الكشف فقط، مش بتنزل مع قائمة الأسئلة. */
      revealAnswer: function (questionId) {
        var body = { p_question_id: questionId };
        try { if (S.traineeCode) body.p_code = S.traineeCode(); } catch (e) {}
        try { if (S.traineeName) body.p_name = S.traineeName(); } catch (e) {}
        /* الإجابة بتتحفظ في المسودة قبل الكشف؛ لو الحفظ لسه ما وصلش نعيد المحاولة
           بدل ما نرجع «لم يجب» غلط. */
        function attempt(n) {
          return send('POST', 'rpc/qz_answer_check', body)
            .catch(function () { return send('POST', 'rpc/qz_reveal_answer', body); })
            .then(function (rows) {
              var r = Array.isArray(rows) ? rows[0] : rows;
              if (r && r.ok === false && r.reason === 'not answered yet' && n > 0) {
                return new Promise(function (res) { setTimeout(res, 700); }).then(function () { return attempt(n - 1); });
              }
              if (!r || r.ok === false) return null;
              return {
                answer: (r.answer_json === null || r.answer_json === undefined) ? r.answer_index : r.answer_json,
                correct: (typeof r.correct === 'boolean') ? r.correct : null,
                note: r.note || null
              };
            });
        }
        return attempt(3);
      },

      /* ---------- الحضور (الإدارة) ---------- */
      attendanceSession: function (sessionId) {
        return send('POST', 'rpc/qz_attendance_session', { p_session: Number(sessionId) })
          .then(function (r) { return Array.isArray(r) ? r[0] : r; });
      },
      attendanceSet: function (sessionId, code, status, note) {
        return send('POST', 'rpc/qz_attendance_set', {
          p_session: Number(sessionId), p_code: code, p_status: status, p_note: note || null
        }).then(function (r) {
          var x = Array.isArray(r) ? r[0] : r;
          if (!x || x.ok === false) throw new Error((x && x.reason) || 'تعذر حفظ الحضور');
          return x;
        });
      },

      /* ---------- حضور المتدرب ---------- */
      myAttendance: function () {
        var code = null;
        try { if (S.traineeCode) code = S.traineeCode(); } catch (e) {}
        if (!code) return Promise.resolve([]);
        return send('POST', 'rpc/qz_attendance_mine', { p_code: code })
          .then(function (r) {
            var x = Array.isArray(r) ? r[0] : r;
            return (x && x.ok && x.rows) ? x.rows : [];
          }).catch(function () { return []; });
      },

      /* ---------- رسائل الإدارة (بث) ---------- */
      adminBroadcast: function (opts) {
        return send('POST', 'rpc/qz_admin_broadcast', {
          p_title: (opts && opts.title) || null,
          p_body: (opts && opts.body) || '',
          p_codes: (opts && opts.codes) || null,
          p_group: (opts && opts.group) || null,
          p_all: !!(opts && opts.all)
        }).then(function (r) {
          var x = Array.isArray(r) ? r[0] : r;
          if (!x || x.ok === false) throw new Error((x && x.reason) || 'تعذر إرسال الرسالة');
          return x;
        });
      },
      cancel: function (kind, id, reason) {
        return send('POST', 'rpc/qz_cancel', { p_kind: kind, p_id: String(id), p_reason: reason || null })
          .then(function (r) { var x = Array.isArray(r) ? r[0] : r; return x || { ok: false }; })
          .catch(function () { return { ok: false }; });
      },
      uncancel: function (kind, id) {
        return send('POST', 'rpc/qz_uncancel', { p_kind: kind, p_id: String(id) })
          .then(function (r) { var x = Array.isArray(r) ? r[0] : r; return x || { ok: false }; })
          .catch(function () { return { ok: false }; });
      },
      attendanceCancel: function (code, sessionId, reason) {
        return send('POST', 'rpc/qz_attendance_cancel', { p_code: code, p_session: Number(sessionId), p_reason: reason || null })
          .then(function (r) { var x = Array.isArray(r) ? r[0] : r; return x || { ok: false }; })
          .catch(function () { return { ok: false }; });
      },
      attendanceUncancel: function (code, sessionId) {
        return send('POST', 'rpc/qz_attendance_uncancel', { p_code: code, p_session: Number(sessionId) })
          .then(function (r) { var x = Array.isArray(r) ? r[0] : r; return x || { ok: false }; })
          .catch(function () { return { ok: false }; });
      },
      rules: function () {
        return send('POST', 'rpc/qz_rules', {}).then(function (r) {
          var x = Array.isArray(r) ? r[0] : r;
          return x || null;
        }).catch(function () { return null; });
      },
      setRules: function (value) {
        return send('POST', 'rpc/qz_set_rules', { p_value: value }).then(function (r) {
          var x = Array.isArray(r) ? r[0] : r;
          return x || { ok: false };
        }).catch(function () { return { ok: false }; });
      },
      broadcastCount: function (opts) {
        var o = opts || {};
        return send('POST', 'rpc/qz_broadcast_count', {
          p_codes: o.codes || null,
          p_group: o.group || null,
          p_all: !!o.all
        }).then(function (r) {
          var x = Array.isArray(r) ? r[0] : r;
          return (typeof x === 'number') ? x : 0;
        }).catch(function () { return null; });
      },
      adminSent: function () {
        return send('POST', 'rpc/qz_admin_sent', { p_limit: 50 })
          .then(function (r) { var x = Array.isArray(r) ? r[0] : r; return (x && x.ok && x.items) ? x.items : []; })
          .catch(function () { return []; });
      },
      adminMessageRead: function (id) {
        var code = null;
        try { if (S.traineeCode) code = S.traineeCode(); } catch (e) {}
        if (!code) return Promise.resolve(null);
        return send('POST', 'rpc/qz_admin_message_read', { p_code: code, p_id: Number(id) }).catch(function () { return null; });
      },

      /* ---------- الإشعارات ---------- */
      notifications: function (opts) {
        var code = null;
        try { if (S.traineeCode) code = S.traineeCode(); } catch (e) {}
        if (opts && opts.staff) code = null;
        return send('POST', 'rpc/qz_notif_list', { p_code: code || null })
          .then(function (r) {
            var x = Array.isArray(r) ? r[0] : r;
            return (x && x.ok) ? { items: x.items || [], unread: x.unread || 0 } : { items: [], unread: 0 };
          }).catch(function () { return { items: [], unread: 0 }; });
      },
      notificationsRead: function (keys, opts) {
        var code = null;
        try { if (S.traineeCode) code = S.traineeCode(); } catch (e) {}
        if (opts && opts.staff) code = null;
        return send('POST', 'rpc/qz_notif_read', { p_code: code || null, p_keys: keys || [] })
          .catch(function () { return null; });
      },

      /* ---------- الرسائل بين المتدرب والإدارة ---------- */
      sendMessage: function (body) {
        var code = null, name = null;
        try { if (S.traineeCode) code = S.traineeCode(); } catch (e) {}
        try { if (S.traineeName) name = S.traineeName(); } catch (e) {}
        return send('POST', 'rpc/qz_message_send', { p_code: code, p_name: name, p_body: body })
          .then(function (r) {
            var x = Array.isArray(r) ? r[0] : r;
            if (!x || x.ok === false) throw new Error((x && x.reason) || 'تعذر إرسال الرسالة');
            return x;
          });
      },
      myMessages: function () {
        var code = null;
        try { if (S.traineeCode) code = S.traineeCode(); } catch (e) {}
        if (!code) return Promise.resolve([]);
        return send('POST', 'rpc/qz_messages_mine', { p_code: code })
          .then(function (r) { var x = Array.isArray(r) ? r[0] : r; return (x && x.ok && x.messages) ? x.messages : []; })
          .catch(function () { return []; });
      },
      inbox: function (limit) {
        return send('POST', 'rpc/qz_messages_inbox', { p_limit: limit || 200 })
          .then(function (r) {
            var x = Array.isArray(r) ? r[0] : r;
            return (x && x.ok) ? { messages: x.messages || [], unread: x.unread || 0 } : { messages: [], unread: 0 };
          });
      },
      replyMessage: function (id, text) {
        return send('POST', 'rpc/qz_message_reply', { p_id: Number(id), p_reply: text })
          .then(function (r) {
            var x = Array.isArray(r) ? r[0] : r;
            if (!x || x.ok === false) throw new Error((x && x.reason) || 'تعذر إرسال الرد');
            return x;
          });
      },
      markMessageRead: function (id) {
        return send('POST', 'rpc/qz_message_read', { p_id: Number(id) }).catch(function () { return null; });
      },

      /* نتائج الاختبار المجمع للمدرب (جدول مستقل، قراءة للأدوار الإدارية فقط). */
      finalResults: function () {
        return get('final_exam_attempts?select=code,trainee_name,group_id,score,total,submitted_at&order=submitted_at.desc&limit=5000')
          .then(function (rows) { return rows || []; });
      },

      /* الاختبار المجمع الشخصي: أسئلة من أخطاء المتدرب نفسه (دالة في القاعدة). */
      finalExam: function (limit) {
        var code = null;
        try { if (S.traineeCode) code = S.traineeCode(); } catch (e) {}
        return send('POST', 'rpc/qz_final_exam', { p_code: code, p_limit: limit || 20 })
          .then(function (r) { return Array.isArray(r) ? r[0] : r; });
      },
      finalExamSubmit: function (p) {
        var code = null;
        try { if (S.traineeCode) code = S.traineeCode(); } catch (e) {}
        return send('POST', 'rpc/qz_final_submit', {
          p_code: code,
          p_answers: (p && p.answers) || [],
          p_seconds: (p && p.seconds) || 0
        }).then(function (r) { return Array.isArray(r) ? r[0] : r; });
      },

      markMaterial: function (sessionId) {
        var row = { device_id: device, session_id: sessionId };
        /* عمود code يتضاف مع دالة qz_trainee_history؛ لو الدالة موجودة نربط
           علامة المادة بالكود كذلك، في أي جهاز. */
        if (window.QZ_CODE_KEYED && S.traineeCode()) row.code = S.traineeCode();
        return send('POST', 'material_marks', row,
          'return=minimal,resolution=ignore-duplicates').then(function () { return { ok: true }; });
      },

      /* ---------------- المدرب ---------------- */
      signIn: function (email, password) {
        email = /@/.test(String(email)) ? String(email).trim() : String(email).trim() + '@talents.app';
        needConfig();
        return S.jsonFetch(base + '/auth/v1/token?grant_type=password', {
          method: 'POST',
          headers: { 'apikey': anon, 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email, password: password })
        }).then(function (r) {
          if (!r || !r.access_token) throw new Error('لم يصل رمز دخول من Supabase.');
          setSession(r.access_token, (r.user && r.user.email) || email);
          return { email: (r.user && r.user.email) || email };
        }, function (e) {
          throw new Error(/invalid/i.test(e.message || '') ? 'البريد أو كلمة المرور غير صحيحة.' : (e.message || 'تعذر الدخول.'));
        });
      },
      signOut: function () { setSession('', ''); return Promise.resolve({ ok: true }); },
      currentUser: function () {
        try {
          var t = sessionStorage.getItem(TOKEN_KEY);
          var e = sessionStorage.getItem(EMAIL_KEY);
          return t ? { email: e || '' } : null;
        } catch (err) { return null; }
      },
      isSignedIn: function () { return !!token(); },

      staffScope: function () {
        return send('POST', 'rpc/qz_staff_scope', {}).then(function (rows) { return (rows || [])[0] || {}; });
      },

      catalogue: function () {
        return Promise.all([
          get('groups?select=id,name,sort_order&order=sort_order.asc'),
          get('subjects?select=id,name,short_name,book_title,book_pages,color1,color2'),
          get('sessions?select=id,group_id,day_no,session_date,subject_id,instructor,title,open_override,timer_enabled,page_from&cancelled_at=is.null&order=group_id.asc,day_no.asc')
        ]).then(function (res) { return { groups: res[0] || [], subjects: res[1] || [], sessions: res[2] || [] }; });
      },

      attempts: function (filter) {
        filter = filter || {};
        var q = 'attempts?select=id,trainee_name,code,group_id,session_id,score,total,duration_seconds,submitted_at,timed_out,cancelled_at&order=submitted_at.desc&limit=5000';
        if (filter.group) q += '&group_id=eq.' + enc(filter.group);
        if (filter.session) q += '&session_id=eq.' + enc(filter.session);
        return get(q).then(function (rows) { return rows || []; });
      },

      setControl: function (sessionId, patch) {
        var body = {};
        if (patch.openOverride !== undefined) body.open_override = patch.openOverride;
        if (patch.timerEnabled !== undefined) body.timer_enabled = !!patch.timerEnabled;
        return send('PATCH', 'sessions?id=eq.' + enc(sessionId), body, 'return=representation')
          .then(function (rows) { return (rows || [])[0] || null; });
      },

      /* محاولات إدخال الكود غير الصحيح: قراءة للمدرب المسجّل فقط. */
      codeAttempts: function (p) {
        p = p || {};
        var q = 'code_attempts?select=created_at,trainee_name,entered_code,from_group,code_group,result&order=created_at.desc&limit=200';
        if (p.group) q += '&from_group=eq.' + enc(p.group);
        return get(q);
      },

      deleteAttempt: function (id) {
        return send('POST', 'rpc/qz_delete_attempt_uuid', { p_id: id })
          .then(function () { return { ok: true }; });
      },

      /* إحصائية التطوير: تُحسب في المتصفح من sessions وattempts بنفس منطق
         usp_DevStats — آخر محاولة في مرحلة pre وآخر محاولة في مرحلة post. */
      devStats: function (p) {
        p = p || {};
        return Promise.all([
          get('sessions?select=id,group_id,phase,session_date,pre_test_minutes,post_test_minutes'),
          get('groups?select=id,name'),
          get('attempts?select=trainee_name,session_id,score,total,submitted_at')
        ]).then(function (res) {
          var sessions = res[0] || [], groups = res[1] || [], attempts = res[2] || [];
          var smap = {};
          sessions.forEach(function (s) { smap[String(s.id)] = s; });
          function inRange(a) {
            if (!p.from && !p.to) return true;
            var s = smap[String(a.session_id)] || {};
            var d = String(s.session_date || '').slice(0, 10) || String(a.submitted_at || '').slice(0, 10);
            if (!d) return false;
            if (p.from && d < p.from) return false;
            if (p.to && d > p.to) return false;
            return true;
          }
          var acts = attempts.filter(inRange);
          function pctOf(sc, tot) { return tot ? Math.round((sc / tot) * 100) : null; }
          function avgOf(arr) {
            var v = arr.filter(function (x) { return typeof x === 'number' && isFinite(x); });
            if (!v.length) return null;
            return Math.round((v.reduce(function (a, b) { return a + b; }, 0) / v.length) * 10) / 10;
          }
          var trainees = [], outGroups = [];
          groups.forEach(function (g) {
            if (p.group && g.id !== p.group) return;
            var mine = acts.filter(function (a) { var s = smap[String(a.session_id)]; return s && s.group_id === g.id; });
            var names = {};
            mine.forEach(function (a) { var n = String(a.trainee_name || '').trim(); if (n) names[n] = 1; });
            var list = [];
            Object.keys(names).sort().forEach(function (nm) {
              var own = mine.filter(function (a) { return String(a.trainee_name || '').trim() === nm; });
              function byPhase(ph) {
                return own.filter(function (a) { var s = smap[String(a.session_id)]; return s && s.phase === ph; })
                  .sort(function (a, b) { return String(a.submitted_at || '') < String(b.submitted_at || '') ? 1 : -1; });
              }
              var preList = byPhase('pre'), postList = byPhase('post');
              var pre = preList[0] || null, post = postList[0] || null;
              var preP = pre ? pctOf(pre.score, pre.total) : null, postP = post ? pctOf(post.score, post.total) : null;
              list.push({
                group_id: g.id, trainee_name: nm,
                pre_pct: preP, pre_score: pre ? pre.score : null, pre_total: pre ? pre.total : null, pre_at: pre ? pre.submitted_at : null,
                post_pct: postP, post_score: post ? post.score : null, post_total: post ? post.total : null, post_at: post ? post.submitted_at : null,
                diff: (preP !== null && postP !== null) ? Math.round((postP - preP) * 10) / 10 : null,
                pre_tries: preList.length, post_tries: postList.length
              });
            });
            var withPre = list.filter(function (r) { return r.pre_pct !== null; });
            var withPost = list.filter(function (r) { return r.post_pct !== null; });
            var paired = list.filter(function (r) { return r.pre_pct !== null && r.post_pct !== null; });
            outGroups.push({
              group_id: g.id, group_name: g.name,
              has_pre: sessions.some(function (s) { return s.group_id === g.id && s.phase === 'pre'; }) ? 1 : 0,
              has_post: sessions.some(function (s) { return s.group_id === g.id && s.phase === 'post'; }) ? 1 : 0,
              with_pre: withPre.length, with_post: withPost.length, paired: paired.length,
              pre_avg: avgOf(withPre.map(function (r) { return r.pre_pct; })),
              post_avg: avgOf(withPost.map(function (r) { return r.post_pct; })),
              diff_avg: paired.length ? Math.round(avgOf(paired.map(function (r) { return r.post_pct - r.pre_pct; })) * 10) / 10 : null,
              improved: paired.filter(function (r) { return r.post_pct > r.pre_pct; }).length,
              same_score: paired.filter(function (r) { return r.post_pct === r.pre_pct; }).length,
              declined: paired.filter(function (r) { return r.post_pct < r.pre_pct; }).length
            });
            trainees = trainees.concat(list);
          });
          return {
            meta: {
              generated_at: new Date().toISOString().slice(0, 16).replace('T', ' '),
              group_filter: p.group || null,
              trainees: trainees.length,
              paired: trainees.filter(function (t) { return t.pre_pct !== null && t.post_pct !== null; }).length
            },
            trainees: trainees, groups: outGroups
          };
        });
      },
      examSessions: function (p) {
        p = p || {};
        return Promise.all([
          get('sessions?select=id,group_id,phase,session_date,pre_test_minutes,post_test_minutes&phase=in.(pre,post)'),
          get('attempts?select=session_id')
        ]).then(function (res) {
          var sessions = res[0] || [], attempts = res[1] || [];
          return sessions.filter(function (s) { return !p.group || s.group_id === p.group; })
            .sort(function (a, b) {
              if (a.group_id !== b.group_id) return a.group_id < b.group_id ? -1 : 1;
              return (a.phase === 'pre' ? 0 : 1) - (b.phase === 'pre' ? 0 : 1);
            })
            .map(function (s) {
              var dates = sessions.filter(function (x) { return x.group_id === s.group_id && x.phase === 'session'; })
                .map(function (x) { return x.session_date; }).sort();
              return {
                id: s.id, group_id: s.group_id, phase: s.phase, session_date: s.session_date,
                minutes: s.phase === 'pre' ? s.pre_test_minutes : s.post_test_minutes,
                attempts: attempts.filter(function (a) { return String(a.session_id) === String(s.id); }).length,
                first_session: dates[0] || null, last_session: dates[dates.length - 1] || null
              };
            });
        });
      },
      createExamSession: function () {
        return Promise.reject(new Error('امتحان قبل/بعد التدريب في وضع سيرفر العمل فقط'));
      },
      deleteExamSession: function () {
        return Promise.reject(new Error('امتحان قبل/بعد التدريب في وضع سيرفر العمل فقط'));
      }
    };
  }

  root.QUIZORA_STORE_SUPABASE = store;
})(typeof window !== 'undefined' ? window : globalThis);
