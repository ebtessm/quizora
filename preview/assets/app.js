/* كويزورا — بوابة المتدربين: نظرة عامة، جدولي، المواد، إجازاتي، المادة والاختبار */
(function () {
  'use strict';

  var C = window.COURSE;
  var L = window.QUIZORA_LOGIC;
  var S = window.QUIZORA_STORE;
  var STORE_KEY = 'quizora-course-state-v1';
  var TEST_KEY = 'quizora-course-test-v1';
  var PREVIEW_KEY = 'quizora-course-preview-v1';
  var SETTINGS_KEY = 'quizora-course-settings-v1';

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  var I = {
    calendar: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>',
    clock: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    book: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M8 7h8M8 11h6"/></svg>',
    user: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.4-3.6 3.9-5.4 7-5.4s5.6 1.8 7 5.4"/></svg>',
    lock: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4.5" y="10" width="15" height="10.5" rx="3"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/></svg>',
    check: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4.5 12.5l5 5 10-11"/></svg>',
    arrow: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 6l-6 6 6 6"/></svg>',
    download: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 4v10M8 11l4 4 4-4M5 19h14"/></svg>',
    open: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M19 14v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/></svg>',
    quiz: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M9 9a3 3 0 1 1 4.2 2.7c-.8.4-1.2 1-1.2 1.8v.5"/><circle cx="12" cy="18" r="1"/><circle cx="12" cy="12" r="9.2"/></svg>',
    warn: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 3.5L22 20H2z"/><path d="M12 10v4"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>',
    grid: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>',
    table: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M3 9.5h18M9 9.5v10"/></svg>',
    palm: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 21V11"/><path d="M12 11c0-3 2-5 5-5 1.6 0 3 .8 4 2-2 .3-3 1.2-3.5 2.5"/><path d="M12 11c0-3-2-5-5-5-1.6 0-3 .8-4 2 2 .3 3 1.2 3.5 2.5"/></svg>'
  };

  function loadJSON(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
  function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

  var state = loadJSON(STORE_KEY, { sessions: {} });
  if (!state.sessions) state.sessions = {};
  var preview = loadJSON(PREVIEW_KEY, { on: false, date: null });
  var settings = loadJSON(SETTINGS_KEY, { timer: true });
  if (typeof settings.timer !== 'boolean') settings.timer = true;
  var activeTest = loadJSON(TEST_KEY, null);
  var lastResult = null;
  var attCache = null;

  /* ---------- هوية المتدرب ---------- */
  function me() {
    var t = window.QUIZORA_TRAINEE || (S && S.trainee ? S.trainee() : null);
    return t && t.code ? t : null;
  }
  function myName() {
    var t = me();
    if (t && t.full_name) return t.full_name;
    return S && S.traineeName ? S.traineeName() : '';
  }
  function setMyName(v) {
    if (S && S.setTraineeName) return S.setTraineeName(v);
    return v;
  }

  /* ---------- مساعدات ---------- */
  function todayISO() { return preview.on && preview.date ? preview.date : L.isoDate(new Date()); }
  function nowMinutes() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function unlocked(s) {
    if (s.openOverride === false) return false;
    if (s.openOverride === true) return true;
    return L.isUnlocked(s, todayISO(), nowMinutes(), C.meta.unlockRule);
  }
  function arDate(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    return parseInt(p[2], 10) + ' ' + MONTHS[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function allSessions() {
    var out = C.sessions.slice();
    for (var k in (C.premat || {})) out.push(C.premat[k]);
    return out;
  }
  function sessionById(id) {
    var n = Number(id);
    for (var i = 0; i < C.sessions.length; i++) if (Number(C.sessions[i].id) === n) return C.sessions[i];
    var p = C.premat || {};
    if (p[n]) return p[n];
    for (var k in p) if (Number(p[k].id) === n) return p[k];
    return null;
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function toast(msg) {
    var t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('show'); });
    setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { t.remove(); }, 300);
    }, 2400);
  }
  function esc(s) {
    var out = String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    return out.replace(/[A-Za-z][A-Za-z0-9.+#]*(?:[ \t]+[A-Za-z][A-Za-z0-9.+#]*)*/g, function (m) { return '<bdi dir="ltr">' + m + '</bdi>'; });
  }
  function sessionProgress(s) {
    var m = L.materialDone(state, s.id);
    var best = L.bestScore(state, s.id);
    return { material: m, best: best, done: m && !!best };
  }
  function nextSessionLine() {
    var t = todayISO();
    for (var i = 0; i < C.sessions.length; i++) {
      var s = C.sessions[i];
      if (s.date >= t) return 'الجلسة القادمة: اليوم ' + s.n + ' — ' + s.weekday + ' ' + arDate(s.date) + ' · ' + s.subjectShort;
    }
    return 'انتهت كل الجلسات المجدولة في هذا الكورس';
  }

  /* ---------- التوجيه ---------- */
  function route() {
    var h = location.hash.replace(/^#/, '');
    var m = h.match(/^\/session\/(\d+)(?:\/(material|test))?/);
    if (m) return { view: 'session', id: Number(m[1]), tab: m[2] || 'material' };
    if (h === '/schedule') return { view: 'schedule' };
    if (h === '/materials') return { view: 'materials' };
    if (h === '/attendance' || h === '/leaves') return { view: 'attendance' };
    return { view: 'list' };
  }

  /* ---------- الشريط العلوي: الشريط اللاصق باسم المتدرب والقائمة ---------- */
  var NAV = [
    { hash: '#/', key: 'list', label: 'نظرة عامة', icon: 'grid' },
    { hash: '#/schedule', key: 'schedule', label: 'جدولي', icon: 'table' },
    { hash: '#/materials', key: 'materials', label: 'المواد', icon: 'book' },
    { hash: '#/attendance', key: 'attendance', label: 'حضوري', icon: 'check' }
  ];

  function ensureShell() {
    var hdr = document.querySelector('header.topbar');
    if (hdr && !hdr.parentNode.classList.contains('qz-stick')) {
      var stick = document.createElement('div');
      stick.className = 'qz-stick';
      hdr.parentNode.insertBefore(stick, hdr);
      stick.appendChild(hdr);
    }
    var host = document.querySelector('.qz-stick') || document.body;
    var who = document.getElementById('qzWho');
    if (!who) {
      who = document.createElement('div');
      who.id = 'qzWho';
      who.className = 'qz-who';
      host.appendChild(who);
    }
    var nav = document.getElementById('qzNav');
    if (!nav) {
      nav = document.createElement('nav');
      nav.id = 'qzNav';
      nav.className = 'qz-nav';
      nav.innerHTML = NAV.map(function (n) {
        return '<a class="qz-nav-link" data-nav="' + n.key + '" href="' + n.hash + '">' + I[n.icon] + ' <span>' + n.label + '</span></a>';
      }).join('');
      host.appendChild(nav);
    }
    return nav;
  }

  function syncChrome() {
    var nav = ensureShell();
    var r = route();
    var active = r.view === 'session' ? 'list' : r.view;
    Array.prototype.forEach.call(nav.querySelectorAll('[data-nav]'), function (a) {
      var on = a.getAttribute('data-nav') === active;
      a.className = 'qz-nav-link' + (on ? ' is-active' : '');
    });

    var who = document.getElementById('qzWho');
    if (who) {
      var t = me();
      var name = myName();
      if (t || name) {
        who.innerHTML =
          '<span class="qz-who-name">' + I.user + ' <b>' + esc(name || 'بدون اسم') + '</b>' +
            (t && t.code ? ' <span class="qz-who-code">كود ' + esc(t.code) + '</span>' : '') + '</span>' +
          '<button type="button" class="qz-who-btn" id="qzSwitch">' + (t ? 'تغيير الكود' : 'أنا مش ' + esc(name || '')) + '</button>';
        who.hidden = false;
        var sw = document.getElementById('qzSwitch');
        if (sw) sw.onclick = function () {
          if (S && S.clearTrainee) S.clearTrainee();
          window.QUIZORA_TRAINEE = null;
          try { sessionStorage.removeItem('quizora-unlocked'); } catch (e) {}
          location.reload();
        };
      } else {
        who.hidden = true;
      }
    }

    var chip = document.getElementById('todayChip');
    if (chip) {
      chip.textContent = (preview.on ? 'معاينة: ' : 'اليوم: ') + arDate(todayISO());
      chip.style.background = preview.on ? '#fff4e0' : '';
      chip.style.color = preview.on ? '#8a5300' : '';
    }
    var bar = document.getElementById('previewBar');
    var input = document.getElementById('previewDate');
    if (bar) bar.hidden = !preview.on;
    if (input) input.value = todayISO();
    var toggle = document.getElementById('timerToggle');
    if (toggle) toggle.checked = settings.timer;
    var toggleLabel = document.getElementById('timerToggleLabel');
    if (toggleLabel) toggleLabel.textContent = settings.timer ? 'مؤقت الاختبار (10 دقائق)' : 'مؤقت الاختبار متوقف';
  }

  function bindGo(root) {
    root.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { location.hash = b.getAttribute('data-go'); });
    });
  }
  /* ---------- نظرة عامة ---------- */
  function renderList() {
    var app = document.getElementById('app');
    var prog = L.computeProgress(C, state);
    var used = Object.keys(C.subjects).filter(function (k) {
      return C.sessions.some(function (s) { return s.subject === k; });
    });

    var subjectChips = used.map(function (k) {
      var sub = C.subjects[k];
      var count = C.sessions.filter(function (s) { return s.subject === k; }).length;
      return '<span class="subject-chip" style="--sc:' + sub.c1 + ';--sc2:' + sub.c2 + '">' + esc(sub.name) + ' <b>' + count + '</b></span>';
    }).join('');

    var missingCount = C.sessions.filter(function (s) { return s.missing; }).length;
    var hero = '' +
      '<section class="hero">' +
        '<div class="hero-grid">' +
          '<div>' +
            '<span class="hero-eyebrow">' + I.book + ' المسار التدريبي · ' + esc(C.meta.course) + '</span>' +
            '<h1>' + esc(C.meta.program) + '</h1>' +
            '<p class="hero-sub">' + C.sessions.length + ' جلسة على ' + used.length + ' مواد</p>' +
            '<div class="subject-chips">' + subjectChips + '</div>' +
            '<div class="hero-chips">' +
              '<span>' + I.user + ' المدربون: ' + esc(C.meta.instructors) + '</span>' +
              '<span>' + I.calendar + ' ' + esc(C.meta.schedule) + '</span>' +
            '</div>' +
            '<div class="actions" style="margin-top:16px">' +
              '<a class="btn btn-quiet" href="#/schedule">' + I.table + ' جدولي كامل</a>' +
              '<a class="btn btn-quiet" href="#/materials">' + I.book + ' كل المواد</a>' +
              '<a class="btn btn-quiet" href="#/attendance">' + I.check + ' حضوري</a>' +
            '</div>' +
          '</div>' +
          '<div class="progress-card">' +
            '<div class="progress-top"><b>' + prog.pct + '%</b><span>من الكورس</span></div>' +
            '<div class="progress-label">تقدمك في جلسات الكورس</div>' +
            '<div class="bar"><div class="bar-fill" style="width:' + prog.pct + '%"></div></div>' +
            '<div class="progress-legend"><span>' + prog.doneSessions + ' من ' + prog.totalSessions + ' جلسات مكتملة</span><span>' + prog.pct + '%</span></div>' +
            '<div class="progress-stats">' +
              '<div class="pstat"><b>' + prog.materialCount + '/' + prog.totalSessions + '</b><span>مواد مقروءة</span></div>' +
              '<div class="pstat"><b>' + prog.testCount + '/' + prog.totalSessions + '</b><span>اختبارات مؤداة</span></div>' +
              '<div class="pstat"><b>' + (prog.average === null ? '—' : prog.average + '%') + '</b><span>متوسط الدرجات</span></div>' +
            '</div>' +
            (missingCount ? '<div class="progress-note">' + I.warn + ' ' + missingCount + ' جلسة بدون كتاب في الحزمة، محسوبة بالاختبار فقط</div>' : '') +
            '<div class="next-session">' + I.calendar + ' <span>' + nextSessionLine() + '</span></div>' +
          '</div>' +
        '</div>' +
      '</section>';

    var cards = C.sessions.filter(function (s) { return s.phase === 'session'; }).map(function (s) {
      var p = sessionProgress(s);
      var isOpen = unlocked(s);
      var statusHtml;
      if (s.missing) statusHtml = '<span class="status missing">بدون مادة</span>';
      else if (p.done) statusHtml = '<span class="status done">مكتملة</span>';
      else if (isOpen) statusHtml = '<span class="status open">متاحة الآن</span>';
      else statusHtml = '<span class="status locked">مغلقة</span>';

      var actions = '';
      if (!isOpen) {
        actions = s.openOverride === false
          ? '<div class="locked-note">' + I.lock + ' مقفلة الآن — يفتحها المدرب من لوحة المدرب</div>'
          : '<div class="locked-note">' + I.lock + ' تفتح في ' + arDate(s.date) + '</div>';
      } else if (s.missing) {
        actions = '<div class="locked-note missing-note">' + I.warn + ' لا يوجد كتاب لهذه المادة في الحزمة، لذلك لا مادة ولا اختبار.</div>';
      } else {
        var primaryLabel = p.material ? 'متابعة المادة' : 'افتح المادة';
        var testLabel = p.best ? 'إعادة الاختبار' : 'اختبار اليوم';
        actions = '<div class="actions">' +
          (s.hasFile ? '<button class="btn btn-primary" data-go="#/session/' + s.id + '/material">' + I.book + ' ' + primaryLabel + '</button>' : '') +
          (s.quiz.length ? '<button class="btn btn-secondary" data-go="#/session/' + s.id + '/test">' + I.quiz + ' ' + testLabel + '</button>' : '') +
          '</div>';
      }

      var scoreHtml = s.missing
        ? '<span class="test-badge">' + I.warn + ' بدون مادة أو أسئلة</span>'
        : (p.best
          ? '<span class="score-pill">أفضل نتيجة ' + p.best.score + '/' + p.best.total + '</span>'
          : '<span class="test-badge">' + I.quiz + ' اختبار اليوم <b>' + C.meta.questionsPerTest + ' أسئلة · ' + s.testMinutes + ' دقائق</b></span>');

      var metaRows = '' +
        '<div>' + I.calendar + ' <span>' + s.weekday + ' ' + arDate(s.date) + '</span></div>' +
        '<div>' + I.clock + ' <span>' + s.time + '</span></div>' +
        '<div>' + I.book + ' <span>' + esc(C.subjects[s.subject].name) + (s.pagesLabel ? ' · ' + s.pagesLabel : (s.hasFile ? ' · ملف كامل' : ' · بدون كتاب')) + '</span></div>' +
        '<div>' + I.user + ' <span>' + esc(s.instructor) + '</span></div>';

      return '' +
        '<article class="card' + (isOpen ? '' : ' is-locked') + (s.missing ? ' is-missing' : '') + '" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
          '<div class="card-band"></div>' +
          '<div class="card-body">' +
            '<div class="card-head">' +
              '<span class="day-badge">' + (isOpen ? I.calendar : I.lock) + ' اليوم ' + s.n + ' · ' + esc(s.subjectShort) + '</span>' +
              statusHtml +
            '</div>' +
            '<h3>' + esc(s.title) + '</h3>' +
            '<p class="summary">' + esc(s.summary) + '</p>' +
            '<div class="meta">' + metaRows + '</div>' +
            (s.topics.length ? '<div class="topics">' + s.topics.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
            '<div class="card-foot">' + scoreHtml + '</div>' +
            actions +
          '</div>' +
        '</article>';
    }).join('');

    app.innerHTML = hero +
      '<div class="section-head"><div><h2>جلساتك المجدولة</h2>' +
      '<p>المجموعة ' + esc(C.group) + ' · ' + C.sessions.length + ' جلسة على ' + used.length + ' مواد · من ' + arDate(C.meta.firstDate) + ' إلى ' + arDate(C.meta.lastDate) + '</p></div>' +
      '<div class="hint">' + I.clock + ' مدة كل جلسة 45 دقيقة + اختبار ' + C.meta.testMinutes + ' دقائق</div></div>' +
      examCards() +
      '<div class="grid">' + cards + '</div>';

    bindGo(app);
    syncChrome();
  }

  /* اختبار قبل التدريب واختبار بعده: كارت لكل واحد لو موجود في بيانات المجموعة */
  function examCards() {
    var exams = C.sessions.filter(function (s) { return s.phase === 'pre' || s.phase === 'post'; });
    if (!exams.length) return '';
    return '<div class="grid" style="margin-bottom:14px">' + exams.map(function (s) {
      var best = L.bestScore(state, s.id);
      var isPre = s.phase === 'pre';
      return '<article class="card" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
        '<div class="card-head">' +
          '<span class="status ' + (best ? 'done' : 'open') + '">' + (best ? 'تم' : 'متاح') + '</span>' +
          '<h3>' + (isPre ? 'اختبار قبل التدريب' : 'اختبار بعد التدريب') + '</h3>' +
        '</div>' +
        '<div class="card-foot">' +
          '<span class="test-badge">' + I.quiz + ' <b>' + s.quiz.length + '</b> أسئلة · ' + s.testMinutes + ' دقائق</span>' +
          (best ? '<span class="score-pill">نتيجتك ' + best.score + '/' + best.total + '</span>' : '') +
        '</div>' +
        '<div class="actions"><a class="btn btn-primary btn-sm" href="#/session/' + s.id + '/test">' +
          (best ? 'إعادة الاختبار' : 'ابدأ الاختبار') + '</a></div>' +
      '</article>';
    }).join('') + '</div>';
  }

  /* ---------- جدولي ---------- */
  var ATT_LABEL = { present: 'حاضر', excused: 'غياب بعذر', absent: 'غياب بدون عذر' };
  var ATT_CLASS = { present: 'done', excused: 'pending', absent: 'missing' };

  function attOf(sessionId) {
    var list = (attCache && attCache.rows) || [];
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].session_id) === String(sessionId)) return list[i];
    }
    return null;
  }

  function ensureAttendance(cb) {
    if (attCache) { cb(); return; }
    var api = window.QUIZORA_API;
    if (!api || !api.myAttendance) { attCache = { rows: [] }; cb(); return; }
    api.myAttendance().then(function (rows) {
      attCache = { rows: rows || [] };
      cb();
    }).catch(function () {
      attCache = { rows: [] };
      cb();
    });
  }

  function renderSchedule() {
    if (!attCache) ensureAttendance(function () { if (route().view === 'schedule') renderSchedule(); });
    var app = document.getElementById('app');
    var rows = C.sessions.filter(function (s) { return s.phase === 'session'; }).map(function (s) {
      var p = sessionProgress(s);
      var isOpen = unlocked(s);
      var att = attOf(s.id);
      var stateCell = att
        ? '<span class="status ' + (ATT_CLASS[att.status] || 'pending') + '">' + esc(ATT_LABEL[att.status] || att.status) + '</span>'
        : p.done ? '<span class="status done">مكتملة</span>'
        : isOpen ? '<span class="status open">متاحة</span>'
        : '<span class="status locked">لم تفتح</span>';
      return '<tr class="' + (att && att.status !== 'present' ? 'is-leave' : '') + '">' +
        '<td>' + s.n + '</td>' +
        '<td>' + s.weekday + ' ' + arDate(s.date) + '</td>' +
        '<td>' + esc(s.time) + '</td>' +
        '<td>' + esc(s.subjectName) + '</td>' +
        '<td>' + esc(s.instructor) + '</td>' +
        '<td>' + stateCell + '</td>' +
        '<td>' + (isOpen && !s.missing && s.hasFile ? '<a class="btn btn-quiet btn-sm" href="#/session/' + s.id + '/material">المادة</a>' : '') + '</td>' +
      '</tr>';
    }).join('');

    app.innerHTML =
      '<div class="section-head"><div><h2>جدولي</h2>' +
      '<p>المجموعة ' + esc(C.group) + ' · ' + esc(C.meta.schedule) + ' · من ' + arDate(C.meta.firstDate) + ' إلى ' + arDate(C.meta.lastDate) + '</p></div></div>' +
      '<div class="panel"><div class="table-wrap"><table class="qz-table">' +
        '<thead><tr><th>اليوم</th><th>التاريخ</th><th>الوقت</th><th>المادة</th><th>المحاضر</th><th>الحالة</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table></div>' +
      
      '</div>';

    syncChrome();
  }

  /* ---------- المواد ---------- */
  function renderMaterials() {
    var app = document.getElementById('app');
    var bySubject = {};
    C.sessions.forEach(function (s) {
      if (s.phase !== 'session') return;
      (bySubject[s.subject] = bySubject[s.subject] || []).push(s);
    });
    var cards = Object.keys(bySubject).map(function (key) {
      var sub = C.subjects[key] || {};
      var list = bySubject[key];
      var items = list.map(function (s) {
        var p = sessionProgress(s);
        var isOpen = unlocked(s);
        return '<li class="qz-mat-row">' +
          '<span class="qz-mat-day">اليوم ' + s.n + '</span>' +
          '<span class="qz-mat-title">' + esc(s.title) + '</span>' +
          '<span class="qz-mat-pages">' + (s.pagesLabel ? s.pagesLabel : (s.hasFile ? 'ملف كامل' : 'بدون ملف')) + '</span>' +
          (p.material ? '<span class="status done">مقروءة</span>' : '') +
          (isOpen && s.hasFile ? '<a class="btn btn-quiet btn-sm" href="#/session/' + s.id + '/material">افتح</a>' : '<span class="muted">لم تفتح</span>') +
        '</li>';
      }).join('');
      var first = list.filter(function (s) { return s.hasFile; })[0];
      return '<article class="panel qz-subject-card" style="--c1:' + (sub.c1 || '#13315c') + ';--c2:' + (sub.c2 || '#3b6ea8') + '">' +
        '<div class="qz-subject-head">' +
          '<div><h3>' + esc(sub.name || key) + '</h3>' +
          '<p class="hint">' + esc(sub.book || '') + (sub.pages ? ' · ' + sub.pages + ' صفحة' : '') + '</p></div>' +
          (first ? '<a class="btn btn-secondary btn-sm" href="' + first.pdf + '" target="_blank" rel="noopener">' + I.open + ' الكتاب كامل</a>' : '') +
        '</div>' +
        '<ul class="qz-mat-list">' + items + '</ul>' +
      '</article>';
    }).join('');

    app.innerHTML =
      '<div class="section-head"><div><h2>المواد الدراسية</h2>' +
      '<p>كل مادة بجلساتها وملفها — نفس الملف اللي تفتحه من صفحة الجلسة.</p></div></div>' +
      (cards || '<div class="panel"><p class="hint">لا توجد مواد مسجلة لهذه المجموعة.</p></div>');
    syncChrome();
  }

  /* ---------- حضوري ---------- */
  function renderAttendance() {
    var app = document.getElementById('app');
    var api = window.QUIZORA_API;
    var t = me();

    function paint(rows) {
      var counts = { present: 0, excused: 0, absent: 0 };
      rows.forEach(function (r) { if (counts[r.status] !== undefined) counts[r.status]++; });
      var cards = ['present', 'excused', 'absent'].map(function (k) {
        return '<div class="stat-card"><div class="stat-num">' + counts[k] + '</div><div class="stat-label">' + ATT_LABEL[k] + '</div></div>';
      }).join('');
      var table = rows.length
        ? '<div class="table-wrap"><table class="qz-table att"><thead><tr><th>الجلسة</th><th>التاريخ</th><th>الحالة</th><th>ملاحظة</th></tr></thead><tbody>' +
          rows.map(function (r) {
            return '<tr><td>' + esc(r.title || ('جلسة ' + r.day_no)) + '</td><td>' + arDate(String(r.session_date).slice(0, 10)) +
              '</td><td><span class="status ' + (ATT_CLASS[r.status] || 'pending') + '">' + esc(ATT_LABEL[r.status] || r.status) +
              '</span></td><td>' + esc(r.note || '') + '</td></tr>';
          }).join('') + '</tbody></table></div>'
        : '<p class="hint">لا يوجد حضور مسجل بعد.</p>';
      app.innerHTML =
        '<div class="section-head"><div><h2>حضوري</h2>' +
        '<p>' + (t ? 'مسجل باسم <b>' + esc(myName()) + '</b> — كود ' + esc(t.code) : 'لم تدخل بكود بعد') + '</p></div></div>' +
        '<div class="stats-row">' + cards + '</div>' +
        '<div class="panel">' + table + '</div>';
      syncChrome();
    }

    if (!api || !api.myAttendance) { paint([]); return; }
    app.innerHTML = '<div class="panel"><p class="hint">جار التحميل…</p></div>';
    api.myAttendance().then(function (rows) {
      attCache = { rows: rows || [] };
      paint(rows || []);
    }).catch(function (e) {
      app.innerHTML = '<div class="panel"><h3 style="font-size:16px;margin-bottom:8px">تعذر التحميل</h3>' +
        '<p class="hint">' + esc(e && e.message ? e.message : 'خطأ غير معروف') + '</p></div>';
      syncChrome();
    });
  }
  /* ---------- عرض الجلسة ---------- */
  function renderSession(r) {
    var s = sessionById(r.id);
    var app = document.getElementById('app');
    if (!s) { app.innerHTML = '<div class="empty">الجلسة غير موجودة.</div>'; syncChrome(); return; }
    if (!unlocked(s)) {
      app.innerHTML = '<a class="back" href="#/">' + I.arrow + ' رجوع إلى الجلسات</a>' +
        '<div class="panel" style="text-align:center;padding:40px">' +
        '<div style="font-size:34px;margin-bottom:10px">' + I.lock + '</div>' +
        '<h2 style="font-size:20px;margin-bottom:8px">' + (s.openOverride === false ? 'هذه الجلسة مقفلة الآن' : 'هذه الجلسة لم تفتح بعد') + '</h2>' +
        '<p class="hint" style="justify-content:center">' + (s.openOverride === false ? 'يفتحها المدرب من لوحة المدرب — موعدها ' + arDate(s.date) + ' — ' + s.time : 'تفتح في ' + arDate(s.date) + ' — ' + s.time) + '</p>' +
        '<p style="margin-top:18px"><a class="btn btn-quiet" href="#/">رجوع إلى الجلسات</a></p></div>';
      syncChrome();
      return;
    }

    var p = sessionProgress(s);
    var isExamOnly = (s.phase === 'pre' || s.phase === 'post');
    var tabs = '' +
      '<div class="tabs">' +
        (s.hasFile ? '<button class="tab' + (r.tab === 'material' ? ' active' : '') + '" data-tab="material">' + I.book + ' مادة الجلسة</button>' : '') +
        (s.quiz.length ? '<button class="tab' + (r.tab === 'test' ? ' active' : '') + '" data-tab="test">' + I.quiz + ' ' + (isExamOnly ? 'الاختبار' : 'اختبار اليوم') + '</button>' : '') +
      '</div>';
    if (!s.hasFile && r.tab === 'material' && s.quiz.length) r = { view: 'session', id: s.id, tab: 'test' };

    var head = '' +
      '<a class="back" href="#/">' + I.arrow + ' رجوع إلى الجلسات</a>' +
      '<section class="session-head" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
        '<span class="hero-eyebrow" style="background:rgba(255,255,255,.2);border-color:rgba(255,255,255,.3)">' +
          (isExamOnly ? 'اختبار ' + (s.phase === 'pre' ? 'قبلي' : 'بعدي') : 'اليوم ' + s.n + ' · ' + s.weekday + ' ' + arDate(s.date)) +
          ' · ' + esc(s.subjectName) + '</span>' +
        '<h1>' + esc(s.title) + '</h1>' +
        '<p class="sub">' + esc(s.summary) + '</p>' +
        '<div class="meta-row">' +
          '<span>' + I.clock + ' ' + esc(s.time) + '</span>' +
          (s.hasBook ? '<span>' + I.book + ' صفحات الكتاب ' + s.pagesLabel + ' · ' + s.pageCount + ' صفحة</span>'
            : s.hasFile ? '<span>' + I.book + ' ملف المادة كامل</span>'
            : '<span>' + I.warn + ' لا يوجد ملف مادة لهذه الجلسة</span>') +
          '<span>' + I.user + ' ' + esc(s.instructor) + '</span>' +
          (p.best ? '<span>' + I.check + ' أفضل نتيجة ' + p.best.score + '/' + p.best.total + '</span>' : '') +
        '</div>' +
      '</section>';

    var panel = r.tab === 'test' ? testPanel(s, p) : materialPanel(s, p);

    app.innerHTML = head + '<div class="test-shell" style="max-width:100%">' + panel + '</div>';
    app.style.setProperty('--c1', s.c1);
    app.style.setProperty('--c2', s.c2);

    app.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { location.hash = '#/session/' + s.id + '/' + b.getAttribute('data-tab'); });
    });
    if (r.tab === 'test') bindTest(s, p);
    else bindMaterial(s);
    syncChrome();
  }

  /* رابط الملف: رقم الصفحة + مقاس الصفحة. كروم يحتاج zoom=page-fit مع page=N
     وإلا تجاهل رقم الصفحة وفتح الملف من أوله. */
  function pdfHref(s) {
    if (!s.pdf) return '';
    var frag = [];
    if (s.pdfPage) frag.push('page=' + encodeURIComponent(s.pdfPage));
    frag.push('zoom=page-fit');
    return s.pdf + '#' + frag.join('&');
  }

  /* ---------- المادة ---------- */
  function prematCard(s) {
    var pm = s.prematId ? sessionById(s.prematId) : null;
    if (!pm) {
      for (var k in (C.premat || {})) {
        var c = C.premat[k];
        if (Number(c.n) === 1000 + Number(s.n) && c.subject === s.subject) { pm = c; break; }
      }
    }
    if (!pm || !pm.quiz.length) return '';
    var best = L.bestScore(state, pm.id);
    return '<div class="panel qz-premat" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
      '<div class="qz-premat-in">' +
        '<div>' +
          '<h3>' + I.quiz + ' اختبار سريع قبل المادة</h3>' +
          '<p class="hint">' + pm.quiz.length + ' أسئلة · ' + pm.testMinutes + ' دقائق</p>' +
        '</div>' +
        '<div class="actions" style="margin:0">' +
          (best ? '<span class="score-pill">نتيجتك ' + best.score + '/' + best.total + '</span>' : '') +
          '<a class="btn btn-primary" href="#/session/' + pm.id + '/test">' + (best ? 'إعادة الاختبار القبلي' : 'ابدأ الاختبار القبلي') + '</a>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function materialPanel(s, p) {
    if (!s.hasFile) {
      return '' +
        '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
          '<div class="missing-panel">' +
            '<div class="missing-icon">' + I.warn + '</div>' +
            '<h2>لا يوجد ملف مادة لهذه الجلسة</h2>' +
            '<p>الجلسة ' + esc(s.subjectName) + ' — ' + s.weekday + ' ' + arDate(s.date) + '.<br>لو المفروض يكون لها كتاب، المدرب تربطه من صفحة إدارة الجلسات بزر «مادة».</p>' +
            (s.quiz.length ? '<a class="btn btn-primary" href="#/session/' + s.id + '/test">' + I.quiz + ' اختبار اليوم شغال</a>' : '') +
            '<a class="btn btn-quiet" href="#/">رجوع إلى الجلسات</a>' +
          '</div>' +
        '</div>';
    }
    var pagesLine = s.hasBook
      ? 'صفحات <b>' + s.pagesLabel + '</b> من ' + esc(C.subjects[s.subject].name) + ' · <b>' + s.pageCount + '</b> صفحة'
      : 'ملف المادة كامل · ' + esc(s.materialName || '');
    return prematCard(s) + '' +
      '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
        '<div class="reader-toolbar">' +
          '<div class="pages-count">' + pagesLine + '</div>' +
          '<div class="actions">' +
            '<button class="btn btn-quiet" id="toggleSearch">بحث في الكتاب</button>' +
            '<button class="btn btn-quiet" id="toggleSummary">تلخيص</button>' +
            '<a class="btn btn-quiet" id="openPdf" href="' + pdfHref(s) + '" target="_blank" rel="noopener">' + I.open + ' افتح الـ PDF في نافذة جديدة</a>' +
            '<a class="btn btn-quiet" href="' + s.pdf + '" download>' + I.download + ' تحميل</a>' +
            '<button class="btn btn-primary" id="finishMaterial">' + (p.material ? I.check + ' المادة مكتملة' : 'أنهيت المادة') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="book-panel" id="pdfSearchPanel" hidden>' +
          '<div class="book-search-row">' +
            '<textarea id="pdfSearch" rows="2" placeholder="كلمة أو جملة أو فقرة من الكتاب" autocomplete="off"></textarea>' +
            '<button class="btn btn-quiet" id="pdfSearchBtn">بحث</button>' +
            '<span class="book-msg" id="pdfSearchMsg"></span>' +
          '</div>' +
          '<div class="book-hits" id="pdfHits"></div>' +
        '</div>' +
        '<div class="book-panel" id="bookSummaryPanel" hidden>' +
          '<div class="book-summary" id="bookSummary"></div>' +
        '</div>' +
        '<div class="pdf-stage">' +
          '<iframe id="pdfFrame" src="' + pdfHref(s) + '" title="صفحات الجلسة"></iframe>' +
          '<div class="pdf-fallback">لو الصفحات ما ظهرتش جوه الإطار، استخدم زر <b>افتح الـ PDF في نافذة جديدة</b> فوق — بيفتح في قارئ المتصفح على طول.</div>' +
        '</div>' +
        (s.topics.length ? '<div class="topics" style="margin:14px 0 4px">' + s.topics.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
        '<div class="reader-foot">' +
          '<div class="hint">' + I.book + ' ' + (s.hasBook ? 'يفتح الملف عند أول صفحة في هذه الجلسة (' + s.pagesLabel + ') من كتاب ' + esc(C.subjects[s.subject].name) + '.' : 'الملف المربوط بهذه الجلسة.') + '</div>' +
          (s.quiz.length ? '<button class="btn btn-secondary" id="goTest">' + I.quiz + ' انتقلي إلى اختبار اليوم</button>' : '') +
        '</div>' +
      '</div>';
  }

  function bindBookTools(s) {
    var sPanel = document.getElementById('pdfSearchPanel');
    var mPanel = document.getElementById('bookSummaryPanel');
    var tSearch = document.getElementById('toggleSearch');
    var tSum = document.getElementById('toggleSummary');
    if (!sPanel || !mPanel) return;

    function jump(pg) {
      var url = s.pdf + '#page=' + encodeURIComponent(pg) + '&zoom=page-fit';
      var fr = document.getElementById('pdfFrame');
      /* قارئ الـ PDF في كروم ما بيتحركش لو اتغير الهاش وحده في نفس الملف،
         فلازم نعيد تحميل الإطار. الملف جاي من الكاش فما فيش تحميل جديد. */
      if (fr) {
        fr.src = 'about:blank';
        setTimeout(function () { fr.src = url; }, 40);
      }
      var op = document.getElementById('openPdf');
      if (op) op.href = url;
      var st = document.querySelector('.pdf-stage');
      if (st && st.scrollIntoView) st.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    function bindJumps(box) {
      Array.prototype.forEach.call(box.querySelectorAll('[data-page]'), function (b) {
        b.onclick = function () { jump(b.getAttribute('data-page')); };
      });
    }

    if (tSearch) tSearch.onclick = function () {
      var show = sPanel.hidden;
      sPanel.hidden = !show;
      tSearch.classList.toggle('is-on', show);
      if (show) {
        mPanel.hidden = true;
        if (tSum) tSum.classList.remove('is-on');
        var i = document.getElementById('pdfSearch');
        if (i) i.focus();
      }
    };
    if (tSum) tSum.onclick = function () {
      var show = mPanel.hidden;
      mPanel.hidden = !show;
      tSum.classList.toggle('is-on', show);
      if (show) { sPanel.hidden = true; if (tSearch) tSearch.classList.remove('is-on'); }
      if (!show) return;
      var box = document.getElementById('bookSummary');
      if (!window.QZ_PDFSEARCH) { box.innerHTML = '<div class="book-msg">التلخيص غير محمّل</div>'; return; }
      if (box.getAttribute('data-done') === '1') return;
      box.innerHTML = '<div class="book-msg">جار التحميل…</div>';
      window.QZ_PDFSEARCH.summary(s.pdf).then(function (sm) {
        if (!sm) { box.innerHTML = '<div class="book-msg">لا يوجد ملخص لهذا الكتاب</div>'; return; }
        box.innerHTML =
          '<h3>' + esc(sm.title || '') + '</h3>' +
          '<p class="bs-about">' + esc(sm.about || '') + '</p>' +
          (sm.for ? '<p class="bs-for"><b>لمين:</b> ' + esc(sm.for) + '</p>' : '') +
          '<div class="bs-topics">' + (sm.topics || []).map(function (t) {
            return '<button class="bs-topic" data-page="' + t.page + '"><span>' + esc(t.name) + '</span><b>ص ' + t.page + '</b></button>';
          }).join('') + '</div>';
        box.setAttribute('data-done', '1');
        bindJumps(box);
      }).catch(function () { box.innerHTML = '<div class="book-msg">تعذر تحميل الملخص</div>'; });
    };

    var si = document.getElementById('pdfSearch');
    var sb = document.getElementById('pdfSearchBtn');
    function runSearch() {
      var q = (si && si.value || '').trim();
      var box = document.getElementById('pdfHits');
      var msg = document.getElementById('pdfSearchMsg');
      if (!box) return;
      if (q.length < 2) { box.innerHTML = ''; if (msg) msg.textContent = ''; return; }
      if (!window.QZ_PDFSEARCH) { box.innerHTML = '<div class="book-msg">البحث غير محمّل</div>'; return; }
      if (msg) msg.textContent = '…';
      window.QZ_PDFSEARCH.search(s.pdf, q, 40).then(function (hits) {
        if (msg) msg.textContent = hits.length ? hits.length + ' صفحة' : 'مفيش نتيجة';
        box.innerHTML = hits.map(function (h) {
          return '<button class="book-hit" data-page="' + h.p + '"><b>ص ' + h.p + '</b><span>' +
            esc(h.pre) + '<mark>' + esc(h.hit) + '</mark>' + esc(h.post) + '</span></button>';
        }).join('');
        bindJumps(box);
      }).catch(function () { if (msg) msg.textContent = ''; box.innerHTML = '<div class="book-msg">تعذر تحميل الفهرس</div>'; });
    }
    if (sb) sb.onclick = runSearch;
    if (si) si.onkeydown = function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); runSearch(); } };
  }

  function bindMaterial(s) {
    bindBookTools(s);
    var fin = document.getElementById('finishMaterial');
    if (fin) fin.addEventListener('click', function () {
      if (L.materialDone(state, s.id)) { toast('المادة مسجلة كمقروءة'); return; }
      markMaterial(s);
    });
    var gt = document.getElementById('goTest');
    if (gt) gt.addEventListener('click', function () { location.hash = '#/session/' + s.id + '/test'; });
  }

  function markMaterial(s) {
    var st = state.sessions[String(s.id)] || (state.sessions[String(s.id)] = {});
    st.material = { done: true, at: new Date().toISOString() };
    saveJSON(STORE_KEY, state);
    toast('تم تسجيل المادة كمقروءة — تحرك شريط التقدم');
    render();
    if (window.QUIZORA_API && window.QUIZORA_API.markMaterial) {
      window.QUIZORA_API.markMaterial(s.id).catch(function (e) {
        toast('لم تحفظ علامة المادة على الخادم: ' + (e && e.message ? e.message : ''));
      });
    }
  }
  /* ---------- الاختبار ---------- */
  function testPanel(s, p) {
    if (!s.quiz.length) {
      return '' +
        '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
          '<div class="missing-panel">' +
            '<div class="missing-icon">' + I.warn + '</div>' +
            '<h2>الاختبار غير متاح الآن</h2>' +
            '<p>هذه الجلسة ليست مفتوحة للاختبار حاليا. تفتح في يومها، أو يفتحها المدرب من لوحة المدرب.</p>' +
            '<a class="btn btn-quiet" href="#/">رجوع إلى الجلسات</a>' +
          '</div>' +
        '</div>';
    }
    if (activeTest && activeTest.id === s.id) return questionPanel(s);
    if (lastResult && lastResult.sessionId === s.id) return resultPanel(s, lastResult.attempt);
    return testIntro(s, p);
  }

  function testIntro(s, p) {
    var last = p.best;
    var t = me();
    var name = myName();
    var fixed = !!(t && t.code && name);
    return '' +
      '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
        '<div class="test-intro">' +
          '<div class="big">' + I.quiz + '</div>' +
          '<h2>اختبار اليوم ' + s.n + ' — ' + esc(s.title) + '</h2>' +
          '<p>' + (s.hasBook ? 'الأسئلة من صفحات هذه الجلسة (' + s.pagesLabel + ') — ' : 'أسئلة هذه الجلسة — ') + esc(C.subjects[s.subject].name) + '.</p>' +
          '<div class="rules">' +
            '<div class="rule"><b>' + s.quiz.length + '</b><span>أسئلة اختيار من متعدد</span></div>' +
            (settings.timer
              ? '<div class="rule"><b>' + s.testMinutes + ' دقائق</b><span>مؤقت يبدأ مع أول سؤال</span></div>'
              : '<div class="rule"><b>بدون وقت</b><span>أوقف المدرب مؤقت الاختبار</span></div>') +
            '<div class="rule"><b>' + s.quiz.length + '</b><span>درجة، تظهر نتيجتك فورا</span></div>' +
          '</div>' +
          (last ? '<p class="hint" style="justify-content:center;margin-bottom:14px">' + I.check + ' أفضل نتيجة سابقة: ' + last.score + ' من ' + last.total + ' (' + arDate(String(last.at).slice(0, 10)) + ')</p>' : '') +
          '<label class="name-field">اسمك (يظهر في لوحة المدرب):' +
            '<input type="text" id="traineeName" placeholder="اكتب اسمك" value="' + esc(name) + '"' + (fixed ? ' readonly' : '') + '>' +
          '</label>' +
          '' +
          '<div class="actions" style="justify-content:center">' +
            '<button class="btn btn-primary" id="startTest">' + I.quiz + ' ابدئي الاختبار</button>' +
            (s.hasFile ? '<button class="btn btn-quiet" id="backMaterial">' + I.book + ' رجوع إلى المادة</button>' : '') +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function questionPanel(s) {
    var q = s.quiz[activeTest.index];
    var letters = ['أ', 'ب', 'ج', 'د'];
    var dots = s.quiz.map(function (_, i) {
      var cls = 'q-dot';
      if (i === activeTest.index) cls += ' current';
      else if (activeTest.answers[i] !== null && activeTest.answers[i] !== undefined) cls += ' answered';
      return '<span class="' + cls + '"></span>';
    }).join('');
    var opts = q.options.map(function (o, i) {
      var sel = activeTest.answers[activeTest.index] === i ? ' selected' : '';
      return '<button class="option' + sel + '" data-opt="' + i + '"><span class="letter">' + letters[i] + '</span><span>' + esc(o) + '</span></button>';
    }).join('');
    var timerHtml = settings.timer
      ? '<div class="timer" id="timerBox">' +
          '<div class="timer-ring" id="timerRing"><span id="timerRingTxt">' + s.testMinutes + '</span></div>' +
          '<div><div class="timer-label">الوقت المتبقي</div><div class="timer-value" id="timerValue">' + pad2(s.testMinutes) + ':00</div></div>' +
        '</div>'
      : '<div class="timer-off" id="timerOff">' + I.clock + ' بدون وقت محدد <span>أوقف المدرب مؤقت الاختبار</span></div>';

    return '' +
      '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
        '<div class="test-top">' +
          '<div class="q-progress">السؤال <b>' + (activeTest.index + 1) + '</b> من <b>' + s.quiz.length + '</b> · اليوم ' + s.n + '</div>' +
          timerHtml +
        '</div>' +
        '<div class="q-dots">' + dots + '</div>' +
        '<div class="question">' + esc(q.q) + '</div>' +
        '<div class="options" id="options">' + opts + '</div>' +
        '<div class="test-nav">' +
          '<button class="btn btn-quiet" id="prevQ"' + (activeTest.index === 0 ? ' disabled' : '') + '>السؤال السابق</button>' +
          '<button class="btn btn-primary" id="nextQ">' + (activeTest.index === s.quiz.length - 1 ? 'أنهي الاختبار وأظهري النتيجة' : 'السؤال التالي') + '</button>' +
        '</div>' +
      '</div>';
  }

  function startTest(s) {
    activeTest = {
      id: s.id,
      index: 0,
      answers: new Array(s.quiz.length).fill(null),
      startedAt: Date.now(),
      deadline: settings.timer ? Date.now() + s.testMinutes * 60 * 1000 : null
    };
    saveJSON(TEST_KEY, activeTest);
    render();
  }

  function bindTest(s, p) {
    var nameInput = document.getElementById('traineeName');
    if (nameInput) nameInput.addEventListener('input', function () {
      if (nameInput.readOnly) return;
      setMyName(nameInput.value);
    });
    var start = document.getElementById('startTest');
    if (start) start.addEventListener('click', function () {
      var n = document.getElementById('traineeName');
      if (n && !n.readOnly) setMyName(n.value);
      if (!String(myName() || '').trim() || String(myName()).trim().length < 2) {
        toast('اكتب اسمك أولا');
        if (n) n.focus();
        return;
      }
      startTest(s);
    });
    var bm = document.getElementById('backMaterial');
    if (bm) bm.addEventListener('click', function () { location.hash = '#/session/' + s.id + '/material'; });

    if (!activeTest || activeTest.id !== s.id) {
      var retry0 = document.getElementById('retryTest');
      if (retry0) retry0.addEventListener('click', function () { lastResult = null; startTest(s); });
      var back0 = document.getElementById('backList');
      if (back0) back0.addEventListener('click', function () { location.hash = '#/'; });
      var exp0 = document.getElementById('exportResult');
      if (exp0) exp0.addEventListener('click', function () { exportResult(s, lastResult.attempt); });
      return;
    }

    document.querySelectorAll('[data-opt]').forEach(function (b) {
      b.addEventListener('click', function () {
        activeTest.answers[activeTest.index] = Number(b.getAttribute('data-opt'));
        saveJSON(TEST_KEY, activeTest);
        render();
      });
    });
    var prev = document.getElementById('prevQ');
    var next = document.getElementById('nextQ');
    if (prev) prev.addEventListener('click', function () {
      if (activeTest.index > 0) { activeTest.index--; saveJSON(TEST_KEY, activeTest); render(); }
    });
    if (next) next.addEventListener('click', function () {
      if (activeTest.index < s.quiz.length - 1) {
        activeTest.index++;
        saveJSON(TEST_KEY, activeTest);
        render();
      } else submitTest(s);
    });
    startTimer(s);
  }

  var timerHandle = null;
  function startTimer(s) {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
    if (!settings.timer) return;
    var total = s.testMinutes * 60;
    function tick() {
      var left = Math.round((activeTest.deadline - Date.now()) / 1000);
      if (left < 0) left = 0;
      var v = document.getElementById('timerValue');
      var ring = document.getElementById('timerRing');
      var txt = document.getElementById('timerRingTxt');
      var box = document.getElementById('timerBox');
      if (!v || !ring) { clearInterval(timerHandle); timerHandle = null; return; }
      v.textContent = L.fmtClock(left);
      var deg = Math.max(0, Math.min(360, 360 * left / total));
      ring.style.setProperty('--deg', deg + 'deg');
      if (txt) txt.textContent = Math.ceil(left / 60);
      if (left <= 60 && box) box.classList.add('warn');
      if (left === 0) { clearInterval(timerHandle); timerHandle = null; submitTest(s, true); }
    }
    tick();
    timerHandle = setInterval(tick, 1000);
  }

  function submitTest(s, timedOut) {
    if (!activeTest || activeTest.id !== s.id) return;
    var startedAt = new Date(activeTest.startedAt).toISOString();
    var answers = activeTest.answers.slice();
    var payload = {
      sessionId: s.id,
      name: myName() || '',
      seconds: Math.round((Date.now() - activeTest.startedAt) / 1000),
      timedOut: !!timedOut,
      startedAt: startedAt,
      answers: s.quiz.map(function (q, i) { return { question_id: q.id, chosen: answers[i] }; })
    };
    var attempt = {
      score: L.scoreQuiz(s.quiz, answers),
      total: s.quiz.length,
      at: new Date().toISOString(),
      seconds: payload.seconds,
      answers: answers,
      timedOut: !!timedOut,
      name: payload.name,
      pending: true
    };
    lastResult = { sessionId: s.id, attempt: attempt };
    activeTest = null;
    try { localStorage.removeItem(TEST_KEY); } catch (e) {}
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
    render();

    if (!window.QUIZORA_API) { attempt.pending = false; attempt.failed = true; attempt.error = 'لا يوجد اتصال بقاعدة البيانات'; render(); return; }
    window.QUIZORA_API.submitAttempt(payload).then(function (res) {
      attempt.score = res.score;
      attempt.total = res.total;
      attempt.at = res.at || attempt.at;
      attempt.pending = false;
      attempt.saved = true;
      attempt.serverId = res.id;
      var st = state.sessions[String(s.id)] || (state.sessions[String(s.id)] = {});
      if (!Array.isArray(st.attempts)) st.attempts = [];
      st.attempts.push({
        serverId: res.id, score: res.score, total: res.total, at: attempt.at,
        seconds: attempt.seconds, answers: answers, timedOut: attempt.timedOut, name: attempt.name
      });
      saveJSON(STORE_KEY, state);
      render();
    }).catch(function (err) {
      attempt.pending = false;
      attempt.failed = true;
      attempt.error = (err && err.message) ? err.message : 'خطأ غير معروف';
      render();
    });
  }

  /* ---------- تصدير النتيجة ---------- */
  function exportFileName(s, attempt) {
    var pct = Math.round(attempt.score / attempt.total * 100);
    var stamp = (attempt.at || new Date().toISOString()).slice(0, 10).replace(/-/g, '');
    return 'quizora-' + C.group + '-s' + pad2(s.n) + '-' + attempt.score + 'of' + attempt.total + '-' + pct + 'pct-' + stamp + '.txt';
  }

  function resultFileText(s, attempt) {
    var pct = Math.round(attempt.score / attempt.total * 100);
    var letters = ['أ', 'ب', 'ج', 'د'];
    var when = new Date(attempt.at);
    var lines = [];
    lines.push('كويزورا — نتيجة اختبار');
    lines.push('========================');
    lines.push('المجموعة: ' + C.group);
    lines.push('المتدرب: ' + (attempt.name ? attempt.name : 'غير مذكور'));
    lines.push('المادة: ' + C.subjects[s.subject].name);
    lines.push('الجلسة: اليوم ' + s.n + ' — ' + s.title);
    lines.push('تاريخ الجلسة: ' + s.date);
    lines.push('النتيجة: ' + attempt.score + ' من ' + attempt.total + ' (' + pct + '%)');
    lines.push('زمن الحل: ' + L.fmtClock(attempt.seconds));
    lines.push('حالة المؤقت: ' + (attempt.timedOut ? 'انتهى الوقت قبل الإنهاء' : 'أنهى المتدرب قبل انتهاء الوقت'));
    lines.push('وقت الإنهاء: ' + when.getFullYear() + '-' + pad2(when.getMonth() + 1) + '-' + pad2(when.getDate()) +
      ' ' + pad2(when.getHours()) + ':' + pad2(when.getMinutes()));
    lines.push('');
    lines.push('تفصيل الأسئلة:');
    s.quiz.forEach(function (q, i) {
      var chosen = attempt.answers[i];
      var ok = chosen === q.answer;
      lines.push((i + 1) + ') ' + (ok ? 'صحيحة' : 'خطأ') + ' — ' + q.q + ' (' + q.page + ')');
      lines.push('   إجابة المتدرب: ' + (chosen === null || chosen === undefined ? 'لم يجب' : letters[chosen] + ' — ' + q.options[chosen]));
      if (!ok) lines.push('   الإجابة الصحيحة: ' + letters[q.answer] + ' — ' + q.options[q.answer]);
    });
    return lines.join('\r\n');
  }

  function exportResult(s, attempt) {
    try {
      var text = '\ufeff' + resultFileText(s, attempt);
      var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = exportFileName(s, attempt);
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 1500);
      toast('نزل ملف النتيجة — أرسله للمدرب');
    } catch (e) {
      toast('لم يتم التنزيل تلقائيا. جرب متصفحا آخر.');
    }
  }

  function resultPanel(s, attempt) {
    var pct = Math.round(attempt.score / attempt.total * 100);
    var ring = pct >= 80 ? '#13315c' : pct >= 50 ? '#d97706' : '#e11d48';
    var verdict = pct === 100 ? 'درجة كاملة. أداء ممتاز.' : pct >= 80 ? 'نتيجة قوية. راجع الأسئلة اللي أخطأت فيها بس.' :
      pct >= 50 ? 'نتيجة مقبولة. أعد قراءة صفحات الأسئلة اللي أخطأت فيها وبعدين حاول تاني.' :
      'تحتاج مراجعة للمادة قبل إعادة المحاولة.';
    var letters = ['أ', 'ب', 'ج', 'د'];
    var review = s.quiz.map(function (q, i) {
      var chosen = attempt.answers[i];
      var ok = chosen === q.answer;
      return '<div class="review-item">' +
        '<div class="rq"><span class="badge ' + (ok ? 'ok' : 'no') + '">' + (ok ? 'صحيحة' : 'خطأ') + '</span><span>' + (i + 1) + '. ' + esc(q.q) + '</span></div>' +
        '<div class="ans">إجابتك: ' + (chosen === null || chosen === undefined ? 'لم تجب' : letters[chosen] + ' — ' + esc(q.options[chosen])) + '</div>' +
        (!ok ? '<div class="ans">الإجابة الصحيحة: <b>' + letters[q.answer] + ' — ' + esc(q.options[q.answer]) + '</b></div>' : '') +
        '<div class="why">' + esc(q.note) + ' <span style="opacity:.75">(' + esc(q.page) + ')</span></div>' +
      '</div>';
    }).join('');

    return '' +
      '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
        '<div class="result">' +
          '<div class="score-ring" style="--pct:' + pct + ';--ring:' + ring + '">' +
            '<div class="score-in"><b>' + attempt.score + '/' + attempt.total + '</b><span>' + pct + '%</span></div>' +
          '</div>' +
          '<h2>' + (pct >= 50 ? 'أنجزتي اختبار اليوم ' + s.n : 'تحتاج مراجعة') + '</h2>' +
          '<p class="verdict">' + verdict + (attempt.timedOut ? ' (انتهى الوقت قبل الإنهاء)' : '') + '</p>' +
          '<p class="hint" style="justify-content:center;margin-bottom:6px">' +
            (attempt.pending ? 'جار حفظ النتيجة في قاعدة البيانات…'
              : attempt.saved ? I.check + ' حفظت النتيجة في قاعدة البيانات ووصلت إلى لوحة المدرب.'
              : attempt.failed ? I.warn + ' لم تُحفظ النتيجة: ' + esc(attempt.error || '') + ' — أرسل ملف النتيجة للمدرب.'
              : '') +
          '</p>' +
          '<div class="rules" style="margin-bottom:18px">' +
            '<div class="rule"><b>' + attempt.score + '</b><span>إجابات صحيحة</span></div>' +
            '<div class="rule"><b>' + (attempt.total - attempt.score) + '</b><span>إجابات خاطئة</span></div>' +
            '<div class="rule"><b>' + L.fmtClock(attempt.seconds) + '</b><span>زمن الحل</span></div>' +
          '</div>' +
          '<div class="actions" style="justify-content:center">' +
            '<button class="btn btn-primary" id="exportResult">' + I.download + ' صدر نتيجتي كملف</button>' +
            '<button class="btn btn-secondary" id="retryTest">إعادة الاختبار</button>' +
            '<button class="btn btn-quiet" id="backList">رجوع إلى الجلسات</button>' +
          '</div>' +
        '</div>' +
        '<div class="section-head" style="margin:26px 0 10px"><div><h2 style="font-size:17px">مراجعة الأسئلة</h2>' +
        '<p>الإجابة الصحيحة مع موضعها في كتاب ' + esc(C.subjects[s.subject].name) + '.</p></div></div>' +
        '<div class="review">' + review + '</div>' +
      '</div>';
  }

  /* ---------- الرسم الرئيسي ---------- */
  function render() {
    var r = route();
    if (r.view === 'session') renderSession(r);
    else if (r.view === 'schedule') renderSchedule();
    else if (r.view === 'materials') renderMaterials();
    else if (r.view === 'attendance') renderAttendance();
    else renderList();
    syncChrome();
  }

  /* ---------- معاينة المدرب ---------- */
  function initPreviewControls() {
    var bar = document.getElementById('previewBar');
    var input = document.getElementById('previewDate');
    var op = document.getElementById('openPreview');
    if (op) op.addEventListener('click', function () { preview.on = true; saveJSON(PREVIEW_KEY, preview); render(); });
    var hide = document.getElementById('previewHide');
    if (hide) hide.addEventListener('click', function () { if (bar) bar.hidden = true; });
    if (input) input.addEventListener('change', function () {
      preview.on = true;
      preview.date = input.value || L.isoDate(new Date());
      saveJSON(PREVIEW_KEY, preview);
      render();
    });
    var timerToggle = document.getElementById('timerToggle');
    if (timerToggle) timerToggle.addEventListener('change', function () {
      settings.timer = !!timerToggle.checked;
      saveJSON(SETTINGS_KEY, settings);
      if (!settings.timer && timerHandle) { clearInterval(timerHandle); timerHandle = null; }
      if (activeTest && activeTest.deadline) {
        activeTest.deadline = settings.timer ? Date.now() + (sessionById(activeTest.id) || {}).testMinutes * 60 * 1000 : null;
        saveJSON(TEST_KEY, activeTest);
      }
      render();
    });
    var reset = document.getElementById('previewReset');
    if (reset) reset.addEventListener('click', function () {
      state = { sessions: {} };
      activeTest = null;
      lastResult = null;
      saveJSON(STORE_KEY, state);
      try { localStorage.removeItem(TEST_KEY); } catch (e) {}
      toast('صفرت بيانات المتدرب');
      render();
    });
  }

  /* ---------- الإقلاع ---------- */
  function boot() {
    var q = new URLSearchParams(location.search);
    if (q.get('today')) { preview = { on: true, date: q.get('today') }; saveJSON(PREVIEW_KEY, preview); }
    if (q.get('timer') === '0' || q.get('timer') === '1') {
      settings.timer = q.get('timer') === '1';
      saveJSON(SETTINGS_KEY, settings);
    }
    initPreviewControls();

    window.addEventListener('hashchange', function () {
      var r = route();
      if (lastResult && (r.view !== 'session' || r.id !== lastResult.sessionId || r.tab !== 'test')) lastResult = null;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    ensureShell();
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
