/* ============================================================================
   كويزورا — وصلة قاعدة البيانات عبر Supabase (PostgREST + Auth)
   لا تستخدم أي مكتبة خارجية: fetch فقط. الأمان كله في سياسات RLS.
   ============================================================================ */
(function (root) {
  'use strict';

  var META = {
    portal: 'كويزورا',
    program: 'البرنامج التأهيلي المكثف لمهارات الحاسب الآلي وإدارة الأعمال المكتبية',
    course: 'حزمة مهارات الحاسب المكتبي 2019',
    testMinutes: 10,
    questionsPerTest: 10,
    unlockRule: 'date'
  };

  var SESSION_COLS = [
    'id', 'group_id', 'day_no', 'session_date', 'weekday', 'start_time', 'end_time',
    'subject_id', 'instructor', 'title', 'summary', 'topics_json', 'page_from', 'page_to',
    'pdf_path', 'pdf_page', 'material_available', 'test_minutes', 'timer_enabled', 'open_override',
    'questions(id,position,body,choices_json,answer_index,answer_json,accepted,question_type:qtype,page_label,note)'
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
          get('sessions?select=' + SESSION_COLS + '&group_id=eq.' + enc(group) + '&order=day_no.asc')
        ]).then(function (res) {
          var g = (res[0] || [])[0];
          if (!g) throw new Error('المجموعة ' + group + ' غير موجودة في قاعدة البيانات.');
          return S.mapCourse(g, res[1], res[2], META);
        });
      },

      settings: function () {
        return get('settings?select=timer_enabled,portal_note&id=eq.1').then(function (rows) {
          var r = (rows || [])[0] || {};
          return { timer: r.timer_enabled !== false, note: r.portal_note || '' };
        });
      },

      progress: function () {
        return Promise.all([
          get('attempts?select=id,session_id,score,total,duration_seconds,submitted_at,timed_out&order=submitted_at.asc'),
          get('material_marks?select=session_id,marked_at')
        ]).then(function (res) { return S.mapState(res[0], res[1]); });
      },

      submitAttempt: function (p) {
        var body = {
          group_id: group,
          session_id: p.sessionId,
          trainee_name: (p.name || '').trim() || 'متدرب',
          device_id: device,
          duration_seconds: p.seconds || 0,
          timed_out: !!p.timedOut,
          started_at: p.startedAt || new Date().toISOString(),
          answers: p.answers || []
        };
        return send('POST', 'attempts', body, 'return=representation').then(function (rows) {
          var r = (rows || [])[0];
          if (!r) throw new Error('لم يصل تأكيد الحفظ من قاعدة البيانات.');
          return { id: r.id, score: r.score, total: r.total, at: r.submitted_at, seconds: r.duration_seconds };
        });
      },

      markMaterial: function (sessionId) {
        return send('POST', 'material_marks',
          { device_id: device, session_id: sessionId },
          'return=minimal,resolution=ignore-duplicates').then(function () { return { ok: true }; });
      },

      /* ---------------- المدرب ---------------- */
      signIn: function (email, password) {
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

      catalogue: function () {
        return Promise.all([
          get('groups?select=id,name,sort_order&order=sort_order.asc'),
          get('subjects?select=id,name,short_name,book_title,book_pages,color1,color2'),
          get('sessions?select=id,group_id,day_no,session_date,subject_id,instructor,title,open_override,timer_enabled,page_from&order=group_id.asc,day_no.asc')
        ]).then(function (res) { return { groups: res[0] || [], subjects: res[1] || [], sessions: res[2] || [] }; });
      },

      attempts: function (filter) {
        filter = filter || {};
        var q = 'attempts?select=id,trainee_name,group_id,session_id,score,total,duration_seconds,submitted_at,timed_out&order=submitted_at.desc&limit=5000';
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

      deleteAttempt: function (id) {
        return send('DELETE', 'attempts?id=eq.' + enc(id), undefined, 'return=minimal')
          .then(function () { return { ok: true }; });
      },

      /* إحصائية التطوير وإنشاء امتحان قبل/بعد: في وضع سيرفر العمل فقط
         (الإجراءات المخزنة usp_DevStats وusp_ExamSessions). */
      devStats: function () {
        return Promise.reject(new Error('إحصائية التطوير في وضع سيرفر العمل فقط'));
      },
      examSessions: function () {
        return Promise.reject(new Error('امتحان قبل/بعد التدريب في وضع سيرفر العمل فقط'));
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
