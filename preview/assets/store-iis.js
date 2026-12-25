/* ============================================================================
   مواهب — وصلة سيرفر العمل (IIS + SQL Server) عبر ملفات ASP
   كل نداء يذهب إلى server/api.asp ويرجع نفس أشكال البيانات التي ترجعها Supabase.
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

  function store(cfg, group) {
    var S = root.QUIZORA_STORE;
    var base = String(cfg.apiBase || 'server/');
    if (base.slice(-1) !== '/') base += '/';
    var device = S.deviceId();

    function getUrl(action, params) {
      var q = ['a=' + encodeURIComponent(action), 'device=' + encodeURIComponent(device)];
      for (var k in (params || {})) {
        if (params[k] !== undefined && params[k] !== null && params[k] !== '') {
          q.push(encodeURIComponent(k) + '=' + encodeURIComponent(params[k]));
        }
      }
      return base + 'api.asp?' + q.join('&');
    }
    function post(action, fields) {
      var body = new URLSearchParams();
      body.set('a', action);
      body.set('device', device);
      for (var k in (fields || {})) {
        if (fields[k] !== undefined && fields[k] !== null) body.set(k, fields[k]);
      }
      return S.jsonFetch(base + 'api.asp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        body: body.toString(),
        credentials: 'same-origin'
      }).then(function (r) {
        if (r && r.error) throw new Error(r.error);
        return r;
      });
    }
    function get(action, params) {
      return S.jsonFetch(getUrl(action, params), { credentials: 'same-origin' }).then(function (r) {
        if (r && r.error) throw new Error(r.error);
        return r;
      });
    }

    return {
      mode: 'iis',
      deviceId: device,
      meta: META,

      /* ---------------- المتدرب ---------------- */
      bootstrap: function () {
        return get('bootstrap', { group: group }).then(function (r) {
          /* usp_Bootstrap يرجع {id, name, subjects, sessions}. mapCourse يحتاج صف
             المجموعة ككائن، فنبنيه من id وname بدل تمرير نص المعرف. */
          var g = (r && r.group && typeof r.group === 'object') ? r.group : { id: r.id, name: r.name };
          return S.mapCourse(g, r.subjects, r.sessions, META);
        });
      },
      settings: function () {
        return get('settings').then(function (r) { return { timer: r.timer_enabled !== false, note: r.portal_note || '' }; });
      },
      /* نسخة السيرفر: نفس الفكرة — الحالة بالكود. api.asp يستخدم code لو وصله،
         وإلا يرجع لسجل الجهاز (توافق مع النسخة القديمة من السيرفر). */
      progress: function () {
        var code = S.traineeCode();
        return get('progress', { code: code }).then(function (r) { return S.mapState(r.attempts, r.marks); });
      },
      /* سحب أسئلة الاختبار من server/draw.asp — نفس فكرة النسخة السحابية:
         أسئلة مفعّلة فقط، عشوائية لكل محاولة، وبدون أعمدة الإجابة. */
      drawQuestions: function (sessionId, count) {
        var q = ['session=' + encodeURIComponent(sessionId)];
        if (count) q.push('count=' + encodeURIComponent(count));
        var code = S.traineeCode();
        if (code) q.push('code=' + encodeURIComponent(code));
        q.push('device=' + encodeURIComponent(device));
        return S.jsonFetch(base + 'draw.asp?' + q.join('&'), { credentials: 'same-origin' })
          .then(function (r) {
            if (r && r.error) throw new Error(r.error);
            var rows = (r && r.questions) ? r.questions : (Array.isArray(r) ? r : []);
            return S.mapQuestions(rows);
          });
      },

      submitAttempt: function (p) {
        var answers = JSON.stringify(p.answers || []);
        return post('submit', {
          group: group,
          session: p.sessionId,
          name: (p.name || '').trim() || 'متدرب',
          seconds: p.seconds || 0,
          timedout: p.timedOut ? 1 : 0,
          started: p.startedAt || '',
          answers: answers
        }).then(function (r) {
          return { id: r.id, score: r.score, total: r.total, at: r.at, seconds: r.seconds };
        });
      },
      /* نتائج الاختبار المجمع للمدرب — من نفس الملف المستقل، ولو الصلاحية
         مش متأكدة يرجع مصفوفة فاضية (العمود يفضل فاضي بدل ما يفتح قراءة). */
      finalResults: function () {
        return S.jsonFetch(base + 'final-exam.asp?a=list', { credentials: 'same-origin' })
          .then(function (r) { return (r && r.ok && r.rows) ? r.rows : []; })
          .catch(function () { return []; });
      },

      /* الاختبار المجمع الشخصي: ملف مستقل final-exam.asp بجانب api.asp */
      finalExam: function (limit) {
        var code = '';
        try { code = S.traineeCode() || ((S.trainee() || {}).code) || ''; } catch (e) {}
        var url = base + 'final-exam.asp?a=get&code=' + encodeURIComponent(code) + '&limit=' + (limit || 20);
        return S.jsonFetch(url, { credentials: 'same-origin' });
      },
      finalExamSubmit: function (p) {
        var code = '';
        try { code = S.traineeCode() || ((S.trainee() || {}).code) || ''; } catch (e) {}
        var body = new URLSearchParams();
        body.set('a', 'submit');
        body.set('code', code);
        body.set('seconds', (p && p.seconds) || 0);
        body.set('answers', JSON.stringify((p && p.answers) || []));
        return S.jsonFetch(base + 'final-exam.asp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
          body: body.toString(),
          credentials: 'same-origin'
        });
      },

      markMaterial: function (sessionId) {
        return post('material', { session: sessionId }).then(function () { return { ok: true }; });
      },

      /* اجازات المتدرب: اسمها من الكود اللي دخلت بيه، والمجموعة من الصفحة. */
      myLeaves: function () {
        var t = (S.trainee && S.trainee()) || null;
        return get('myleaves', { group: group, code: (t && t.code) || '' }).then(function (r) {
          return { mine: (r && r.mine) || [], group: (r && r.group) || [] };
        });
      },

      /* المدربون: قراءة وإضافة وتعديل من صفحة إدخال البيانات (المدربون والمقررات). */
      trainers: function () {
        return get('trainers_list').then(function (r) { return (r && r.trainers) || []; });
      },
      saveTrainer: function (row) {
        return post('trainer_save', {
          trainer_id: row.id || '', code: row.code || '', full_name: row.full_name || '',
          email: row.email || '', phone: row.phone || '', is_active: row.is_active === 0 ? 0 : 1
        });
      },
      /* حضور المتدرب: صفوف الجلسات بحالتها، والتجميع بيتحسب في الواجهة. */
      myAttendance: function () {
        var t = (S.trainee && S.trainee()) || null;
        return get('myattendance', { group: group, code: (t && t.code) || '' }).then(function (r) {
          return Array.isArray(r) ? r : ((r && r.rows) || []);
        });
      },

      /* سجل حضور الجلسة للمدرب. */
      attendanceList: function (sessionId) {
        return get('attendance_list', { group: group, session: sessionId || '' }).then(function (r) {
          return Array.isArray(r) ? r : ((r && r.rows) || []);
        });
      },
      saveAttendance: function (row) {
        return post('attendance_save', {
          session: row.session_id, code: row.code, status: row.status,
          full_name: row.trainee_name || '', att_note: row.note || '', by: 'instructor'
        });
      },

      /* ---------------- المدرب ---------------- */
      signIn: function (email, password) {
        return post('login', { email: email || '', password: password || '' }).then(function (r) {
          return { email: r.email || email || 'المدرب' };
        });
      },
      signOut: function () { return post('logout', {}).then(function () { return { ok: true }; }); },
      currentUser: function () { return root.QUIZORA_IIS_USER || null; },
      isSignedIn: function () { return !!root.QUIZORA_IIS_USER; },
      whoami: function () {
        return get('whoami').then(function (r) {
          root.QUIZORA_IIS_USER = r && r.email ? { email: r.email } : null;
          return root.QUIZORA_IIS_USER;
        });
      },

      catalogue: function () { return get('catalogue'); },
      attempts: function (filter) {
        filter = filter || {};
        return get('instructor_attempts', { group: filter.group, session: filter.session })
          .then(function (r) { return r.attempts || []; });
      },
      setControl: function (sessionId, patch) {
        return post('control', {
          session: sessionId,
          open: patch.openOverride === undefined ? '' : (patch.openOverride === null ? 'auto' : (patch.openOverride ? '1' : '0')),
          timer: patch.timerEnabled === undefined ? '' : (patch.timerEnabled ? '1' : '0')
        });
      },
      deleteAttempt: function (id) { return post('delete_attempt', { id: id }); },

      /* إحصائية التطوير: قبل التدريب وبعده لكل متدرب ولكل مجموعة. */
      devStats: function (filter) {
        return get('devstats', { group: (filter && filter.group) || '' }).then(function (r) {
          return {
            meta: (r && r.meta) || {},
            trainees: (r && r.trainees) || [],
            groups: (r && r.groups) || []
          };
        });
      },

      /* اختبار قبل التدريب واختبار بعده: عرض وإنشاء وحذف لكل مجموعة. */
      examSessions: function (group) {
        return get('exam_sessions', { exam_action: 'list', group: group || '' }).then(function (r) {
          return Array.isArray(r) ? r : ((r && r.rows) || []);
        });
      },
      createExamSession: function (group, phase, date, minutes) {
        return post('exam_sessions', {
          exam_action: 'create', group: group, phase: phase,
          exam_date: date || '', exam_minutes: minutes || ''
        });
      },
      deleteExamSession: function (id) {
        return post('exam_sessions', { exam_action: 'delete', exam_id: id });
      }
    };
  }

  root.QUIZORA_STORE_IIS = store;
})(typeof window !== 'undefined' ? window : globalThis);
