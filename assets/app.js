/* كويزورا — بوابة المتدربين (نسخة G1 الكاملة: خمس مواد، خمس عشرة جلسة) */
(function () {
  'use strict';

  var C = window.COURSE;
  var L = window.QUIZORA_LOGIC;
  var STORE_KEY = 'quizora-course-state-v1';
  var TEST_KEY = 'quizora-course-test-v1';
  var PREVIEW_KEY = 'quizora-course-preview-v1';
  var SETTINGS_KEY = 'quizora-course-settings-v1';
  var NAME_KEY = 'quizora-course-name-v1';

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
    sound: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L13 19V5L7.5 9.5z"/><path d="M16.5 8.6a4.8 4.8 0 0 1 0 6.8"/></svg>',
    mute: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L13 19V5L7.5 9.5z"/><path d="M16.5 9.5l4.5 5M21 9.5l-4.5 5"/></svg>'
  };

  /* ---------- التخزين ---------- */
  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  var state = loadJSON(STORE_KEY, { sessions: {} });
  if (!state.sessions) state.sessions = {};
  var preview = loadJSON(PREVIEW_KEY, { on: false, date: null });
  var settings = loadJSON(SETTINGS_KEY, { timer: true });
  if (typeof settings.timer !== 'boolean') settings.timer = true;
  var traineeName = loadJSON(NAME_KEY, '');
  var activeTest = loadJSON(TEST_KEY, null);
  var SOUND_KEY = 'quizora-sound-v1';
  var soundOn = loadJSON(SOUND_KEY, true) !== false;

  /* ---------- مساعدات ---------- */
  function todayISO() {
    return preview.on && preview.date ? preview.date : L.isoDate(new Date());
  }
  function nowMinutes() {
    var d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }
  function unlocked(s) {
    /* قرار المدرب من قاعدة البيانات يسبق قاعدة التاريخ */
    if (s.openOverride === false) return false;
    if (s.openOverride === true) return true;
    return L.isUnlocked(s, todayISO(), nowMinutes(), C.meta.unlockRule);
  }
  /* هل يسمح المدرب بإعادة الاختبار لهذه الجلسة؟ */
  function canRetake(s) { return s.allowRetake !== false; }

  function arDate(iso) {
    var p = iso.split('-');
    return parseInt(p[2], 10) + ' ' + MONTHS[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function sessionById(id) {
    for (var i = 0; i < C.sessions.length; i++) if (C.sessions[i].id === Number(id)) return C.sessions[i];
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
  /* تهريب النص + عزل الكلمات اللاتينية حتى لا يختلط اتجاهها داخل النص العربي */
  function esc(s) {
    if (s === null || s === undefined) return '';
    var out = String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    return out.replace(/[A-Za-z][A-Za-z0-9.+#]*(?:[ \t]+[A-Za-z][A-Za-z0-9.+#]*)*/g, function (m) { return '<bdi dir="ltr">' + m + '</bdi>'; });
  }
  function nextSessionLine() {
    var t = todayISO();
    for (var i = 0; i < C.sessions.length; i++) {
      var s = C.sessions[i];
      if (s.date >= t) return 'الجلسة القادمة: اليوم ' + s.n + ' — ' + s.weekday + ' ' + arDate(s.date) + ' · ' + s.subjectShort;
    }
    return 'انتهت كل الجلسات المجدولة في هذا الكورس';
  }

  function sessionProgress(s) {
    var m = L.materialDone(state, s.id);
    var best = L.bestScore(state, s.id);
    return { material: m, best: best, done: m && !!best };
  }

  /* ---------- التوجيه ---------- */
  function route() {
    var h = location.hash.replace(/^#/, '');
    var m = h.match(/^\/session\/(\d+)(?:\/(material|test))?/);
    if (m) return { view: 'session', id: Number(m[1]), tab: m[2] || 'material' };
    return { view: 'list' };
  }

  /* ---------- الشريط العلوي / المعاينة ---------- */
  function syncChrome() {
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

  /* ---------- عرض القائمة ---------- */
  function renderList() {
    var app = document.getElementById('app');
    var prog = L.computeProgress(C, state);
    var done = prog.doneSessions;

    var subjectChips = Object.keys(C.subjects).filter(function (k) {
      return C.sessions.some(function (s) { return s.subject === k; });
    }).map(function (k) {
      var sub = C.subjects[k];
      var count = C.sessions.filter(function (s) { return s.subject === k; }).length;
      return '<span class="subject-chip" style="--sc:' + sub.c1 + ';--sc2:' + sub.c2 + '">' + esc(sub.name) +
        ' <b>' + count + '</b></span>';
    }).join('');

    var hero = '' +
      '<section class="hero">' +
        '<div class="hero-grid">' +
          '<div>' +
            '<span class="hero-eyebrow">' + I.book + ' المسار التدريبي · ' + esc(C.meta.course) + '</span>' +
            '<h1>' + esc(C.meta.program) + '</h1>' +
            '<p class="hero-sub">' + C.sessions.length + ' جلسة على ' + Object.keys(C.subjects).filter(function (k) {
              return C.sessions.some(function (s) { return s.subject === k; });
            }).length + ' مواد · لكل جلسة مادتها واختبارها · الجلسة تفتح في يومها.</p>' +
            '<div class="subject-chips">' + subjectChips + '</div>' +
            '<div class="hero-chips">' +
              '<span>' + I.user + ' المدربون: ' + esc(C.meta.instructors) + '</span>' +
              '<span>' + I.calendar + ' ' + esc(C.meta.schedule) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="progress-card">' +
            '<div class="progress-top"><b>' + prog.pct + '%</b><span>من الكورس</span></div>' +
            '<div class="progress-label">تقدمك في جلسات الكورس</div>' +
            '<div class="bar"><div class="bar-fill" style="width:' + prog.pct + '%"></div></div>' +
            '<div class="progress-legend"><span>' + done + ' من ' + prog.totalSessions + ' جلسات مكتملة</span><span>' + prog.pct + '%</span></div>' +
            '<div class="progress-stats">' +
              '<div class="pstat"><b>' + prog.materialCount + '/' + prog.totalSessions + '</b><span>مواد مقروءة</span></div>' +
              '<div class="pstat"><b>' + prog.testCount + '/' + prog.totalSessions + '</b><span>اختبارات مؤداة</span></div>' +
              '<div class="pstat"><b>' + (prog.average === null ? '—' : prog.average + '%') + '</b><span>متوسط الدرجات</span></div>' +
            '</div>' +
            (prog.totalSessions < C.sessions.length
              ? '<div class="progress-note">' + I.warn + ' جلسة ' + C.sessions.filter(function (s) { return s.missing; }).map(function (s) { return esc(s.subjectName); }).join(' و') + ' غير محسوبة في النسبة (لا كتاب لها في الحزمة)</div>'
              : '') +
            '<div class="next-session">' + I.calendar + ' <span>' + nextSessionLine() + '</span></div>' +
          '</div>' +
        '</div>' +
      '</section>';

    var cards = C.sessions.map(function (s) {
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
          ? '<div class="locked-note">' + I.lock + ' مقفلة الآن — يفتحها المدرب من إدارة المواهب</div>'
          : '<div class="locked-note">' + I.lock + ' تفتح في ' + arDate(s.date) + '</div>';
      } else if (s.missing) {
        actions = '<div class="locked-note missing-note">' + I.warn + ' لا يوجد كتاب لهذه المادة في الحزمة، لذلك لا مادة ولا اختبار.</div>';
      } else {
        var primaryLabel = p.material ? 'متابعة المادة' : 'افتح المادة';
        var testLabel = p.best ? (canRetake(s) ? 'إعادة الاختبار' : 'عرض النتيجة') : 'اختبار اليوم';
        actions = '<div class="actions">' +
          '<button class="btn btn-primary" data-go="#/session/' + s.id + '/material">' + I.book + ' ' + primaryLabel + '</button>' +
          '<button class="btn btn-secondary" data-go="#/session/' + s.id + '/test">' + I.quiz + ' ' + testLabel + '</button>' +
          '</div>';
      }

      var scoreHtml = s.missing
        ? '<span class="test-badge">' + I.warn + ' بدون مادة أو أسئلة</span>'
        : (p.best
          ? '<span class="score-pill">أفضل نتيجة ' + p.best.score + '/' + p.best.total + '</span>'
          : '<span class="test-badge">' + I.quiz + ' اختبار اليوم <b>' + s.quiz.length + ' أسئلة · ' + C.meta.testMinutes + ' دقائق</b></span>');

      var metaRows = '' +
        '<div>' + I.calendar + ' <span>' + s.weekday + ' ' + arDate(s.date) + '</span></div>' +
        '<div>' + I.clock + ' <span>' + s.time + '</span></div>' +
        '<div>' + I.book + ' <span>' + esc(C.subjects[s.subject].name) + (s.pagesLabel ? ' · ' + s.pagesLabel : (s.pdf ? ' · مادة PDF' : ' · بدون كتاب')) + '</span></div>' +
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
            '<div class="card-cover"><span class="cv-mat">' + I.book + ' ' + esc(s.subjectName) + '</span><span class="cv-ins">' + I.user + ' ' + esc(s.instructor) + '</span></div>' +
            (s.summary ? '<p class="summary">' + esc(s.summary) + '</p>' : '') +
            '<div class="meta">' + metaRows + '</div>' +
            (s.topics.length ? '<div class="topics">' + s.topics.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
            '<div class="card-foot">' + scoreHtml + '</div>' +
            actions +
          '</div>' +
        '</article>';
    }).join('');

    app.innerHTML = hero +
      '<div class="section-head"><div><h2>جلساتك المجدولة</h2>' +
      '<p>المجموعة ' + esc(C.group) + ' · ' + C.sessions.length + ' جلسة على ' + Object.keys(C.subjects).filter(function (k) {
        return C.sessions.some(function (s) { return s.subject === k; });
      }).length + ' مواد · من ' + arDate(C.sessions[0].date) + ' إلى ' + arDate(C.sessions[C.sessions.length - 1].date) + '</p></div>' +
      '<div class="hint">' + I.clock + ' مدة كل جلسة 45 دقيقة + اختبار 10 دقائق</div></div>' +
      '<div class="grid">' + cards + '</div>';

    bindGo(app);
    syncChrome();
  }

  function bindGo(root) {
    root.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () { location.hash = b.getAttribute('data-go'); });
    });
  }

  /* ---------- عرض الجلسة ---------- */
  function renderSession(r) {
    var s = sessionById(r.id);
    var app = document.getElementById('app');
    if (!s) { app.innerHTML = '<div class="empty">الجلسة غير موجودة.</div>'; return; }
    if (!unlocked(s)) {
      app.innerHTML = '<a class="back" href="#/">' + I.arrow + ' رجوع إلى الجلسات</a>' +
        '<div class="panel" style="text-align:center;padding:40px">' +
        '<div style="font-size:34px;margin-bottom:10px">' + I.lock + '</div>' +
        '<h2 style="font-size:20px;margin-bottom:8px">' + (s.openOverride === false ? 'هذه الجلسة مقفلة الآن' : 'هذه الجلسة لم تفتح بعد') + '</h2>' +
        '<p class="hint" style="justify-content:center">' + (s.openOverride === false ? 'يفتحها المدرب من إدارة المواهب — موعدها ' + arDate(s.date) + ' — ' + s.time : 'تفتح في ' + arDate(s.date) + ' — ' + s.time) + '</p>' +
        '<p style="margin-top:18px"><a class="btn btn-quiet" href="#/">رجوع إلى الجلسات</a></p></div>';
      syncChrome();
      return;
    }

    var p = sessionProgress(s);

    var head = '' +
      '<a class="back" href="#/">' + I.arrow + ' رجوع إلى الجلسات</a>' +
      '<section class="session-head" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
        '<span class="hero-eyebrow" style="background:rgba(255,255,255,.2);border-color:rgba(255,255,255,.3)">اليوم ' + s.n + ' · ' + s.weekday + ' ' + arDate(s.date) + ' · ' + esc(s.subjectName) + '</span>' +
        '<h1>' + esc(s.title) + '</h1>' +
        '<p class="sub">' + esc(s.summary) + '</p>' +
        '<div class="meta-row">' +
          '<span>' + I.clock + ' ' + s.time + '</span>' +
          (s.missing ? '<span>' + I.warn + ' لا يوجد كتاب لهذه المادة في الحزمة</span>'
            : (s.pagesLabel ? '<span>' + I.book + ' صفحات الكتاب ' + s.pagesLabel + ' · ' + s.pageCount + ' صفحة</span>'
              : '<span>' + I.book + ' مادة PDF مرفوعة</span>')) +
          '<span>' + I.user + ' ' + esc(s.instructor) + '</span>' +
          (p.best ? '<span>' + I.check + ' أفضل نتيجة ' + p.best.score + '/' + p.best.total + '</span>' : '') +
        '</div>' +
      '</section>' +
      '<div class="tabs">' +
        '<button class="tab' + (r.tab === 'material' ? ' active' : '') + '" data-tab="material">' + I.book + ' مادة الجلسة</button>' +
        '<button class="tab' + (r.tab === 'test' ? ' active' : '') + '" data-tab="test">' + I.quiz + ' اختبار اليوم</button>' +
      '</div>';

    var panel = r.tab === 'material' ? materialPanel(s, p) : testPanel(s, p);

    app.innerHTML = head + '<div class="test-shell" style="max-width:100%">' + panel + '</div>';
    app.style.setProperty('--c1', s.c1);
    app.style.setProperty('--c2', s.c2);

    app.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        location.hash = '#/session/' + s.id + '/' + b.getAttribute('data-tab');
      });
    });
    if (r.tab === 'material') bindMaterial(s);
    else bindTest(s, p);
    syncChrome();
  }

  /* ---------- المادة ---------- */
  /* ---------- ملفات PDF ---------- */
  /* جذر الموقع من وسم assets/config.js، فيحل مسار الملف من الجذر في أي صفحة */
  var PDF_ROOT = (function () {
    try {
      var els = document.querySelectorAll('script[src]');
      for (var i = 0; i < els.length; i++) {
        var src = els[i].src || '';
        if (/assets\/config\.js(\?.*)?$/.test(src)) return src.replace(/assets\/config\.js(\?.*)?$/, '');
      }
    } catch (e) {}
    try { return new URL('./', location.href).href; } catch (e) { return ''; }
  })();

  function pdfUrl(path, page) {
    if (!path) return '';
    var full = (/^(https?:)?\/\//i.test(path) || path.charAt(0) === '/') ? path : PDF_ROOT + path;
    return page ? full + '#page=' + page : full;
  }

  /* آيفون وآيباد وأندرويد لا يعرضون PDF داخل إطار: يفتح في نافذة جديدة */
  var PDF_NEW_TAB = (function () {
    var ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/i.test(ua)) return true;
    if (/Android/i.test(ua)) return true;
    if (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) return true;
    return false;
  })();

  function materialPanel(s, p) {
    if (s.missing) {
      return '' +
        '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
          '<div class="missing-panel">' +
            '<div class="missing-icon">' + I.warn + '</div>' +
            '<h2>لا توجد مادة لهذه الجلسة</h2>' +
            '<p>الجلسة ' + esc(s.subjectName) + ' — ' + s.weekday + ' ' + arDate(s.date) + '.</p>' +
            '<a class="btn btn-quiet" href="#/">رجوع إلى الجلسات</a>' +
          '</div>' +
        '</div>';
    }
    var file = pdfUrl(s.pdf);
    var atPage = pdfUrl(s.pdf, s.pdfPage);
    var pagesTitle = s.pagesLabel ? 'مادة الجلسة: صفحات ' + s.pagesLabel : 'مادة الجلسة';
    var pagesLine = s.pagesLabel
      ? 'صفحات <b>' + s.pagesLabel + '</b> من ' + esc(C.subjects[s.subject].name) + ' · <b>' + s.pageCount + '</b> صفحة'
      : '<b>' + esc(C.subjects[s.subject].name) + '</b> · مادة PDF';
    var openLink = '<a class="btn btn-quiet" href="' + atPage + '" target="_blank" rel="noopener">' + I.open + ' افتح PDF في نافذة جديدة</a>';
    var downloadLink = '<a class="btn btn-quiet" href="' + file + '" download>' + I.download + ' تحميل PDF</a>';
    var finishBtn = '<button class="btn btn-primary" id="finishMaterial">' + (p.material ? I.check + ' المادة مكتملة' : 'أنهيت المادة') + '</button>';
    var stage = PDF_NEW_TAB
      ? '<div class="pdf-open-card">' +
          '<div class="pdf-open-icon">' + I.book + '</div>' +
          '<h3>' + pagesTitle + '</h3>' +
          '<p>' + esc(C.subjects[s.subject].name) + (s.pagesLabel ? ' — ' + s.pageCount + ' صفحة تبدأ من الصفحة ' + s.firstPage : '') + '.</p>' +
          '<a class="btn btn-primary btn-open-pdf" href="' + atPage + '" target="_blank" rel="noopener">' + I.open + ' افتح المادة</a>' +
          '<div class="pdf-open-hint">' + I.book + (s.pagesLabel ? ' يفتح الملف في نافذة جديدة عند الصفحة ' + s.firstPage + '، ثم ترجعين إلى البوابة من زر الرجوع.' : ' يفتح الملف في نافذة جديدة، ثم ترجعين إلى البوابة من زر الرجوع.') + '</div>' +
        '</div>'
      : '<div class="pdf-stage">' +
          '<iframe id="pdfFrame" src="' + file + (s.pdfPage ? '#page=' + s.pdfPage + '&view=FitH' : '#view=FitH') + '" title="صفحات الجلسة"></iframe>' +
        '</div>';
    return '' +
      '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
        '<div class="mat-cover"><span>' + I.book + ' المادة: <b>' + esc(s.subjectName) + '</b></span><span>' + I.user + ' المدرب: <b>' + esc(s.instructor) + '</b></span></div>' +
        '<div class="reader-toolbar">' +
          '<div class="pages-count">' + pagesLine + '</div>' +
          '<div class="actions">' +
            (PDF_NEW_TAB ? downloadLink : openLink + downloadLink) +
            finishBtn +
          '</div>' +
        '</div>' +
        stage +
        (s.topics.length ? '<div class="topics" style="margin:14px 0 4px">' + s.topics.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
        '<div class="reader-foot">' +
          '<div class="hint">' + I.book + (s.pagesLabel ? ' يفتح الملف عند أول صفحة في هذه الجلسة (' + s.pagesLabel + ') من كتاب ' + esc(C.subjects[s.subject].name) + '.' : ' مادة الجلسة: ' + esc(C.subjects[s.subject].name) + '.') + '</div>' +
          '<button class="btn btn-secondary" id="goTest">' + I.quiz + ' انتقل إلى اختبار اليوم</button>' +
        '</div>' +
      '</div>';
  }

  function bindMaterial(s) {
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
    if (s.missing) {
      return '' +
        '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
          '<div class="missing-panel">' +
            '<div class="missing-icon">' + I.warn + '</div>' +
            '<h2>لا يوجد اختبار لهذه الجلسة</h2>' +
            '<p>الجلسة ' + esc(s.subjectName) + ' — ' + s.weekday + ' ' + arDate(s.date) + '.</p>' +
            '<a class="btn btn-quiet" href="#/">رجوع إلى الجلسات</a>' +
          '</div>' +
        '</div>';
    }
    if (!s.quiz.length) {
      return '' +
        '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
          '<div class="missing-panel">' +
            '<div class="missing-icon">' + I.warn + '</div>' +
            '<h2>الاختبار غير متاح الآن</h2>' +
            '<p>هذه الجلسة ليست مفتوحة للاختبار حاليا. تفتح في يومها، أو يفتحها المدرب من إدارة المواهب.</p>' +
            '<a class="btn btn-quiet" href="#/">رجوع إلى الجلسات</a>' +
          '</div>' +
        '</div>';
    }
    if (lastResult && lastResult.sessionId === s.id) return resultPanel(s, lastResult.attempt);
    if (!canRetake(s) && p.best) {
      if (activeTest && activeTest.id === s.id) {
        activeTest = null;
        try { localStorage.removeItem(TEST_KEY); } catch (e) {}
        if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
      }
      return resultPanel(s, p.best);
    }
    if (activeTest && activeTest.id === s.id) return questionPanel(s);
    return testIntro(s, p);
  }

  function testIntro(s, p) {
    var last = p.best;
    return '' +
      '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
        '<div class="test-intro">' +
          '<div class="big">' + I.quiz + '</div>' +
          '<h2>اختبار اليوم ' + s.n + ' — ' + esc(s.title) + '</h2>' +
          '<p>' + (s.pagesLabel ? 'الأسئلة من صفحات هذه الجلسة (' + s.pagesLabel + ')' : 'الأسئلة من هذه الجلسة') + ' — ' + esc(C.subjects[s.subject].name) + '.</p>' +
          '<div class="rules">' +
            '<div class="rule"><b>' + s.quiz.length + '</b><span>أسئلة متنوعة الأنواع</span></div>' +
            (settings.timer
              ? '<div class="rule"><b>' + C.meta.testMinutes + ' دقائق</b><span>مؤقت يبدأ مع أول سؤال</span></div>'
              : '<div class="rule"><b>بدون وقت</b><span>أوقف المدرب مؤقت الاختبار</span></div>') +
            '<div class="rule"><b>' + s.quiz.length + '</b><span>درجة، تظهر نتيجتك فورا</span></div>' +
          '</div>' +
          (last ? '<p class="hint" style="justify-content:center;margin-bottom:14px">' + I.check + ' أفضل نتيجة سابقة: ' + last.score + ' من ' + last.total + ' (' + arDate(last.at.slice(0, 10)) + ')</p>' : '') +
          '<label class="name-field">اسمك (يظهر في إدارة المواهب):' +
            '<input type="text" id="traineeName" placeholder="اكتب اسمك" value="' + esc(traineeName) + '">' +
          '</label>' +
          '<div class="actions" style="justify-content:center">' +
            '<button class="btn btn-primary" id="startTest">' + I.quiz + ' ابدأ الاختبار</button>' +
            '<button class="btn btn-quiet" id="backMaterial">' + I.book + ' رجوع إلى المادة</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* ---------------------------- أنواع الأسئلة ---------------------------- */
  var QTYPE_NAMES = {
    single: 'اختيار من متعدد', tf: 'صح أم خطأ', fill: 'أكمل الفراغ',
    order: 'رتب الخطوات', multi: 'اختيار متعدد الإجابات'
  };

  function orderSeq(q, v) {
    var n = (q.options || []).length;
    if (Array.isArray(v) && v.length === n) return v.slice();
    var base = [];
    for (var i = 0; i < n; i++) base.push(i);
    return base;
  }

  function isAnswered(q, v) {
    if (q.type === 'fill') return typeof v === 'string' && v.replace(/\s+/g, '') !== '';
    if (q.type === 'multi') return Array.isArray(v) && v.length > 0;
    if (q.type === 'order') return Array.isArray(v) && v.length === (q.options || []).length;
    return v !== null && v !== undefined;
  }

  function answerPayload(q, v) {    if (q.type === 'fill') return { question_id: q.id, text: typeof v === 'string' ? v : '' };
    if (q.type === 'multi' || q.type === 'order') {
      return { question_id: q.id, chosen: Array.isArray(v) ? v : [] };
    }
    return { question_id: q.id, chosen: (v === null || v === undefined) ? null : Number(v) };
  }

  /* نص مقروء لإجابة (إجابة المتدرب أو الإجابة الصحيحة) بأي نوع */
  function answerText(q, v) {
    var letters = ['أ', 'ب', 'ج', 'د', 'ه', 'و'];
    if (v === null || v === undefined) return 'لم يجب';
    if (typeof v === 'string' && v.replace(/\s+/g, '') === '') return 'لم يجب';
    if (Array.isArray(v) && !v.length) return 'لم يجب';
    if (q.type === 'fill') return String(v);
    if (q.type === 'multi') {
      return v.map(function (k) { return q.options[k]; }).join(' · ');
    }
    if (q.type === 'order') {
      return v.map(function (k, i) { return (i + 1) + ') ' + q.options[k]; }).join('   ');
    }
    return (letters[v] || (Number(v) + 1)) + ' — ' + q.options[v];
  }

  function correctText(q) { return answerText(q, q.answer); }

  /* الأسئلة التي تحتاج تأكيدا قبل كشف الإجابة (اختيار متعدد، كتابة، ترتيب) */
  function needsConfirm(q) {
    var t = q.type || 'single';
    return t === 'multi' || t === 'fill' || t === 'order';
  }

  /* مواضع الإجابة الصحيحة كأرقام */
  function correctSet(q) {
    if (q.type === 'multi' || q.type === 'order') {
      return (Array.isArray(q.answer) ? q.answer : []).map(Number);
    }
    return [Number(q.answer)];
  }

  /* تعليم الخيار بعد كشف الإجابة: المختار صحيح، المختار خطأ، والصحيح إن أخطأ */
  function optMark(q, k, v, rev) {
    if (!rev) return '';
    var right = correctSet(q).indexOf(Number(k)) >= 0;
    var chosen = Array.isArray(v) ? v.map(Number).indexOf(Number(k)) >= 0 : (v !== null && v !== undefined && Number(v) === Number(k));
    if (chosen) return right ? ' correct picked' : ' wrong picked';
    return right ? ' correct' : '';
  }

  function optionsHtml(q, v, rev) {
    if (q.type === 'tf') {
      var labels = (q.options && q.options.length === 2) ? q.options : ['صح', 'خطأ'];
      return '<div class="options tf-options">' + labels.map(function (o, k) {
        return '<button class="option' + (v === k ? ' selected' : '') + optMark(q, k, v, rev) + '" data-opt="' + k + '">' +
          '<span class="letter">' + (k === 0 ? '✓' : '✗') + '</span><span>' + esc(o) + '</span></button>';
      }).join('') + '</div>';
    }
    if (q.type === 'fill') {
      return '<div class="fill-box"><input type="text" id="fillInput" autocomplete="off" ' +
        'class="' + (rev ? (L.isCorrect(q, v) ? 'right' : 'wrong') : '') + '" ' +
        'placeholder="اكتب إجابتك" value="' + esc(typeof v === 'string' ? v : '') + '"></div>';
    }
    if (q.type === 'multi') {
      var chosen = Array.isArray(v) ? v : [];
      return '<div class="options multi-options">' + (q.options || []).map(function (o, k) {
        var sel = chosen.indexOf(k) >= 0;
        return '<button class="option' + (sel ? ' selected' : '') + optMark(q, k, v, rev) + '" data-multi="' + k + '">' +
          '<span class="letter">' + (sel ? '✓' : '') + '</span><span>' + esc(o) + '</span></button>';
      }).join('') + '</div>';
    }
    if (q.type === 'order') {
      var seq = orderSeq(q, v);
      return '<ol class="order-list' + (rev ? (L.isCorrect(q, v) ? ' right' : ' wrong') : '') + '">' + seq.map(function (idx, pos) {
        return '<li class="order-item"><span class="order-no">' + (pos + 1) + '</span>' +
          '<span class="order-text">' + esc(q.options[idx]) + '</span>' +
          '<button class="order-btn" data-move="up" data-pos="' + pos + '"' + (pos === 0 ? ' disabled' : '') + '>▲</button>' +
          '<button class="order-btn" data-move="down" data-pos="' + pos + '"' + (pos === seq.length - 1 ? ' disabled' : '') + '>▼</button>' +
          '</li>';
      }).join('') + '</ol>';
    }
    var letters = ['أ', 'ب', 'ج', 'د', 'ه', 'و'];
    return '<div class="options">' + (q.options || []).map(function (o, k) {
      return '<button class="option' + (v === k ? ' selected' : '') + optMark(q, k, v, rev) + '" data-opt="' + k + '">' +
        '<span class="letter">' + (letters[k] || (k + 1)) + '</span><span>' + esc(o) + '</span></button>';
    }).join('') + '</div>';
  }

  /* ---------- صوت الإجابة: نغمات مركبة داخل المتصفح، بلا ملفات ---------- */
  var audioCtxRef = null;
  function audioContext() {
    if (audioCtxRef) return audioCtxRef;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtxRef = new Ctx();
    } catch (e) { audioCtxRef = null; }
    return audioCtxRef;
  }

  function tone(ctx, freq, delay, dur, type, gain) {
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    var t0 = ctx.currentTime + (delay || 0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain || 0.22, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function playFeedback(ok) {
    if (!soundOn) return;
    var ctx = audioContext();
    if (!ctx) return;
    try { if (ctx.state === 'suspended' && ctx.resume) ctx.resume(); } catch (e) {}
    if (ok) {
      [523, 659, 784, 1047].forEach(function (f, i) {
        tone(ctx, f, i * 0.09, 0.16, 'triangle', 0.26);
        tone(ctx, f * 2, i * 0.09, 0.1, 'sine', 0.07);
      });
      tone(ctx, 1568, 0.42, 0.35, 'sine', 0.1);
    } else {
      tone(ctx, 180, 0, 0.25, 'sawtooth', 0.18);
      tone(ctx, 140, 0.1, 0.3, 'sawtooth', 0.15);
    }
  }

  /* ---------- موسيقى الخلفية: نفس نغمات النسخة القديمة ---------- */
  var LOOP_NOTES = [523, 659, 784, 659, 587, 740, 880, 740];
  var musicTimer = null, musicStep = 0, musicCtx = null;

  function musicNote() {
    if (!musicCtx || !soundOn) return;
    var f = LOOP_NOTES[musicStep % LOOP_NOTES.length];
    tone(musicCtx, f, 0, 0.2, 'triangle', 0.013);
    if (musicStep % 2 === 0) tone(musicCtx, f / 2, 0, 0.32, 'sine', 0.009);
    musicStep++;
  }

  function musicStart() {
    musicStop();
    if (!soundOn) return;
    musicCtx = audioContext();
    if (!musicCtx) return;
    try { if (musicCtx.state === 'suspended' && musicCtx.resume) musicCtx.resume(); } catch (e) {}
    musicStep = 0;
    musicTimer = setInterval(musicNote, 460);
  }

  function musicStop() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }

  /* الموسيقى تعمل فقط داخل الاختبار الجاري */
  function syncMusic(r) {
    var inTest = !!(r && r.view === 'session' && r.tab === 'test' && activeTest && activeTest.id === r.id);
    if (inTest) musicStart(); else musicStop();
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) musicStop();
    else syncMusic(route());
  });

  /* نغمة صغيرة عند اختيار بند أو تشغيل الصوت */
  function playTick() {
    if (!soundOn) return;
    var ctx = audioContext();
    if (!ctx) return;
    tone(ctx, 1050, 0, 0.05, 'square', 0.08);
  }

  /* نغمة إتمام الاختبار */
  function playFinish() {
    if (!soundOn) return;
    var ctx = audioContext();
    if (!ctx) return;
    [523, 659, 784, 1047].forEach(function (f, i) { tone(ctx, f, i * 0.14, 0.18, 'triangle', 0.24); });
  }

  /* نص الإجابة الصحيحة، يظهر تحت التغذية الراجعة عند الخطأ */
  function correctAnswerText(q) {
    if (q.type === 'fill') return q.answer === null || q.answer === undefined ? '' : String(q.answer);
    if (q.type === 'multi') return correctSet(q).map(function (i) { return (q.options || [])[i]; }).filter(Boolean).join(' · ');
    if (q.type === 'order') return correctSet(q).map(function (i) { return (q.options || [])[i]; }).filter(Boolean).join(' ← ');
    return (q.options || [])[Number(q.answer)] || '';
  }

  /* شرح السؤال بعد الإجابة، ويظهر فقط إذا كان للسؤال ملاحظة */
  function feedbackHtml(q, given) {
    var ok = L.isCorrect(q, given);
    var note = q.note ? String(q.note).trim() : '';
    var right = ok ? '' : correctAnswerText(q);
    return '<div class="q-feedback ' + (ok ? 'ok' : 'bad') + '">' +
      '<div class="q-feedback-head">' + (ok ? I.check + ' إجابة صحيحة' : I.warn + ' إجابة غير صحيحة') + '</div>' +
      (right ? '<div class="q-feedback-answer">الإجابة الصحيحة: ' + esc(right) + '</div>' : '') +
      (note ? '<div class="q-feedback-note">' + esc(note) + '</div>' : '') +
    '</div>';
  }

  function isRevealed() {
    return !!(activeTest && activeTest.revealed && activeTest.revealed[activeTest.index]);
  }

  function questionPanel(s) {
    var q = s.quiz[activeTest.index];
    var dots = s.quiz.map(function (qq, i) {
      var cls = 'q-dot';
      if (i === activeTest.index) cls += ' current';
      else if (isAnswered(qq, activeTest.answers[i])) cls += ' answered';
      return '<span class="' + cls + '"></span>';
    }).join('');
    var opts = optionsHtml(q, activeTest.answers[activeTest.index], isRevealed());
    var timerHtml = settings.timer
      ? '<div class="timer" id="timerBox">' +
          '<div class="timer-ring" id="timerRing"><span id="timerRingTxt">' + C.meta.testMinutes + '</span></div>' +
          '<div><div class="timer-label">الوقت المتبقي</div><div class="timer-value" id="timerValue">' + pad2(C.meta.testMinutes) + ':00</div></div>' +
        '</div>'
      : '<div class="timer-off" id="timerOff">' + I.clock + ' بدون وقت محدد <span>أوقف المدرب مؤقت الاختبار</span></div>';

    return '' +
      '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
        '<div class="test-top">' +
          '<div class="q-progress">السؤال <b>' + (activeTest.index + 1) + '</b> من <b>' + s.quiz.length + '</b> · اليوم ' + s.n +
            (q.type && q.type !== 'single' ? ' · <span class="qtype-chip">' + (QTYPE_NAMES[q.type] || '') + '</span>' : '') + '</div>' +
          '<div class="test-tools">' +
            timerHtml +
            '<button class="sound-toggle' + (soundOn ? '' : ' off') + '" id="soundToggle" aria-label="' + (soundOn ? 'إيقاف الصوت' : 'تشغيل الصوت') + '">' + (soundOn ? I.sound : I.mute) + '</button>' +

          '</div>' +
        '</div>' +
        '<div class="q-dots">' + dots + '</div>' +
        '<div class="question">' + esc(q.q) + '</div>' +
        '<div class="options" id="options">' + opts + '</div>' +
        (isRevealed() ? feedbackHtml(q, activeTest.answers[activeTest.index]) : '') +
        '<div class="test-nav">' +
          '<button class="btn btn-quiet" id="prevQ"' + (activeTest.index === 0 ? ' disabled' : '') + '>السؤال السابق</button>' +
          (isRevealed()
            ? '<button class="btn btn-primary" id="nextQ">' +
                (activeTest.index === s.quiz.length - 1 ? 'أنه الاختبار وأظهر النتيجة' : 'السؤال التالي') + '</button>'
            : (needsConfirm(q)
                ? '<button class="btn btn-primary" id="nextQ">تأكيد الإجابة</button>'
                : '<button class="btn btn-quiet" id="nextQ">تخطي السؤال</button>')) +
        '</div>' +
      '</div>';
  }

  function startTest(s) {
    if (!canRetake(s) && L.bestScore(state, s.id)) {
      toast('إعادة الاختبار غير مسموحة لهذه الجلسة');
      render();
      return;
    }
    activeTest = {
      id: s.id,
      index: 0,
      answers: new Array(s.quiz.length).fill(null),
      revealed: new Array(s.quiz.length).fill(false),
      startedAt: Date.now(),
      deadline: settings.timer ? Date.now() + C.meta.testMinutes * 60 * 1000 : null
    };
    saveJSON(TEST_KEY, activeTest);
    render();
  }

  function bindTest(s, p) {
    var nameInput = document.getElementById('traineeName');
    if (nameInput) nameInput.addEventListener('input', function () {
      traineeName = nameInput.value;
      saveJSON(NAME_KEY, traineeName);
    });
    var start = document.getElementById('startTest');
    if (start) start.addEventListener('click', function () {
      var n = document.getElementById('traineeName');
      if (n) { traineeName = n.value; saveJSON(NAME_KEY, traineeName); }
      if (!String(traineeName || '').trim() || String(traineeName).trim().length < 2) {
        toast('اكتب اسمك أولا (حرفان على الأقل) — النتيجة تسجل باسمك');
        if (n) n.focus();
        return;
      }
      startTest(s);
    });
    var bm = document.getElementById('backMaterial');
    if (bm) bm.addEventListener('click', function () { location.hash = '#/session/' + s.id + '/material'; });

    if (!activeTest || activeTest.id !== s.id) {
      var retry0 = document.getElementById('retryTest');
      if (retry0) retry0.addEventListener('click', function () {
        if (!canRetake(s)) return;
        lastResult = null; startTest(s);
      });
      var back0 = document.getElementById('backList');
      if (back0) back0.addEventListener('click', function () { location.hash = '#/'; });
      var exp0 = document.getElementById('exportResult');
      if (exp0) exp0.addEventListener('click', function () { exportResult(s, lastResult.attempt); });
      return;
    }

    var sndBtn = document.getElementById('soundToggle');
    if (sndBtn) sndBtn.addEventListener('click', function () {
      soundOn = !soundOn;
      saveJSON(SOUND_KEY, soundOn);
      if (soundOn) { playTick(); musicStart(); } else { musicStop(); }
      render();
    });

    document.querySelectorAll('[data-opt]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (isRevealed()) return;
        var q = s.quiz[activeTest.index];
        activeTest.answers[activeTest.index] = Number(b.getAttribute('data-opt'));
        if (!activeTest.revealed) activeTest.revealed = [];
        activeTest.revealed[activeTest.index] = true;
        saveJSON(TEST_KEY, activeTest);
        playFeedback(L.isCorrect(q, activeTest.answers[activeTest.index]));
        render();
      });
    });
    document.querySelectorAll('[data-multi]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (isRevealed()) return;
        var k = Number(b.getAttribute('data-multi'));
        var cur = activeTest.answers[activeTest.index];
        cur = Array.isArray(cur) ? cur.slice() : [];
        var at = cur.indexOf(k);
        if (at >= 0) cur.splice(at, 1); else cur.push(k);
        cur.sort(function (x, y) { return x - y; });
        activeTest.answers[activeTest.index] = cur;
        saveJSON(TEST_KEY, activeTest);
        playTick();
        render();
      });
    });
    document.querySelectorAll('[data-move]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (isRevealed()) return;
        var qq = s.quiz[activeTest.index];
        var seq = orderSeq(qq, activeTest.answers[activeTest.index]);
        var pos = Number(b.getAttribute('data-pos'));
        var to = b.getAttribute('data-move') === 'up' ? pos - 1 : pos + 1;
        if (to < 0 || to >= seq.length) return;
        var tmp = seq[pos]; seq[pos] = seq[to]; seq[to] = tmp;
        activeTest.answers[activeTest.index] = seq;
        saveJSON(TEST_KEY, activeTest);
        render();
      });
    });
    var fillEl = document.getElementById('fillInput');
    if (fillEl) {
      fillEl.addEventListener('input', function () {
        if (isRevealed()) return;
        activeTest.answers[activeTest.index] = fillEl.value;
        saveJSON(TEST_KEY, activeTest);
      });
      fillEl.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || isRevealed()) return;
        e.preventDefault();
        var qq = s.quiz[activeTest.index];
        activeTest.answers[activeTest.index] = fillEl.value;
        if (!activeTest.revealed) activeTest.revealed = [];
        activeTest.revealed[activeTest.index] = true;
        saveJSON(TEST_KEY, activeTest);
        playFeedback(L.isCorrect(qq, fillEl.value));
        render();
      });
    }
    var prev = document.getElementById('prevQ');
    var next = document.getElementById('nextQ');
    if (prev) prev.addEventListener('click', function () {
      if (activeTest.index > 0) { activeTest.index--; saveJSON(TEST_KEY, activeTest); render(); }
    });
    if (next) next.addEventListener('click', function () {
      var curQ = s.quiz[activeTest.index];
      if (!isRevealed() && needsConfirm(curQ)) {
        if (!activeTest.revealed) activeTest.revealed = [];
        activeTest.revealed[activeTest.index] = true;
        saveJSON(TEST_KEY, activeTest);
        playFeedback(L.isCorrect(curQ, activeTest.answers[activeTest.index]));
        render();
        return;
      }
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
    function tick() {
      var left = Math.round((activeTest.deadline - Date.now()) / 1000);
      if (left < 0) left = 0;
      var v = document.getElementById('timerValue');
      var ring = document.getElementById('timerRing');
      var txt = document.getElementById('timerRingTxt');
      var box = document.getElementById('timerBox');
      if (!v || !ring) { clearInterval(timerHandle); timerHandle = null; return; }
      v.textContent = L.fmtClock(left);
      var total = C.meta.testMinutes * 60;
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
    if (!canRetake(s) && L.bestScore(state, s.id)) {
      activeTest = null;
      try { localStorage.removeItem(TEST_KEY); } catch (e) {}
      if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
      musicStop();
      toast('إعادة الاختبار غير مسموحة لهذه الجلسة');
      render();
      return;
    }
    var startedAt = new Date(activeTest.startedAt).toISOString();
    var answers = activeTest.answers.slice();
    var payload = {
      sessionId: s.id,
      name: traineeName || '',
      seconds: Math.round((Date.now() - activeTest.startedAt) / 1000),
      timedOut: !!timedOut,
      startedAt: startedAt,
      answers: s.quiz.map(function (q, i) { return answerPayload(q, answers[i]); })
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
    musicStop();
    playFinish();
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

  var lastResult = null;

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
      var ok = L.isCorrect(q, chosen);
      lines.push((i + 1) + ') ' + (ok ? 'صحيحة' : 'خطأ') + ' — ' + q.q + ' (' + q.page + ')');
      lines.push('   إجابة المتدرب: ' + answerText(q, chosen));
      if (!ok) lines.push('   الإجابة الصحيحة: ' + correctText(q));
    });
    lines.push('');
    lines.push('هذا الملف أنشئ داخل البوابة على جهاز المتدرب، بدون إنترنت.');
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
      toast('نزل ملف النتيجة — أرسله للمدربة');
    } catch (e) {
      toast('لم يتم التنزيل تلقائيا. جرب متصفحا آخر.');
    }
  }

  var MASTERY = 70;

  function arNum(n) {
    try { return Number(n).toLocaleString('ar-EG'); } catch (e) { return String(n); }
  }

  function confettiHtml() {
    var colors = ['#0d9488', '#14b8a6', '#f59e0b', '#fb7185', '#6d28d9', '#22c55e'];
    var out = '';
    for (var i = 0; i < 40; i++) {
      var left = (i * 97) % 100;
      var delay = ((i * 137) % 900) / 1000;
      var dur = 2.6 + ((i * 53) % 120) / 100;
      var c = colors[i % colors.length];
      var w = 7 + (i % 4) * 2;
      out += '<span class="confetti-piece" style="left:' + left + '%;animation-delay:' + delay +
        's;animation-duration:' + dur + 's;background:' + c + ';width:' + w + 'px;height:' + Math.round(w * 1.6) +
        'px;transform:rotate(' + ((i * 37) % 360) + 'deg)"></span>';
    }
    return '<div class="confetti" aria-hidden="true">' + out + '</div>';
  }

  function gaugeHtml(pct, color) {
    var r = 54, c = 2 * Math.PI * r;
    var dash = Math.round(c * pct) / 100;
    return '<div class="gauge">' +
      '<svg viewBox="0 0 128 128" role="img" aria-label="' + arNum(pct) + ' بالمئة">' +
        '<circle class="gauge-track" cx="64" cy="64" r="' + r + '"></circle>' +
        '<circle class="gauge-bar" cx="64" cy="64" r="' + r + '" stroke="' + color +
          '" stroke-dasharray="' + dash + ' ' + Math.round(c) + '"></circle>' +
      '</svg>' +
      '<div class="gauge-in"><b>' + arNum(pct) + '%</b><span>النسبة</span></div>' +
    '</div>';
  }

  function chipsHtml(s, attempt) {
    return '<div class="q-chips">' + s.quiz.map(function (q, i) {
      var ok = L.isCorrect(q, attempt.answers[i]);
      return '<span class="q-chip ' + (ok ? 'ok' : 'no') + '">' + arNum(i + 1) + '</span>';
    }).join('') + '</div>';
  }

  function resultPanel(s, attempt) {
    var pct = Math.round(attempt.score / attempt.total * 100);
    var pass = pct >= MASTERY;
    var color = pass ? '#0f9d6b' : '#e11d48';
    var best = L.bestScore(state, s.id);
    var bestPct = best && best.total ? Math.round(best.score / best.total * 100) : pct;
    var testName = 'اختبار اليوم ' + arNum(s.n) + ' — ' + s.title;

    var review = s.quiz.map(function (q, i) {
      var chosen = attempt.answers[i];
      var ok = L.isCorrect(q, chosen);
      return '<div class="review-item">' +
        '<div class="rq"><span class="badge ' + (ok ? 'ok' : 'no') + '">' + (ok ? 'صحيحة' : 'خطأ') + '</span><span>' + (i + 1) + '. ' + esc(q.q) + '</span></div>' +
        '<div class="ans">إجابتك: ' + esc(answerText(q, chosen)) + '</div>' +
        (!ok ? '<div class="ans">الإجابة الصحيحة: <b>' + esc(correctText(q)) + '</b></div>' : '') +
        '<div class="why">' + esc(q.note) + ' <span style="opacity:.75">(' + esc(q.page) + ')</span></div>' +
      '</div>';
    }).join('');

    var saveLine = attempt.pending ? 'جار حفظ النتيجة في قاعدة البيانات…'
      : attempt.saved ? I.check + ' حفظت النتيجة في قاعدة البيانات ووصلت إلى إدارة المواهب.'
      : attempt.failed ? I.warn + ' لم تحفظ النتيجة: ' + esc(attempt.error || '') + ' — أرسل ملف النتيجة للمدربة.'
      : '';

    var stats = '' +
      '<div class="result-stats">' +
        '<div class="rstat"><b>' + arNum(attempt.score) + ' من ' + arNum(attempt.total) + '</b><span>الدرجة</span></div>' +
        '<div class="rstat"><b>' + arNum(pct) + '%</b><span>نسبة المحاولة</span></div>' +
        '<div class="rstat"><b>' + arNum(bestPct) + '%</b><span>أفضل نسبة</span></div>' +
        '<div class="rstat"><b>' + arNum(MASTERY) + '%</b><span>درجة الإتقان</span></div>' +
      '</div>';

    var hero = pass
      ? '<div class="result-hero pass">' +
          confettiHtml() +
          '<div class="result-eyebrow">النتيجة النهائية</div>' +
          '<h2>أحسنت! أتقنت الاختبار</h2>' +
          '<p class="result-test">' + esc(testName) + '</p>' +
          gaugeHtml(pct, color) +
          stats +
          chipsHtml(s, attempt) +
        '</div>'
      : '<div class="result-hero fail">' +
          '<div class="result-eyebrow">النتيجة النهائية</div>' +
          '<h2>لم تتجاوز درجة الإتقان</h2>' +
          '<p class="result-test">' + esc(testName) + '</p>' +
          gaugeHtml(pct, color) +
          stats +
          chipsHtml(s, attempt) +
        '</div>';

    var retake = canRetake(s);
    var retryBtn = retake
      ? '<button class="btn ' + (pass ? 'btn-secondary' : 'btn-primary') + '" id="retryTest">إعادة الاختبار</button>'
      : '';
    var exportBtn = '<button class="btn ' + (pass || !retake ? 'btn-primary' : 'btn-secondary') + '" id="exportResult">' +
      I.download + ' صدر نتيجتي كملف</button>';
    var actions = '<div class="actions" style="justify-content:center">' +
      (pass ? exportBtn + retryBtn : retryBtn + exportBtn) +
      '<button class="btn btn-quiet" id="backList">رجوع إلى الجلسات</button>' +
    '</div>';

    return '' +
      '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
        hero +
        '<div class="rules" style="margin:18px 0">' +
          '<div class="rule"><b>' + arNum(attempt.score) + '</b><span>إجابات صحيحة</span></div>' +
          '<div class="rule"><b>' + arNum(attempt.total - attempt.score) + '</b><span>إجابات خاطئة</span></div>' +
          '<div class="rule"><b>' + L.fmtClock(attempt.seconds) + '</b><span>زمن الحل</span></div>' +
        '</div>' +
        (saveLine ? '<p class="hint" style="justify-content:center;margin-bottom:10px">' + saveLine + '</p>' : '') +
        actions +
        '<p class="hint" style="justify-content:center;margin-top:12px">' + I.download + ' ملف نصي: الاسم والنتيجة وتفصيل الأسئلة.</p>' +
        '<div class="section-head" style="margin:26px 0 10px"><div><h2 style="font-size:17px">مراجعة الأسئلة</h2>' +
        '<p>الإجابة الصحيحة مع موضعها في كتاب ' + esc(C.subjects[s.subject].name) + '.</p></div></div>' +
        '<div class="review">' + review + '</div>' +
      '</div>';
  }

  /* ---------- الرسم الرئيسي ---------- */
  function render() {
    var r = route();
    if (r.view === 'session') renderSession(r);
    else renderList();
    syncChrome();
    syncMusic(r);
    paintInstructor();
  }

  /* ---------- دخول المدرب داخل صفحات المتدربين ---------- */
  function currentInstructor() {
    var api = window.QUIZORA_API;
    if (!api || !api.currentUser) return null;
    try { return api.currentUser(); } catch (e) { return null; }
  }

  var instrSessionId = null;

  function paintInstructor() {
    var app = document.getElementById('app');
    if (!app || !app.parentNode) return;
    var host = document.getElementById('instrBar');
    if (!host) {
      host = document.createElement('div');
      host.id = 'instrBar';
      app.parentNode.insertBefore(host, app);
    }
    var api = window.QUIZORA_API;
    var user = currentInstructor();
    var wantSignIn = false;
    try { wantSignIn = new URLSearchParams(location.search).get('instructor') === '1'; } catch (e) {}
    if (!user && !wantSignIn) { host.hidden = true; host.innerHTML = ''; return; }
    host.hidden = false;

    var r = route();
    var s = r.view === 'session' ? sessionById(r.id) : null;
    if (s) instrSessionId = s.id;
    if (instrSessionId === null || !sessionById(instrSessionId)) {
      instrSessionId = (C.sessions && C.sessions.length) ? C.sessions[0].id : null;
    }
    if (!s) s = sessionById(instrSessionId);
    var html = '<div class="instr-bar">';
    if (!user) {
      html += '<span class="instr-title">دخول المدرب</span>' +
        '<input type="email" id="instrEmail" placeholder="البريد الإلكتروني" autocomplete="username">' +
        '<input type="password" id="instrPass" placeholder="كلمة المرور" autocomplete="current-password">' +
        '<button class="btn instr-primary" id="instrLogin">دخول</button>' +
        '<button class="btn instr-quiet" id="instrClose">إغلاق</button>';
    } else {
      html += '<span class="instr-title">المدرب: <bdi dir="ltr">' + esc(user.email || '') + '</bdi></span>';
      if (api && api.setControl && C.sessions && C.sessions.length) {
        html += '<select id="instrSession" class="instr-select" aria-label="الجلسة">' +
          C.sessions.map(function (x) {
            return '<option value="' + x.id + '"' + (x.id === instrSessionId ? ' selected' : '') + '>' +
              'اليوم ' + arNum(x.n) + ' · ' + esc(x.title) + '</option>';
          }).join('') + '</select>';
        var on = s ? s.allowRetake !== false : true;
        html += '<span class="instr-state">إعادة الاختبار: <b>' + (on ? 'مسموح' : 'ممنوع') + '</b></span>' +
          '<button class="btn ' + (on ? 'instr-quiet' : 'instr-primary') + '" data-instr-retake="1">سماح</button>' +
          '<button class="btn ' + (on ? 'instr-primary' : 'instr-quiet') + '" data-instr-retake="0">منع</button>';
      }
      html += '<button class="btn instr-quiet" id="instrLogout">خروج</button>';
    }
    html += '</div>';
    host.innerHTML = html;

    var login = document.getElementById('instrLogin');
    if (login) login.addEventListener('click', function () {
      var e = document.getElementById('instrEmail'), p = document.getElementById('instrPass');
      var email = (e && e.value || '').trim(), pass = (p && p.value || '');
      if (!email || !pass) { toast('اكتب البريد وكلمة المرور'); return; }
      if (!api || !api.signIn) { toast('لا يوجد اتصال بقاعدة البيانات'); return; }
      login.disabled = true;
      api.signIn(email, pass).then(function () {
        toast('تم دخول المدرب');
        paintInstructor(); render();
      }).catch(function (err) {
        login.disabled = false;
        toast('تعذر الدخول: ' + (err && err.message ? err.message : ''));
      });
    });

    var close = document.getElementById('instrClose');
    if (close) close.addEventListener('click', function () {
      try {
        var u = new URL(location.href);
        u.searchParams.delete('instructor');
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      } catch (err) {}
      paintInstructor();
    });

    var out = document.getElementById('instrLogout');
    if (out) out.addEventListener('click', function () {
      api.signOut().then(function () {
        try {
          var u = new URL(location.href);
          u.searchParams.delete('instructor');
          history.replaceState(null, '', u.pathname + u.search + u.hash);
        } catch (err) {}
        toast('خرج المدرب');
        paintInstructor(); render();
      });
    });

    var pick = document.getElementById('instrSession');
    if (pick) pick.addEventListener('change', function () {
      instrSessionId = Number(pick.value);
      paintInstructor();
    });

    host.querySelectorAll('[data-instr-retake]').forEach(function (b) {
      b.addEventListener('click', function () {
        var target = sessionById(instrSessionId);
        if (!target || !api || !api.setControl) return;
        var val = b.getAttribute('data-instr-retake') === '1';
        api.setControl(target.id, { allowRetake: val }).then(function (row) {
          target.allowRetake = (row && row.allow_retake !== undefined) ? row.allow_retake : val;
          toast(val ? 'إعادة الاختبار مسموحة' : 'إعادة الاختبار ممنوعة');
          paintInstructor(); render();
        }).catch(function (err) { toast('تعذر التحديث: ' + (err && err.message ? err.message : '')); });
      });
    });
  }

  /* ---------- معاينة المدرب ---------- */
  function seedDemo() {
    function answersFor(s, wrongAt) {
      return s.quiz.map(function (q, i) {
        if (wrongAt.indexOf(i) === -1) return q.answer;
        if (q.type === 'fill') return 'إجابة خاطئة';
        if (q.type === 'multi') return [];
        if (q.type === 'order') return (q.answer || []).slice().reverse();
        return (Number(q.answer) + 1) % (q.options.length || 1);
      });
    }
    state.sessions = state.sessions || {};
    var plan = [{ id: 1, wrong: [1], seconds: 372 }, { id: 2, wrong: [0, 2], seconds: 415 }];
    plan.forEach(function (item) {
      var s = sessionById(item.id);
      if (!s) return;
      state.sessions[String(item.id)] = {
        material: { done: true, at: s.date + 'T07:30:00.000Z' },
        attempts: [{
          score: s.quiz.length - item.wrong.length, total: s.quiz.length,
          at: s.date + 'T08:05:00.000Z',
          seconds: item.seconds,
          answers: answersFor(s, item.wrong),
          timedOut: false,
          name: traineeName || ''
        }]
      };
    });
    saveJSON(STORE_KEY, state);
    toast('عرضت بيانات متدرب تجريبية: أول جلستين مكتملتين');
    render();
  }

  function clearDemo() {
    state = { sessions: {} };
    activeTest = null;
    lastResult = null;
    saveJSON(STORE_KEY, state);
    try { localStorage.removeItem(TEST_KEY); } catch (e) {}
    toast('صفرت بيانات المتدرب');
    render();
  }

  function initPreviewControls() {
    var bar = document.getElementById('previewBar');
    var input = document.getElementById('previewDate');
    document.getElementById('openPreview').addEventListener('click', function () {
      preview.on = true;
      saveJSON(PREVIEW_KEY, preview);
      render();
    });
    document.getElementById('previewHide').addEventListener('click', function () {
      bar.hidden = true;
    });
    input.addEventListener('change', function () {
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
        activeTest.deadline = settings.timer ? Date.now() + C.meta.testMinutes * 60 * 1000 : null;
        saveJSON(TEST_KEY, activeTest);
      }
      toast(settings.timer ? 'مؤقت الاختبار مفعل: 10 دقائق' : 'مؤقت الاختبار متوقف: بدون وقت محدد');
      render();
    });
    document.getElementById('previewSeed').addEventListener('click', seedDemo);
    document.getElementById('previewReset').addEventListener('click', clearDemo);
  }

  /* ---------- الإقلاع ---------- */
  function boot() {
    var q = new URLSearchParams(location.search);
    if (q.get('today')) {
      preview = { on: true, date: q.get('today') };
      saveJSON(PREVIEW_KEY, preview);
    }
    if (q.get('timer') === '0' || q.get('timer') === '1') {
      settings.timer = q.get('timer') === '1';
      saveJSON(SETTINGS_KEY, settings);
    }
    if (document.getElementById('openPreview')) initPreviewControls();

    window.addEventListener('hashchange', function () {
      var r = route();
      if (lastResult && (r.view !== 'session' || r.id !== lastResult.sessionId || r.tab !== 'test')) lastResult = null;
      render();
    });

    render();

    /* seedDemo belongs to the offline preview edition */

    if (q.get('autostart')) {
      var s = sessionById(Number(q.get('autostart')));
      if (s && unlocked(s) && s.quiz.length && (canRetake(s) || !L.bestScore(state, s.id))) {
        if (!activeTest || activeTest.id !== s.id) {
          activeTest = {
            id: s.id, index: 0,
            answers: new Array(s.quiz.length).fill(null),
            startedAt: Date.now(),
            deadline: settings.timer ? Date.now() + C.meta.testMinutes * 60 * 1000 : null
          };
          saveJSON(TEST_KEY, activeTest);
        }
        if (q.get('q')) activeTest.index = Math.min(s.quiz.length - 1, Math.max(0, Number(q.get('q')) - 1));
        location.hash = '#/session/' + s.id + '/test';
        render();
      }
    }

    if (q.get('result')) {
      var rs = sessionById(Number(q.get('result')));
      if (rs) {
        var best = L.bestScore(state, rs.id);
        if (best) { lastResult = { sessionId: rs.id, attempt: best }; location.hash = '#/session/' + rs.id + '/test'; render(); }
      }
    }
  }

  /* التحميل الديناميكي (نسخة قاعدة البيانات) يعني أن DOMContentLoaded قد وقع بالفعل */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
