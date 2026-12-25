/* ============================================================================
   مواهب — طبقة البيانات المشتركة
   تحول صفوف قاعدة البيانات إلى الشكل الذي تتوقعه الواجهة، وتختار الوصلة
   المناسبة حسب window.QUIZORA_CONFIG.mode.
   لا يوجد أي تخزين للنتائج في المتصفح: النتيجة تحفظ في قاعدة البيانات.
   ============================================================================ */
(function (root) {
  'use strict';

  var DEVICE_KEY = 'quizora-device-v1';
  var NAME_KEY = 'quizora-course-name-v1';
  var CODE_KEY = 'quizora-code-v1';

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

  /* الاسم المكتوب في خانة الاختبار. قد يصل من بوابة الكود كـ JSON، ومن كتابة
     يدوية كنص عادي، ومن نسخ قديمة بصيغة مختلفة — فنتقبل الثلاثة. */
  function cleanName(v) {
    if (v === null || v === undefined) return '';
    var s = String(v);
    if (!s) return '';
    if (s.charAt(0) === '"') {
      try { var p = JSON.parse(s); if (typeof p === 'string') s = p; } catch (e) {}
    }
    s = s.replace(/^"+|"+$/g, '').replace(/\s+/g, ' ').trim();
    if (s === '—' || s === '-' || s === 'null') return '';
    return s;
  }

  function traineeName() {
    /* اسم الكود هو المرجع؛ الاسم المكتوب في الخانة بديل فقط. */
    var t = trainee();
    if (t && t.full_name) return t.full_name;
    try { return cleanName(localStorage.getItem(NAME_KEY)); } catch (e) { return ''; }
  }

  function setTraineeName(name) {
    try {
      var v = cleanName(name);
      if (!v) localStorage.removeItem(NAME_KEY);
      else localStorage.setItem(NAME_KEY, JSON.stringify(v));
      return v;
    } catch (e) { return ''; }
  }

  function clearTraineeName() {
    try { localStorage.removeItem(NAME_KEY); } catch (e) {}
  }

  /* بيانات الكود التي حصل عليها المتدرب من البوابة (اسم، مجموعة، جلسة). */
  /* جلسة التاب (sessionStorage) هي المرجع قبل أي كود قديم في localStorage:
     نسخة المعاينة القديمة كانت تكتب كود تجريبي في localStorage، فكان اسم
     متدرب تاني يلوّث حالة المتدرب الحالي. */
  function trainee() {
    try {
      var raw = null;
      try { raw = sessionStorage.getItem(CODE_KEY); } catch (e) {}
      var fromSession = !!raw;
      if (!raw) { try { raw = localStorage.getItem(CODE_KEY); } catch (e) {} }
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.code) return null;
      o.full_name = cleanName(o.full_name);
      if (fromSession) { try { localStorage.removeItem(CODE_KEY); } catch (e) {} }
      return o;
    } catch (e) { return null; }
  }

  /* كود المتدرب الحالي: مفتاح حالة المتدرب في كل مكان (بدل المتصفح). */
  function traineeCode() {
    var t = trainee();
    return t && t.code ? String(t.code).toUpperCase() : '';
  }

  function clearTrainee() {
    try { localStorage.removeItem(CODE_KEY); } catch (e) {}
    clearTraineeName();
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

  function parseJson(v, fallback) {
    if (v === null || v === undefined || v === '') return fallback;
    if (typeof v !== 'string') return v;
    try { var o = JSON.parse(v); return o === null ? fallback : o; } catch (e) { return fallback; }
  }

  /* أنواع الأسئلة: single · tf · fill · order · multi · drag
     choices_json = الخيارات (أو مجموعات السحب)
     answer_index = رقم الخيار الصحيح في single و tf
     answer_text  = الإجابة النصية في fill (وقد تحمل أكثر من صيغة بينها |)
     answer_json  = مصفوفة أرقام في multi و order، وكائن {groups, items} في drag */
  function mapQuestion(q) {
    var options = parseJson(q.choices_json, []);
    if (!Array.isArray(options)) options = [];
    options = options.map(function (o) { return String(o === null || o === undefined ? '' : o); });

    var type = String(q.question_type || q.type || '').toLowerCase();
    var answerJson = parseJson(q.answer_json, null);
    var answerText = (q.answer_text === null || q.answer_text === undefined) ? '' : String(q.answer_text);
    /* قاعدة Supabase بتخزّن إجابة أكمل الفراغ نصًّا في answer_json */
    if (!answerText && typeof q.answer_json === 'string') answerText = q.answer_json;
    var answerIndex = (q.answer_index === null || q.answer_index === undefined || q.answer_index === '')
      ? null : Number(q.answer_index);

    /* صف قديم بلا عمود النوع: نستنتجه من شكل الإجابة */
    if (!type) {
      if (Array.isArray(answerJson) && answerJson.length && typeof answerJson[0] === 'object') type = 'drag';
      else if (Array.isArray(answerJson) && answerJson.length) type = 'multi';
      else if (answerText) type = 'fill';
      else type = 'single';
    }

    var groups = [], items = [], answer = answerIndex;
    if (type === 'fill') {
      answer = answerText;
    } else if (type === 'multi' || type === 'order') {
      answer = Array.isArray(answerJson) ? answerJson.map(Number) : (answerIndex === null ? [] : [answerIndex]);
    } else if (type === 'drag') {
      var o = (answerJson && typeof answerJson === 'object' && !Array.isArray(answerJson)) ? answerJson : {};
      groups = Array.isArray(o.groups) ? o.groups.map(function (g) { return String(g); }) : options.slice();
      /* عناصر السحب بتيجي من items_json (نصوص بس، من غير التوزيع الصح) لأن
         answer_json محجوب عن المتصفح؛ والتوزيع الصح بيوصل وقت كشف الإجابة بس. */
      var safe = parseJson(q.items_json, []);
      var src = (Array.isArray(o.items) && o.items.length) ? o.items : (Array.isArray(safe) ? safe : []);
      items = src.map(function (it) {
        var g = (it && it.g !== undefined && it.g !== null && it.g !== '') ? Number(it.g) : null;
        return { t: String(it && it.t !== undefined ? it.t : (it && it.text) || ''), g: g };
      });
      var complete = items.length > 0 && items.every(function (it) { return it.g !== null && !isNaN(it.g); });
      answer = complete ? items.map(function (it) { return it.g; }) : null;
      options = groups.slice();
    }
    if (type === 'tf' && options.length !== 2) options = ['صح', 'خطأ'];

    return {
      id: q.id,
      type: type,
      q: q.body,
      options: options,
      answer: answer,
      note: q.note,
      page: q.page_label,
      groups: groups,
      items: items
    };
  }

  /* جذر التطبيق: من الإعداد إن وجد، ثم من boot.js، ثم من وسم السكربت.
     لا يعتمد على عدد مستويات الصفحة، فيعمل من الجذر ومن g1…g5 ومن IIS. */
  function appRoot() {
    var cfg = root.QUIZORA_CONFIG || {};
    if (cfg.baseUrl) return String(cfg.baseUrl).replace(/\/*$/, '/');
    if (typeof root.QUIZORA_ROOT === 'string') return root.QUIZORA_ROOT;
    try {
      var scripts = document.getElementsByTagName('script');
      for (var i = 0; i < scripts.length; i++) {
        var src = scripts[i].src || '';
        if (/\/assets\/[^\/?#]+\.js(\?|#|$)/.test(src)) {
          return src.replace(/assets\/[^\/?#]+\.js(\?|#|$).*$/, '');
        }
      }
    } catch (e) {}
    return '';
  }

  /* مسار الملف كما هو في قاعدة البيانات قد يكون قديما بصيغة pdf/pdf/x.pdf
     (من نسخة سابقة من شاشة الإدارة). نصلحه هنا حتى لا يبقى رابطا مكسورا
     في جهاز المتدرب قبل أن تصلح الصف في القاعدة. */
  function normalizeFile(p) {
    var s = String(p || '').replace(/\\/g, '/').trim();
    s = s.replace(/^(\.\/)+/, '').replace(/^\/+/, '');
    while (/^pdf\/pdf\//i.test(s)) s = s.replace(/^pdf\//i, '');
    return s;
  }

  /* مسار ملف من جذر التطبيق: pdf/windows.pdf → ../pdf/windows.pdf داخل g1…g5 */
  function appUrl(path) {
    if (!path) return path;
    var p = normalizeFile(path);
    if (!p) return p;
    if (/^([a-z][a-z0-9+.-]*:|\/\/|\/)/i.test(p)) return p;
    /* أسماء الملفات العربية تصل إلى السيرفر مشفرة، وإلا رد IIS بخطأ 404.
       نشفّر المسار النسبي فقط، وجذر التطبيق (نطاق أو مجلد) يفضل زي ما هو
       حتى لا تتحول النقطتان في المنفذ إلى %3A فيتكسّر الرابط. */
    var enc = p.split('/').map(function (seg) {
      try { return encodeURIComponent(decodeURIComponent(seg)); } catch (e) { return encodeURIComponent(seg); }
    }).join('/');
    return appRoot() + enc;
  }

  /* مفتاح مقارنة نص السؤال: يتجاهل التشكيل وفروق أ/إ/آ وى/ي وة/ه
     والمسافات وعلامات الترقيم، عشان التكرار الحقيقي يتكشف مهما اختلف الرسم. */
  function qKey(text) {
    return String(text === null || text === undefined ? '' : text)
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[^\w\u0600-\u06FF]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* سؤال واحد بس لكل نص داخل الاختبار: بعض الجلسات فيها نفس السؤال مرتين
     (نسخة أصلية ونسخة مستوردة)، فنحذف التكرار ونبقي أول نسخة بالترتيب.
     المحاولات القديمة ما تتأثرش، ده بيخص الأسئلة اللي بتتعرض في الاختبار.
     يتشغّل على صفوف قاعدة البيانات قبل mapQuestion لأن نص السؤال هناك في body. */
  function uniqueQuiz(list) {
    var seen = {};
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var k = qKey(list[i] && list[i].body);
      if (!k) { out.push(list[i]); continue; }
      if (seen[k]) continue;
      seen[k] = true;
      out.push(list[i]);
    }
    return out;
  }

  /* صفوف sessions من قاعدة البيانات (snake_case) → الشكل الذي تستخدمه الواجهة */
  function mapSessions(rows, subjects, meta) {
    return (rows || []).map(function (r) {
      var sub = subjects[r.subject_id] || {};
      var quiz = uniqueQuiz((r.questions || []).slice().sort(function (a, b) { return a.position - b.position; })).map(mapQuestion);
      var topics = r.topics_json;
      if (typeof topics === 'string') { try { topics = JSON.parse(topics); } catch (e) { topics = []; } }

      /* الملف قد يكون في material_file (تعيين أو رفع من شاشة الإدارة)
         أو في pdf_path (بيانات الحزمة الأصلية). الاثنان مسموحان. */
      var file = normalizeFile(r.material_file || r.pdf_path || '');
      var hasFile = !!file;
      var hasPages = r.page_from !== null && r.page_from !== undefined;
      var phase = r.phase || 'session';
      var examOnly = (phase === 'pre' || phase === 'post' || phase === 'premat');

      return {
        id: r.id,
        n: r.day_no,
        phase: phase,
        prematId: r.premat_id || null,
        date: String(r.session_date).slice(0, 10),
        weekday: r.weekday || (r.session_date ? new Intl.DateTimeFormat('ar-EG', { weekday: 'long', timeZone: 'UTC' }).format(new Date(r.session_date + 'T00:00:00Z')) : ''),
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
        firstPage: r.page_from,
        lastPage: r.page_to,
        pageCount: hasPages ? (r.page_to - r.page_from + 1) : 0,
        pagesLabel: hasPages ? ('\u2066' + r.page_from + ' \u2013 ' + r.page_to + '\u2069') : null,
        materialFile: file,
        materialName: r.material_name || (file ? file.split('/').pop() : ''),
        pdf: hasFile ? appUrl(file) : null,
        pdfPage: hasPages ? r.pdf_page : null,
        hasFile: hasFile,
        hasBook: hasPages,
        materialAvailable: !!r.material_available && hasFile,
        /* «مفقودة» تعني: لا كتاب ولا اختبار لهذه الجلسة. امتحان قبلي أو بعدي
           ليس له كتاب بطبيعته فلا يوصف بأنه مفقود. */
        missing: !hasFile && !examOnly,
        hasTest: (r.has_test === undefined ? true : !!r.has_test),
        c1: sub.c1, c2: sub.c2,
        testMinutes: r.test_minutes || (meta && meta.testMinutes) || 10,
        timerEnabled: r.timer_enabled !== false,
        openOverride: (r.open_override === undefined ? null : r.open_override),
        quiz: quiz
      };
    });
  }

  function mapCourse(groupRow, subjectRows, sessionRows, meta) {
    var subjects = mapSubjects(subjectRows);
    var sessions = mapSessions(sessionRows, subjects, meta);
    var m = {};
    for (var k in meta) m[k] = meta[k];

    /* الامتحانات القبلية (phase = premat) لا تظهر كجلسات في الجدول، لكنها
       تبقى متاحة بالمعرف حتى يجدها زر «الاختبار القبلي» في صفحة المادة. */
    var premat = {};
    sessions.forEach(function (s) { if (s.phase === 'premat') premat[s.id] = s; });
    sessions = sessions.filter(function (s) { return s.phase !== 'premat'; });

    var days = [], instr = [], times = [];
    sessions.forEach(function (s) {
      if (s.weekday && days.indexOf(s.weekday) < 0) days.push(s.weekday);
      if (s.instructor) {
        var nm = String(s.instructor).replace(/\s+/g, ' ').trim();
        if (nm && !instr.some(function (x) { return x.replace(/\s+/g, ' ').trim() === nm; })) instr.push(nm);
      }
      if (s.time && times.indexOf(s.time) < 0) times.push(s.time);
    });
    m.schedule = days.join(' و') + ' · ' + times.join(' / ');
    m.instructors = instr.join(' · ');
    m.group = (groupRow && groupRow.id) || '';
    var dated = sessions.filter(function (s) { return s.phase === 'session'; });
    if (dated.length) {
      m.firstDate = dated[0].date;
      m.lastDate = dated[dated.length - 1].date;
    }
    return {
      group: (groupRow && groupRow.id) || '',
      groupName: (groupRow && groupRow.name) || '',
      meta: m,
      subjects: subjects,
      premat: premat,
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
    setTraineeName: setTraineeName,
    clearTraineeName: clearTraineeName,
    trainee: trainee,
    traineeCode: traineeCode,
    clearTrainee: clearTrainee,
    uuid: uuid,
    timeLabel: timeLabel,
    normalizeFile: normalizeFile,
    appUrl: appUrl,
    mapCourse: mapCourse,
    /* صفوف أسئلة خام (من دالة السحب أو من api.asp) → شكل الواجهة */
    mapQuestions: function (rows) {
      return (rows || []).map(mapQuestion);
    },
    mapState: mapState,
    jsonFetch: jsonFetch
  };
})(typeof window !== 'undefined' ? window : globalThis);
