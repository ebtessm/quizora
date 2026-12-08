/* ============================================================================
   كويزورا — طبقة البيانات المشتركة
   تحول صفوف قاعدة البيانات إلى الشكل الذي تتوقعه الواجهة، وتختار الوصلة
   المناسبة حسب window.QUIZORA_CONFIG.mode.
   لا يوجد أي تخزين للنتائج في المتصفح: النتيجة تحفظ في قاعدة البيانات.
   ============================================================================ */
(function (root) {
  'use strict';

  var DEVICE_KEY = 'quizora-device-v1';
  var NAME_KEY = 'quizora-course-name-v1';

  function uuid() {
    try {
      if (root.crypto && root.crypto.randomUUID) return root.crypto.randomUUID();
    } catch (e) {}
    var s = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
    return s;
  }

  /* رقم ثابت لهذا الجهاز/المتصفح: يستخدم لربط محاولات المتدرب ببعضها
     دون حساب أو كلمة مرور. يرسل في الترويسة x-device-id. */
  function deviceId() {
    try {
      var v = localStorage.getItem(DEVICE_KEY);
      if (!v) { v = uuid(); localStorage.setItem(DEVICE_KEY, v); }
      return v;
    } catch (e) { return uuid(); }
  }

  function traineeName() {
    try { return localStorage.getItem(NAME_KEY) || ''; } catch (e) { return ''; }
  }

  /* جذر الموقع: من وسم assets/config.js المحمّل في كل صفحة مهما كان عمقها */
  var SITE_ROOT = (function () {
    try {
      var doc = root.document;
      if (doc) {
        var els = doc.querySelectorAll('script[src]');
        for (var i = 0; i < els.length; i++) {
          var src = els[i].src || '';
          if (/assets\/config\.js(\?.*)?$/.test(src)) return src.replace(/assets\/config\.js(\?.*)?$/, '');
        }
      }
    } catch (e) {}
    try { return new URL('./', root.location.href).href; } catch (e) { return ''; }
  })();

  /* كل مسار ملف (مثل pdf/windows.pdf) يصبح رابطًا مطلقًا من جذر الموقع */
  function siteUrl(path) {
    if (!path) return path;
    if (/^(https?:)?\/\//i.test(path) || path.charAt(0) === '/') return path;
    try { return new URL(path, SITE_ROOT).href; } catch (e) { return path; }
  }

  function hhmm(t) { return String(t || '').slice(0, 5); }

  function timeLabel(start, end) {
    var s = hhmm(start), e = hhmm(end);
    var hour = parseInt(s.split(':')[0], 10);
    return s + ' – ' + e + ' ' + (hour < 12 ? 'صباحا' : 'ظهرا');
  }

  function mapSubjects(rows) {
    var out = {};
    (rows || []).forEach(function (r) {
      out[r.id] = {
        name: r.name, short: r.short_name, book: r.book_title,
        pages: r.book_pages, c1: r.color1, c2: r.color2
      };
    });
    return out;
  }

  function mapQuestion(q) {
    var options = q.choices_json;
    if (typeof options === 'string') { try { options = JSON.parse(options); } catch (e) { options = []; } }
    var accepted = q.accepted;
    if (typeof accepted === 'string') { try { accepted = JSON.parse(accepted); } catch (e) { accepted = []; } }
    var type = q.qtype || 'single';
    var answer = q.answer_json;
    if (answer === null || answer === undefined) answer = q.answer_index;
    return {
      id: q.id, q: q.body, type: type, options: options || [],
      answer: answer, accepted: Array.isArray(accepted) ? accepted : [],
      note: q.note, page: q.page_label
    };
  }

  /* صفوف sessions من قاعدة البيانات (snake_case) → الشكل الذي تستخدمه الواجهة */
  function mapSessions(rows, subjects, meta) {
    return (rows || []).map(function (r) {
      var sub = subjects[r.subject_id] || {};
      var quiz = (r.questions || []).slice().sort(function (a, b) { return a.position - b.position; }).map(mapQuestion);
      var topics = r.topics_json;
      if (typeof topics === 'string') { try { topics = JSON.parse(topics); } catch (e) { topics = []; } }
      var hasRange = r.page_from !== null && r.page_from !== undefined;
      var hasMaterial = hasRange || !!r.pdf_path;
      return {
        id: r.id,
        n: r.day_no,
        date: String(r.session_date).slice(0, 10),
        weekday: r.weekday,
        time: timeLabel(r.start_time, r.end_time),
        startTime: hhmm(r.start_time),
        endTime: hhmm(r.end_time),
        instructor: r.instructor,
        subject: r.subject_id,
        subjectName: sub.name || r.subject_id,
        subjectShort: sub.short || sub.name || r.subject_id,
        title: r.title,
        summary: r.summary,
        topics: topics || [],
        firstPage: hasRange ? r.page_from : null,
        lastPage: hasRange ? r.page_to : null,
        pageCount: hasRange ? (r.page_to - r.page_from + 1) : 0,
        pagesLabel: hasRange ? (r.page_from + ' – ' + r.page_to) : null,
        pdf: siteUrl(r.pdf_path),
        pdfPage: r.pdf_page,
        materialAvailable: !!r.material_available && hasMaterial,
        missing: !hasMaterial,
        hasTest: (r.has_test === undefined ? hasRange : !!r.has_test),
        c1: sub.c1, c2: sub.c2,
        testMinutes: r.test_minutes || (meta && meta.testMinutes) || 10,
        timerEnabled: r.timer_enabled !== false,
        openOverride: (r.open_override === undefined ? null : r.open_override),
        allowRetake: (r.allow_retake === undefined ? true : r.allow_retake !== false),
        quiz: quiz
      };
    });
  }

  function mapCourse(groupRow, subjectRows, sessionRows, meta) {
    var subjects = mapSubjects(subjectRows);
    var sessions = mapSessions(sessionRows, subjects, meta);
    var m = {};
    for (var k in meta) m[k] = meta[k];
    var days = [], instr = [], times = [];
    sessions.forEach(function (s) {
      if (s.weekday && days.indexOf(s.weekday) < 0) days.push(s.weekday);
      if (s.instructor && instr.indexOf(s.instructor) < 0) instr.push(s.instructor);
      if (s.time && times.indexOf(s.time) < 0) times.push(s.time);
    });
    m.schedule = days.join(' و') + ' · ' + times.join(' / ');
    m.instructors = instr.join(' · ');
    m.group = (groupRow && groupRow.id) || '';
    return {
      group: (groupRow && groupRow.id) || '',
      groupName: (groupRow && groupRow.name) || '',
      meta: m,
      subjects: subjects,
      sessions: sessions
    };
  }

  /* محاولات الجهاز + علامات المادة → حالة التقدم التي تفهمها الواجهة */
  function mapState(attempts, marks) {
    var state = { sessions: {} };
    (marks || []).forEach(function (m) {
      var id = String(m.session_id);
      state.sessions[id] = state.sessions[id] || {};
      state.sessions[id].material = { done: true, at: m.marked_at || null };
    });
    (attempts || []).forEach(function (a) {
      var id = String(a.session_id);
      state.sessions[id] = state.sessions[id] || {};
      if (!Array.isArray(state.sessions[id].attempts)) state.sessions[id].attempts = [];
      state.sessions[id].attempts.push({
        serverId: a.id,
        score: a.score,
        total: a.total,
        at: a.submitted_at,
        seconds: a.duration_seconds,
        timedOut: !!a.timed_out,
        answers: []
      });
    });
    return state;
  }

  function jsonFetch(url, opts, timeoutMs) {
    opts = opts || {};
    return new Promise(function (resolve, reject) {
      var ctl = null;
      try { ctl = new AbortController(); } catch (e) {}
      var timer = setTimeout(function () {
        if (ctl) ctl.abort();
        reject(new Error('انتهت مهلة الاتصال بالخادم'));
      }, timeoutMs || 20000);
      if (ctl) opts.signal = ctl.signal;
      fetch(url, opts).then(function (r) {
        return r.text().then(function (txt) {
          clearTimeout(timer);
          if (!r.ok) {
            var msg = txt;
            try { var j = JSON.parse(txt); msg = j.message || j.error_description || j.hint || txt; } catch (e) {}
            var err = new Error(msg || ('HTTP ' + r.status));
            err.status = r.status;
            reject(err);
            return;
          }
          if (!txt) { resolve(null); return; }
          try { resolve(JSON.parse(txt)); } catch (e) { resolve(txt); }
        });
      }).catch(function (e) {
        clearTimeout(timer);
        reject(e);
      });
    });
  }

  root.QUIZORA_STORE = {
    create: function (cfg, group) {
      var api = (cfg.mode === 'iis') ? root.QUIZORA_STORE_IIS : root.QUIZORA_STORE_SUPABASE;
      return api(cfg, group);
    },
    deviceId: deviceId,
    traineeName: traineeName,
    uuid: uuid,
    timeLabel: timeLabel,
    siteUrl: siteUrl,
    mapCourse: mapCourse,
    mapState: mapState,
    jsonFetch: jsonFetch
  };
})(typeof window !== 'undefined' ? window : globalThis);
