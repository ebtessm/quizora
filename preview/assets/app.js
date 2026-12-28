/* مواهب — بوابة المتدربين: نظرة عامة، جدولي، المواد، إجازاتي، المادة والاختبار */
(function () {
  'use strict';

  var C = window.COURSE;
  var L = window.QUIZORA_LOGIC;
  var S = window.QUIZORA_STORE;
  var STORE_KEY = 'quizora-course-state-v1';
  var TEST_KEY = 'quizora-course-test-v1';
  /* مفتاح الاختبار الجاري مربوط بالكود: متدرب تاني على نفس الجهاز لا يرى
     اختبار غيره ولا يكمّل إجاباته. */
  function testKey() {
    var t = me();
    var c = (t && t.code) ? String(t.code).toUpperCase() : '';
    return c ? (TEST_KEY + ':' + c) : TEST_KEY;
  }

  /* اسم المدرب الرسمي من دليل المدربين */
  function tn(v) { return (window.QZ_NAMES && window.QZ_NAMES.pick) ? window.QZ_NAMES.pick(null, v) : v; }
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
    palm: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 21V11"/><path d="M12 11c0-3 2-5 5-5 1.6 0 3 .8 4 2-2 .3-3 1.2-3.5 2.5"/><path d="M12 11c0-3-2-5-5-5-1.6 0-3 .8-4 2 2 .3 3 1.2 3.5 2.5"/></svg>',
    sound: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L13 19V5L7.5 9.5z"/><path d="M16.5 8.6a4.8 4.8 0 0 1 0 6.8"/></svg>',
    mute: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L13 19V5L7.5 9.5z"/><path d="M16.5 9.5l4.5 5M21 9.5l-4.5 5"/></svg>'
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
  var activeTest = loadJSON(testKey(), null);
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

  /* ---------------------------------------------------------------------
     ثبات مجموعة الأسئلة المسحوبة مع الكود.
     السحب في القاعدة عشوائي في كل مرة، والمسودة ترجع الإجابات بأرقامها
     فقط، فلو المتدرب خرج من الاختبار ورجع كان بياخد أسئلة جديدة وإجاباته
     القديمة بتتقفل عليها بالترتيب. هنا بنحفظ الأسئلة المسحوبة نفسها مع
     الكود والجلسة، والرجوع بيرجّعها كما هي، والإجابات المحفوظة تُرجع فقط
     لو المجموعة الحالية هي نفسها بالترتيب.
     --------------------------------------------------------------------- */
  function drawKey(s) {
    var t = me();
    return 'qz-draw-v2:' + ((t && t.code) || '') + ':' + s.id;
  }
  function saveDraw(s, list) {
    try {
      var ids = (list || []).map(function (q) { return q.id; });
      if (!ids.length) return;
      localStorage.setItem(drawKey(s), JSON.stringify({ ids: ids, quiz: list }));
    } catch (e) {}
  }
  function savedDraw(s) {
    try {
      var raw = localStorage.getItem(drawKey(s));
      var o = raw ? JSON.parse(raw) : null;
      if (!o || !Array.isArray(o.ids) || !o.ids.length || !Array.isArray(o.quiz)) return null;
      if (o.quiz.length !== o.ids.length) return null;
      var ok = o.quiz.every(function (q) { return q && q.id !== undefined && q.body; });
      return ok ? o : null;
    } catch (e) { return null; }
  }
  function clearDraw(s) {
    try { localStorage.removeItem(drawKey(s)); } catch (e) {}
  }
  function setMyName(v) {
    if (S && S.setTraineeName) return S.setTraineeName(v);
    return v;
  }

  /* ---------- مساعدات ---------- */
  function todayISO() { return preview.on && preview.date ? preview.date : L.isoDate(new Date()); }
  function nowMinutes() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  /* صلاحيات الأكواد: الجلسة تفتح فقط لو مفعّلة لكود المتدرب.
     لو مفيش قائمة مسموحة (كود قديم أو وضع السيرفر) لا نقيّد شيئًا. */
  function codeAllowed(s) {
    var t = window.QUIZORA_TRAINEE;
    if (!t || !Array.isArray(t.sessions) || !t.sessions.length) return true;
    return t.sessions.indexOf(Number(s.id)) >= 0;
  }
  function codeLocked(s) {
    var t = window.QUIZORA_TRAINEE;
    return !!(t && Array.isArray(t.sessions) && t.sessions.length && !codeAllowed(s));
  }
  function unlocked(s) {
    if (codeLocked(s)) return false;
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
  /* عدد الجلسات الحقيقية فقط: اختبار قبل التدريب وبعده ليسا جلسة في الجدول. */
  function sessionCount() {
    return C.sessions.filter(function (s) { return s.phase === 'session'; }).length;
  }
  function subjectCount() {
    return Object.keys(C.subjects).filter(function (k) {
      return C.sessions.some(function (x) { return x.subject === k; });
    }).length;
  }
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
  /* علامات الاتجاه والمحارف الصفرية التي تصل مع النسخ من صفحات الويب */
  function stripBidi(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '');
  }

  /* نص ظاهر: بلا وسوم ولا علامات اتجاه */
  function plainText(s) {
    return stripBidi(s).replace(/<[a-zA-Z\/][^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /* للقيم داخل الخصائص (value · aria-label · title): هروب فقط بلا أي وسم،
     وإلا انكسرت الخانة وظهر نص مثل bdi dir داخل الإدخال. */
  function escAttr(s) {
    return stripBidi(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* للنصوص المعروضة: هروب ثم عزل المقاطع اللاتينية باتجاهها */
  function esc(s) {
    var out = String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    return out.replace(/[A-Za-z][A-Za-z0-9.+#]*(?:[ \t]+[A-Za-z][A-Za-z0-9.+#]*)*/g, function (m) { return '<bdi dir="ltr">' + m + '</bdi>'; });
  }
  /* محاولات هذا المتدرب في الجلسة: مرتبة بالتاريخ (الأقدم أولا). */
  function attemptsOf(sessionId) {
    return L.attemptsOf(state, sessionId).slice().sort(function (a, b) {
      return String(a.at || '').localeCompare(String(b.at || ''));
    });
  }
  function pctOf(a) { return (a && a.total) ? Math.round(a.score / a.total * 100) : 0; }

  /* ---------- مستوى المتدرب ورسم الأعمدة (SVG بدون أي مكتبة) ---------- */
  function levelOf(p) {
    if (p === null || p === undefined || isNaN(Number(p))) return { key: 'none', label: '—' };
    var n = Number(p);
    if (n >= 85) return { key: 'strong', label: 'قوي' };
    if (n >= 70) return { key: 'good', label: 'جيد' };
    if (n >= 50) return { key: 'mid', label: 'متوسط' };
    return { key: 'weak', label: 'ضعيف' };
  }
  function levelColor(p) {
    var k = levelOf(p).key;
    return k === 'strong' ? '#1e8e3e' : k === 'good' ? '#3b6ea8' : k === 'mid' ? '#e08a00' : k === 'weak' ? '#c5342b' : '#cbd5e1';
  }
  function chartCols(series, opts) {
    opts = opts || {};
    var list = series || [];
    if (!list.length) return '';
    var h = opts.height || 170, barW = opts.barW || 30, gap = opts.gap || 14, pad = 30;
    var n = list.length;
    var w = pad * 2 + n * barW + (n - 1) * gap;
    var out = [];
    out.push('<line x1="' + pad + '" y1="' + (h - 22) + '" x2="' + (w - pad) + '" y2="' + (h - 22) + '" stroke="#e3eaf4" stroke-width="1"></line>');
    list.forEach(function (it, i) {
      var v = (it.value === null || it.value === undefined || isNaN(Number(it.value))) ? null : Math.max(0, Math.min(100, Number(it.value)));
      var bh = v === null ? 2 : Math.round((h - 52) * v / 100);
      var x = w - pad - (i + 1) * barW - i * gap;   /* ترتيب من اليمين لليسار */
      var y = h - 22 - bh;
      out.push('<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + bh + '" rx="4" fill="' + (it.color || levelColor(v)) + '"></rect>');
      out.push('<text x="' + (x + barW / 2) + '" y="' + (y - 6) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#132340">' + (v === null ? '—' : Math.round(v) + '%') + '</text>');
      out.push('<text x="' + (x + barW / 2) + '" y="' + (h - 7) + '" text-anchor="middle" font-size="10" fill="#64748b">' + esc(it.label) + '</text>');
    });
    return '<div class="qz-chart" style="margin:8px 0 4px"><svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + esc(opts.title || 'رسم بياني') + '">' + out.join('') + '</svg></div>';
  }

  function whenLabel(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return arDate(String(iso).slice(0, 10));
    return arDate(L.isoDate(d)) + ' · ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function sessionProgress(s) {
    var m = L.materialDone(state, s.id);
    var list = attemptsOf(s.id);
    var best = L.bestScore(state, s.id);
    return { material: m, best: best, attempts: list, count: list.length, done: m && !!best };
  }
  /* بطاقة درجة المتدرب: لا محاولات = دعوة للاختبار، محاولة واحدة = درجته،
     أكثر من محاولة = أفضل نتيجة. «أفضل نتيجة» لا تظهر لمتدرب عنده محاولة
     واحدة أو صفر. */
  function scoreBadge(s, p) {
    var list = p.attempts || [];
    if (!list.length) {
      return '<span class="test-badge">' + I.quiz + ' اختبار اليوم <b>' + C.meta.questionsPerTest + ' أسئلة · ' + s.testMinutes + ' دقائق</b></span>';
    }
    var last = list[list.length - 1];
    if (list.length === 1) {
      return '<span class="score-pill">درجتك <bdi dir="ltr">' + last.score + '/' + last.total + '</bdi> · ' + pctOf(last) + '%</span>';
    }
    return '<span class="score-pill">أفضل نتيجة <bdi dir="ltr">' + p.best.score + '/' + p.best.total + '</bdi> · ' + pctOf(p.best) + '%</span>';
  }
  /* كارت الدرجة داخل شاشة الجلسة: الدرجة كام من كام، النسبة، وشريط تقدم. */
  function scoreCard(s, p) {
    var list = p.attempts || [];
    if (!list.length) return '';
    var last = list[list.length - 1];
    var pct = pctOf(last);
    var best = p.best || last;
    return '<div class="panel qz-score-card" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
      '<div class="progress-top"><b><span dir="ltr" style="unicode-bidi:isolate">' + last.score + '/' + last.total + '</span></b><span>درجتك في هذه الجلسة</span></div>' +
      '<div class="bar"><div class="bar-fill" style="width:' + pct + '%"></div></div>' +
      '<div class="progress-legend"><span>نسبتك ' + pct + '%</span><span>' + (list.length === 1
        ? 'محاولة واحدة'
        : list.length + ' محاولات · أفضل نتيجة ' + best.score + '/' + best.total + ' (' + pctOf(best) + '%)') + '</span></div>' +
      '<div class="progress-stats">' +
        '<div class="pstat"><b>' + last.score + '</b><span>إجابات صحيحة</span></div>' +
        '<div class="pstat"><b>' + (last.total - last.score) + '</b><span>إجابات خاطئة</span></div>' +
        '<div class="pstat"><b>' + whenLabel(last.at).split(' · ')[0] + '</b><span>آخر محاولة</span></div>' +
      '</div>' +
      '<p class="hint" style="margin-top:10px"><a class="linklike" href="#/history">سجل محاولاتي كامل</a></p>' +
    '</div>';
  }
  function nextSessionLine() {
    var t = todayISO();
    var best = null;
    for (var i = 0; i < C.sessions.length; i++) {
      var s = C.sessions[i];
      /* الاختبارات القبلية والبعدية أرقامها سالبة أو فوق 900، ومش محاضرات،
         وكانت بتظهر كأنها «الجلسة القادمة» لأن ترتيبها بيسبق الجلسات. */
      if (!(Number(s.n) >= 1 && Number(s.n) <= 99)) continue;
      if (s.date >= t && (!best || s.date < best.date)) best = s;
    }
    if (!best) return 'انتهت جميع الجلسات المجدولة في هذا البرنامج';
    var label = (best.date === t) ? 'جلسة اليوم: اليوم ' : 'الجلسة القادمة: اليوم ';
    return label + best.n + ' — ' + best.weekday + ' ' + arDate(best.date) + ' · ' + best.subjectShort;
  }

  /* ---------- التوجيه ---------- */
  function route() {
    var h = location.hash.replace(/^#/, '');
    var m = h.match(/^\/session\/(\d+)(?:\/(material|test))?/);
    if (m) return { view: 'session', id: Number(m[1]), tab: m[2] || 'material' };
    if (h === '/schedule') return { view: 'schedule' };
    if (h === '/materials') return { view: 'materials' };
    if (h === '/attendance' || h === '/leaves') return { view: 'attendance' };
    if (h === '/history' || h === '/my-attempts') return { view: 'history' };
    if (h === '/messages' || h === '/contact') return { view: 'messages' };
    return { view: 'list' };
  }

  /* ---------- الشريط العلوي: الشريط اللاصق باسم المتدرب والقائمة ---------- */
  var NAV = [
    { hash: '#/', key: 'list', label: 'نظرة عامة', icon: 'grid' },
    { hash: '#/schedule', key: 'schedule', label: 'جدولي', icon: 'table' },
    { hash: '#/materials', key: 'materials', label: 'المواد', icon: 'book' },
    { hash: '#/attendance', key: 'attendance', label: 'حضوري', icon: 'check' },
    { hash: '#/history', key: 'history', label: 'سجلي', icon: 'quiz' },
    { hash: '#/messages', key: 'messages', label: 'رسائلي', icon: 'user' }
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
    var chipCount = document.getElementById('countChip');
    if (chipCount) chipCount.textContent = subjectCount() + ' مواد · ' + sessionCount() + ' جلسة';
    var footLine = document.getElementById('footerLine');
    if (footLine) {
      footLine.textContent = 'مواهب · نسخة قاعدة البيانات — ' + (C.groupName || C.group) +
        ' · ' + subjectCount() + ' مواد · ' + sessionCount() + ' جلسة';
    }

    var who = document.getElementById('qzWho');
    if (!who) {
      who = document.createElement('div');
      who.id = 'qzWho';
      who.className = 'qz-who';
      host.appendChild(who);
    }
    /* زر عائم للتواصل مع الإدارة في كل صفحات المتدرب */
    if (!document.getElementById('qzMsgFab') && me()) {
      var fab = document.createElement('a');
      fab.id = 'qzMsgFab';
      fab.href = '#/messages';
      fab.setAttribute('aria-label', 'تواصل مع الإدارة');
      fab.style.cssText = 'position:fixed;bottom:70px;left:16px;z-index:60;display:inline-flex;align-items:center;gap:8px;' +
        'padding:11px 16px;border-radius:999px;background:#13315c;color:#fff;font:inherit;font-size:13.5px;font-weight:700;' +
        'box-shadow:0 10px 24px rgba(15,23,42,.22);text-decoration:none';
      fab.textContent = '✉ تواصل مع الإدارة';
      document.body.appendChild(fab);
    }

    ensureBell(host);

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

    if (!notifLoaded) {
      loadNotifs();
      if (!window.__notifPoll) {
        window.__notifPoll = setInterval(function () { loadNotifs(); }, 60000);
      }
    }

    var who = document.getElementById('qzWho');
    if (who) {
      var t = me();
      var name = myName();
      if (t || name) {
        who.innerHTML =
          '<span class="qz-who-name">' + I.user + ' <b>' + esc(name || 'بدون اسم') + '</b>' +
            (t && t.code ? ' <span class="qz-who-code">كود ' + esc(t.code) + '</span>' : '') + '</span>' +
          '<button type="button" class="qz-who-btn" id="qzSwitch">' + (t ? 'تغيير الكود' : 'تغيير الاسم') + '</button>' +
          (t ? '<button type="button" class="qz-who-btn" id="qzLogout" style="background:#b91c1c;border-color:#b91c1c;color:#fff">خروج</button>' : '');
        who.hidden = false;
        var leave = function () {
          if (window.QZ_SESSION && window.QZ_SESSION.clearTrainee) window.QZ_SESSION.clearTrainee();
          else if (S && S.clearTrainee) S.clearTrainee();
          window.QUIZORA_TRAINEE = null;
          try {
            sessionStorage.removeItem('quizora-unlocked');
            localStorage.removeItem('quizora-course-state-v1');
            localStorage.removeItem('quizora-course-settings-v1');
          } catch (e) {}
          location.reload();
        };
        var sw = document.getElementById('qzSwitch');
        if (sw) sw.onclick = leave;
        var lo = document.getElementById('qzLogout');
        if (lo) lo.onclick = leave;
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
      return '<span class="subject-chip" style="--sc:' + sub.c1 + ';--sc2:' + sub.c2 + '">' + esc(sub.name) + ' <b>' + count + (count === 1 ? ' جلسة' : ' جلسات') + '</b></span>';
    }).join('');

    var missingCount = C.sessions.filter(function (s) { return s.missing; }).length;
    var hero = '' +
      '<section class="hero">' +
        '<div class="hero-grid">' +
          '<div>' +
            '<span class="hero-eyebrow">' + I.book + ' المسار التدريبي · ' + esc(C.meta.course) + '</span>' +
            '<h1>' + esc(C.meta.program) + '</h1>' +
            '<p class="hero-sub">' + sessionCount() + ' جلسة على ' + used.length + ' مواد</p>' +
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
            '<div class="progress-top"><b>' + prog.pct + '%</b><span>من البرنامج</span></div>' +
            '<div class="progress-label">تقدمك في جلسات البرنامج</div>' +
            '<div class="bar"><div class="bar-fill" style="width:' + prog.pct + '%"></div></div>' +
            '<div class="progress-legend"><span>' + prog.doneSessions + ' من ' + prog.totalSessions + ' جلسات مكتملة</span><span>' + prog.pct + '%</span></div>' +
            '<div class="progress-stats">' +
              '<div class="pstat"><b>' + prog.materialCount + '/' + prog.totalSessions + '</b><span>مواد مقروءة</span></div>' +
              '<div class="pstat"><b>' + prog.testCount + '/' + prog.totalSessions + '</b><span>اختبارات مؤداة</span></div>' +
              '<div class="pstat"><b>' + (prog.average === null ? '—' : prog.average + '%') + '</b><span>متوسط الدرجات</span></div>' +
              '<div class="pstat"><b>' + levelOf(prog.average).label + '</b><span>مستواك</span></div>' +
            '</div>' +
            (missingCount ? '<div class="progress-note">' + I.warn + ' ' + missingCount + ' جلسة بدون كتاب، محسوبة بالاختبار</div>' : '') +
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
          ? '<div class="locked-note">' + I.lock + ' مقفلة الآن، يفتحها المدرب من إدارة المواهب</div>'
          : '<div class="locked-note">' + I.lock + ' تفتح في ' + arDate(s.date) + '</div>';
      } else if (s.missing) {
        actions = '<div class="locked-note missing-note">' + I.warn + ' لا يوجد كتاب لهذه المادة.</div>';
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
        : scoreBadge(s, p);

      var metaRows = '' +
        '<div>' + I.calendar + ' <span>' + s.weekday + ' ' + arDate(s.date) + '</span></div>' +
        '<div>' + I.clock + ' <span>' + s.time + '</span></div>' +
        '<div>' + I.book + ' <span>' + esc(C.subjects[s.subject].name) + (s.pagesLabel ? ' · ' + s.pagesLabel : (s.hasFile ? ' · ملف كامل' : ' · بدون كتاب')) + '</span></div>' +
        '<div>' + I.user + ' <span>' + esc(tn(s.instructor)) + '</span></div>';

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
      '<p>المجموعة ' + esc(C.group) + ' · ' + sessionCount() + ' جلسة على ' + used.length + ' مواد · من ' + arDate(C.meta.firstDate) + ' إلى ' + arDate(C.meta.lastDate) + '</p></div>' +
      '<div class="hint">' + I.clock + ' مدة كل جلسة 45 دقيقة + اختبار ' + C.meta.testMinutes + ' دقائق</div></div>' +
      examCards() +
      '<div class="grid">' + cards + '</div>';

    bindGo(app);
    syncChrome();
  }

  /* الاختبار المجمع النهائي: صفحة مستقلة تبني أسئلة كل متدرب من أخطائه هو */
  function finalExamCard() {
    var fin = C.sessions.filter(function (s) { return s.phase === 'final'; })[0];
    if (!fin) return '';
    var root = window.QUIZORA_ROOT || '';
    return '<div class="grid" style="margin-bottom:14px">' +
      '<article class="card" style="--c1:#13315c;--c2:#3b6ea8">' +
        '<div class="card-head"><span class="status open">متاح</span><h3>الاختبار المجمع النهائي</h3></div>' +
        '<p class="hint" style="margin:6px 0 10px">اختبار شخصي على كل المواد، أسئلته من الأخطاء التي وقعت فيها أنت في اختبارات الجلسات، فاختبارك يختلف عن اختبار أي متدرب آخر.</p>' +
        '<div class="card-foot"><span class="test-badge">' + I.quiz + ' <b>حتى 20</b> سؤالًا · 25 دقيقة</span></div>' +
        '<div class="actions"><a class="btn btn-primary btn-sm" href="' + root + 'final-exam.html">ابدأ الاختبار المجمع</a></div>' +
      '</article></div>';
  }

  /* اختبار قبل التدريب واختبار بعده: كارت لكل واحد لو موجود في بيانات المجموعة */
  function examCards() {
    var exams = C.sessions.filter(function (s) { return s.phase === 'pre' || s.phase === 'post'; });
    var finalCard = finalExamCard();
    if (!exams.length) return finalCard;
    return '<div class="grid" style="margin-bottom:14px">' + exams.map(function (s) {
      var best = L.bestScore(state, s.id);
      var isPre = s.phase === 'pre';
      var isOpen = unlocked(s);
      var stateHtml = best ? '<span class="status done">تم</span>'
        : isOpen ? '<span class="status open">متاح</span>'
        : '<span class="status locked">لم يفتح</span>';
      return '<article class="card' + (isOpen || best ? '' : ' is-locked') + '" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
        '<div class="card-head">' +
          stateHtml +
          '<h3>' + (isPre ? 'اختبار قبل التدريب' : 'اختبار بعد التدريب') + '</h3>' +
        '</div>' +
        '<div class="card-foot">' +
          '<span class="test-badge">' + I.quiz + ' <b>' + quizSize(s) + '</b> أسئلة · ' + s.testMinutes + ' دقائق</span>' +
          (best ? '<span class="score-pill">نتيجتك ' + best.score + '/' + best.total + '</span>' : '') +
        '</div>' +
        '<div class="actions">' +
          (isOpen ? '<a class="btn btn-primary btn-sm" href="#/session/' + s.id + '/test">' +
            (best ? 'إعادة الاختبار' : 'ابدأ الاختبار') + '</a>'
            : '<span class="muted">يفتحه المدرب من إدارة المواهب</span>') +
        '</div>' +
      '</article>';
    }).join('') + '</div>' + finalCard;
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
        '<td>' + esc(tn(s.instructor)) + '</td>' +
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
          '<p class="hint">' + esc(sub.book || '') + (sub.pages && !/صفحة/.test(String(sub.book || '')) ? ' · ' + sub.pages + ' صفحة' : '') + '</p></div>' +
          (first ? '<a class="btn btn-secondary btn-sm" href="' + first.pdf + '" target="_blank" rel="noopener">' + I.open + ' الكتاب كامل</a>' : '') +
        '</div>' +
        '<ul class="qz-mat-list">' + items + '</ul>' +
      '</article>';
    }).join('');

    app.innerHTML =
      '<div class="section-head"><div><h2>المواد الدراسية</h2>' +
      '</div></div>' +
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
        '<h2 style="font-size:20px;margin-bottom:8px">' + (codeLocked(s) ? 'هذه الجلسة غير مفعّلة لكودك' : (s.openOverride === false ? 'هذه الجلسة مقفلة الآن' : 'هذه الجلسة لم تفتح بعد')) + '</h2>' +
        '<p class="hint" style="justify-content:center">' + (codeLocked(s) ? 'كودك مفتوح على جلسات محددة فقط — اطلب من المدرب تفعيل هذه الجلسة لك.' : s.openOverride === false ? 'يفتحها المدرب من إدارة المواهب — موعدها ' + arDate(s.date) + ' — ' + s.time : 'تفتح في ' + arDate(s.date) + ' — ' + s.time) + '</p>' +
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
          '<span>' + I.user + ' ' + esc(tn(s.instructor)) + '</span>' +
          (p.count ? '<span>' + I.check + ' ' + (p.count > 1 ? 'أفضل نتيجة ' : 'درجتك ') + '<bdi dir="ltr">' + p.best.score + '/' + p.best.total + '</bdi> · ' + pctOf(p.best) + '%</span>' : '') +
        '</div>' +
      '</section>';

    var panel = r.tab === 'test' ? testPanel(s, p) : materialPanel(s, p);

    app.innerHTML = head + exFilesBlock(s) + '<div id="qzSimSlot"></div>' + scoreCard(s, p) + '<div class="test-shell" style="max-width:100%">' + panel + '</div>';
    if (window.QZ_SIM && typeof window.QZ_SIM.render === 'function') {
      var simSlot = document.getElementById('qzSimSlot');
      if (simSlot && window.QZ_SIM.bySession && window.QZ_SIM.bySession(s.n)) { try { window.QZ_SIM.render(simSlot, s.n); } catch (e) {} }
    }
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
  /* الموبايل (خصوصًا آيفون) مش بيعرض PDF جوه iframe، فبنستبدله بمعاينة أول صفحة وزر يفتح الملف */
  function mobileReader() {
    var ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua)) return true;
    if (/Android/i.test(ua) && window.matchMedia && window.matchMedia('(max-width: 900px)').matches) return true;
    return !!(window.matchMedia && window.matchMedia('(max-width: 700px)').matches);
  }

  function posterOf(s) {
    return String(s.pdf || '').replace(/\.pdf($|[?#])/i, '-p1.jpg$1');
  }

  function pdfHref(s) {
    if (!s.pdf) return '';
    var frag = [];
    if (s.pdfPage) frag.push('page=' + encodeURIComponent(s.pdfPage));
    frag.push('zoom=page-fit');
    return s.pdf + '#' + frag.join('&');
  }

  /* ---------- ملفات التمرين ----------
     خريطة ثابتة: رقم الجلسة → ملفاتها. الملفات تُرفع في مجلد preview/files/
     ويُضاف سطر لكل ملف. لا تغيير في قاعدة البيانات. */
  var EXFILES = {
    /* '9': [
      { name: 'شيت تمرين — دوال الإكسل', file: 'session-9-exercise.xlsx' },
      { name: 'حل شيت التمرين', file: 'session-9-solution.xlsx' }
    ] */
  };
  function exFilesBlock(s) {
    var list = EXFILES[String(s.id)] || [];
    if (!list.length) return '';
    var base = String(window.QUIZORA_ROOT || '');
    var rows = list.map(function (f) {
      return '<a class="btn btn-quiet btn-sm" href="' + escAttr(base + 'files/' + f.file) + '" download>' +
        (I.book || '') + ' ' + esc(f.name) + '</a>';
    }).join('');
    return '<section class="panel" style="max-width:100%;margin:0 0 14px">' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between">' +
      '<strong style="font-size:14px">ملفات التمرين</strong>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' + rows + '</div>' +
      '</div></section>';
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
            '<p>الجلسة ' + esc(s.subjectName) + ' — ' + s.weekday + ' ' + arDate(s.date) + '.</p>' +
            (s.quiz.length ? '<a class="btn btn-primary" href="#/session/' + s.id + '/test">' + I.quiz + ' اختبار اليوم متاح</a>' : '') +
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
            '<a class="btn btn-quiet" id="openPdf" href="' + pdfHref(s) + '" target="_blank" rel="noopener">' + I.open + ' فتح ملف PDF في نافذة جديدة</a>' +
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
          (mobileReader()
            ? '<a class="pdf-poster" href="' + s.pdf + '" target="_blank" rel="noopener">' +
                '<img src="' + posterOf(s) + '" alt="الصفحة الأولى من مادة الجلسة" loading="lazy">' +
                '<span class="pdf-poster-cta">' + I.book + ' افتح المادة</span>' +
              '</a>' +
              '<div class="pdf-poster-note">المتصفح على الموبايل بيفتح ملف الـ PDF في تاب كامل بدل الإطار.</div>'
            : '<iframe id="pdfFrame" src="' + pdfHref(s) + '" title="صفحات الجلسة"></iframe>') +
        '</div>' +
        (s.topics.length ? '<div class="topics" style="margin:14px 0 4px">' + s.topics.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
        '<div class="reader-foot">' +
          '<div class="hint">' + I.book + ' ' + (s.hasBook
            ? 'يفتح الملف عند أول صفحة في هذه الجلسة (' + s.pagesLabel + ')' +
              (s.pdfPage && s.firstPage && Number(s.pdfPage) !== Number(s.firstPage)
                ? ' — وده صفحة ' + s.pdfPage + ' جوه ملف الـ PDF لأن أول صفحات الملف مش مرقّمة'
                : '') +
              ' من كتاب ' + esc(C.subjects[s.subject].name) + '.'
            : 'الملف المربوط بهذه الجلسة.') + '</div>' +
          (s.quiz.length ? '<button class="btn btn-secondary" id="goTest">' + I.quiz + ' الانتقال إلى اختبار اليوم</button>' : '') +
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
          (sm.for ? '<p class="bs-for"><b>المستهدف:</b> ' + esc(sm.for) + '</p>' : '') +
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
        if (msg) msg.textContent = hits.length ? hits.length + ' صفحة' : 'لا توجد نتائج';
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
    toast('تم تسجيل المادة كمقروءة');
    render();
    if (window.QUIZORA_API && window.QUIZORA_API.markMaterial) {
      window.QUIZORA_API.markMaterial(s.id).catch(function (e) {
        toast('لم تحفظ علامة المادة على الخادم: ' + (e && e.message ? e.message : ''));
      });
    }
  }
  /* ---------- صوت الاختبار: نغمات مركبة داخل المتصفح، بلا ملفات صوتية ----------
     نغمة صحيحة/خاطئة عند كشف الإجابة، تكة عند الاختيار، نغمة إتمام، وموسيقى
     خلفية خفيفة أثناء الاختبار الجاري فقط. الاختيار محفوظ في quizora-sound-v1. */
  var SOUND_KEY = 'quizora-sound-v1';
  var soundOn = loadJSON(SOUND_KEY, true) !== false;

  /* لا ننشئ سياق الصوت قبل تفاعل من المستخدم: بعض المتصفحات تمنعه وتطبع
     تحذيرا في الكونسول. أول لمسة أو ضغطة مفتاح تفتح الباب. */
  var gestureSeen = false;
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) {
    document.addEventListener(t, function () { gestureSeen = true; }, { once: true, passive: true });
  });

  var audioCtxRef = null;
  function audioContext() {
    if (audioCtxRef) return audioCtxRef;
    if (!gestureSeen) return null;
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

  /* صحيحة: أربع نغمات صاعدة · خاطئة: نغمتان هابطتان */
  function playFeedback(ok) {
    if (!soundOn) return;
    var ctx = audioContext();
    if (!ctx) return;
    try { if (ctx.state === 'suspended' && ctx.resume) ctx.resume(); } catch (e) {}
    if (ok) {
      [523, 659, 784, 1047].forEach(function (f, i) {
        tone(ctx, f, i * 0.09, 0.16, 'triangle', 0.5);
        tone(ctx, f * 2, i * 0.09, 0.1, 'sine', 0.13);
      });
      tone(ctx, 1568, 0.42, 0.35, 'sine', 0.18);
    } else {
      tone(ctx, 180, 0, 0.25, 'sawtooth', 0.45);
      tone(ctx, 140, 0.1, 0.3, 'sawtooth', 0.35);
    }
  }

  /* تكة قصيرة عند اختيار بند أو تشغيل الصوت */
  function playTick() {
    if (!soundOn) return;
    var ctx = audioContext();
    if (!ctx) return;
    try { if (ctx.state === 'suspended' && ctx.resume) ctx.resume(); } catch (e) {}
    tone(ctx, 1050, 0, 0.05, 'square', 0.16);
  }

  /* نغمة إتمام الاختبار */
  function playFinish() {
    if (!soundOn) return;
    var ctx = audioContext();
    if (!ctx) return;
    try { if (ctx.state === 'suspended' && ctx.resume) ctx.resume(); } catch (e) {}
    [523, 659, 784, 1047].forEach(function (f, i) { tone(ctx, f, i * 0.14, 0.18, 'triangle', 0.45); });
  }

  /* ---------- موسيقى الخلفية: نفس نغمات النسخة القديمة ---------- */
  var LOOP_NOTES = [523, 659, 784, 659, 587, 740, 880, 740];
  var musicTimer = null, musicStep = 0, musicRunning = false;

  function musicNote() {
    var ctx = audioContext();
    if (!ctx || !soundOn) return;
    var f = LOOP_NOTES[musicStep % LOOP_NOTES.length];
    tone(ctx, f, 0, 0.2, 'triangle', 0.05);
    if (musicStep % 2 === 0) tone(ctx, f / 2, 0, 0.32, 'sine', 0.03);
    musicStep++;
  }

  function musicStart() {
    if (musicRunning || !soundOn) return;
    var ctx = audioContext();
    if (!ctx) return;
    try { if (ctx.state === 'suspended' && ctx.resume) ctx.resume(); } catch (e) {}
    musicStep = 0;
    musicRunning = true;
    musicTimer = setInterval(musicNote, 460);
  }

  function musicStop() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    musicRunning = false;
  }

  /* الموسيقى تعمل فقط داخل الاختبار الجاري */
  function syncMusic(r) {
    var inTest = !!(r && r.view === 'session' && r.tab === 'test' && activeTest && activeTest.id === r.id);
    if (inTest && soundOn) musicStart(); else musicStop();
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) musicStop();
    else syncMusic(route());
  });

  /* ---------- الاختبار ---------- */
  function typeCounts(quiz) {
    var counts = {}, order = [];
    quiz.forEach(function (q) {
      var t = L.qType(q);
      if (!counts[t]) { counts[t] = 0; order.push(t); }
      counts[t]++;
    });
    order.sort(function (a, b) { return L.QTYPE_ORDER.indexOf(a) - L.QTYPE_ORDER.indexOf(b); });
    return order.map(function (t) { return { type: t, name: L.QTYPE_NAMES[t], count: counts[t] }; });
  }

  function typeChips(quiz) {
    return '<div class="qtype-list">' + typeCounts(quiz).map(function (t) {
      return '<span class="qtype-tag">' + esc(t.name) + ' <b>' + t.count + '</b></span>';
    }).join('') + '</div>';
  }

  function testPanel(s, p) {
    s = withDrawn(s);
    if (!s.quiz.length) {
      return '' +
        '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
          '<div class="missing-panel">' +
            '<div class="missing-icon">' + I.warn + '</div>' +
            '<h2>الاختبار غير متاح الآن</h2>' +
            '<p>هذه الجلسة ليست مفتوحة للاختبار الآن.</p>' +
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
            '<div class="rule"><b>' + quizSize(s) + '</b><span>أسئلة متنوعة الأنواع</span></div>' +
            (settings.timer
              ? '<div class="rule"><b>' + s.testMinutes + ' دقائق</b><span>مؤقت يبدأ مع أول سؤال</span></div>'
              : '<div class="rule"><b>بدون وقت</b><span>أوقف المدرب مؤقت الاختبار</span></div>') +
            '<div class="rule"><b>' + quizSize(s) + '</b><span>درجة، تظهر نتيجتك فورا</span></div>' +
          '</div>' +
          typeChips(s.quiz) +
          (s.quiz.length > quizSize(s)
            ? '<p class="hint" style="justify-content:center">كل محاولة تُسحب لها ' + quizSize(s) + ' أسئلة عشوائيًا من ' + s.quiz.length + ' سؤالًا في هذه الجلسة — فكل متدرب يرى ترتيبًا ومجموعة مختلفة.</p>'
            : '') +
          (last ? '<p class="hint" style="justify-content:center;margin-bottom:14px">' + I.check +
            (p.count > 1
              ? ' أفضل نتيجة سابقة: ' + last.score + ' من ' + last.total + ' · عدد محاولاتك ' + p.count
              : ' درجتك السابقة: ' + last.score + ' من ' + last.total + ' · ' + pctOf(last) + '%') +
            ' (' + arDate(String(last.at).slice(0, 10)) + ')</p>' : '') +
          '<label class="name-field">الاسم:' +
            '<input type="text" id="traineeName" dir="auto" placeholder="اكتب اسمك" value="' + escAttr(name) + '"' + (fixed ? ' readonly' : '') + '>' +
          '</label>' +
          '<div class="actions" style="justify-content:center">' +
            '<button class="btn btn-primary" id="startTest">' + I.quiz + ' ابدأ الاختبار</button>' +
            (s.hasFile ? '<button class="btn btn-quiet" id="backMaterial">' + I.book + ' رجوع إلى المادة</button>' : '') +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* ---------------------------- عرض أنواع الأسئلة ---------------------------- */
  function optMark(q, k, v, rev) {
    if (!rev) return '';
    var right = L.correctSet(q).indexOf(Number(k)) >= 0;
    var chosen = Array.isArray(v)
      ? v.map(Number).indexOf(Number(k)) >= 0
      : (v !== null && v !== undefined && Number(v) === Number(k));
    if (chosen) return right ? ' correct picked' : ' wrong picked';
    return right ? ' correct' : '';
  }

  function optionsHtml(q, v, rev) {
    var t = L.qType(q);
    var letters = ['أ', 'ب', 'ج', 'د', 'ه', 'و', 'ز', 'ح'];

    if (t === 'tf') {
      var labels = (q.options && q.options.length === 2) ? q.options : ['صح', 'خطأ'];
      return '<div class="options tf-options">' + labels.map(function (o, k) {
        return '<button type="button" class="option' + (v === k ? ' selected' : '') + optMark(q, k, v, rev) + '" data-opt="' + k + '"' + (rev ? ' disabled' : '') + '>' +
          '<span class="letter">' + (k === 0 ? '✓' : '✗') + '</span><span>' + esc(o) + '</span></button>';
      }).join('') + '</div>';
    }

    if (t === 'fill') {
      return '<div class="fill-box">' +
        '<input type="text" id="fillInput" autocomplete="off" spellcheck="false"' +
        ' class="' + (rev ? (L.isCorrect(q, v) ? 'right' : 'wrong') : '') + '"' +
        (rev ? ' readonly' : '') +
        ' dir="auto" placeholder="اكتب إجابتك" value="' + escAttr(typeof v === 'string' ? v : '') + '">' +
      '</div>';
    }

    if (t === 'multi') {
      var chosen = Array.isArray(v) ? v : [];
      return '<div class="options multi-options">' + (q.options || []).map(function (o, k) {
        var sel = chosen.indexOf(k) >= 0;
        return '<button type="button" class="option' + (sel ? ' selected' : '') + optMark(q, k, v, rev) + '" data-multi="' + k + '"' + (rev ? ' disabled' : '') + '>' +
          '<span class="letter">' + (sel ? '✓' : '') + '</span><span>' + esc(o) + '</span></button>';
      }).join('') + '</div>';
    }

    if (t === 'order') {
      var seq = L.orderSeq(q, v);
      return '<ol class="order-list' + (rev ? (L.isCorrect(q, v) ? ' right' : ' wrong') : '') + '">' + seq.map(function (idx, pos) {
        return '<li class="order-item">' +
          '<span class="order-no">' + (pos + 1) + '</span>' +
          '<span class="order-text">' + esc(q.options[idx]) + '</span>' +
          '<span class="order-btns">' +
            '<button type="button" class="order-btn" data-move="up" data-pos="' + pos + '"' + (rev || pos === 0 ? ' disabled' : '') + ' aria-label="أعلى">▲</button>' +
            '<button type="button" class="order-btn" data-move="down" data-pos="' + pos + '"' + (rev || pos === seq.length - 1 ? ' disabled' : '') + ' aria-label="أسفل">▼</button>' +
          '</span>' +
        '</li>';
      }).join('') + '</ol>';
    }

    if (t === 'drag') {
      return dragBoard(q, v, rev);
    }

    return '<div class="options">' + (q.options || []).map(function (o, k) {
      return '<button type="button" class="option' + (v === k ? ' selected' : '') + optMark(q, k, v, rev) + '" data-opt="' + k + '"' + (rev ? ' disabled' : '') + '>' +
        '<span class="letter">' + (letters[k] || (k + 1)) + '</span><span>' + esc(o) + '</span></button>';
    }).join('') + '</div>';
  }

  /* لوحة السحب والإفلات: عناصر في الأعلى، ومجموعات تحتها. تعمل بالماوس
     وباللمس: سحب باللمس، أو اختيار العنصر ثم الضغط على المجموعة. */
  function dragBoard(q, v, rev) {
    var items = q.items || [];
    var placed = Array.isArray(v) ? v : [];
    var pool = [];
    for (var i = 0; i < items.length; i++) {
      if (placed[i] === null || placed[i] === undefined) pool.push(i);
    }
    function isPlacedIn(idx, gi) {
      var v = placed[idx];
      return v !== null && v !== undefined && Number(v) === Number(gi);
    }
    function chip(idx) {
      var it = items[idx];
      var cls = 'drag-item';
      if (rev) {
        cls += isPlacedIn(idx, it.g) ? ' ok' : ' no';
      }
      return '<button type="button" class="' + cls + '" data-item="' + idx + '"' + (rev ? ' disabled' : '') + '>' +
        esc(it.t) + '</button>';
    }
    var poolHtml = pool.length
      ? pool.map(chip).join('')
      : '<span class="dz-empty">لا عناصر متبقية</span>';
    var zones = (q.groups || []).map(function (g, gi) {
      var inside = [];
      for (var k = 0; k < items.length; k++) if (isPlacedIn(k, gi)) inside.push(k);
      return '<div class="dz" data-zone="' + gi + '">' +
        '<div class="dz-head">' + esc(g) + '</div>' +
        '<div class="dz-body">' + (inside.length ? inside.map(chip).join('') : '<span class="dz-empty">—</span>') + '</div>' +
      '</div>';
    }).join('');
    return '<div class="drag-wrap" id="dragBoard">' +
      '<div class="drag-pool">' + poolHtml + '</div>' +
      '<div class="drag-zones">' + zones + '</div>' +
      (!rev ? '<div class="drag-hint">اسحب العنصر إلى مجموعته، أو اختر العنصر ثم اضغط المجموعة.</div>' : '') +
    '</div>';
  }

  /* رقم الصفحة من نص زي «ص 21» أو «21» أو «صفحة 7 – 99» */
  function pageNumber(label) {
    var m = String(label || '').match(/\d+/);
    return m ? Number(m[0]) : null;
  }

  function feedbackHtml(q, v, sess) {
    var ok = L.isCorrect(q, v);
    /* مفيش مفتاح متاح (مفتاح غير مسجل أو الكشف رجع فاضي): مانديش حكم غلط
       على إجابة ممكن تكون صح — بنقول إنها اتسجلت والتصحيح بعد التسليم. */
    var unknown = !!(q && (q.keyMissing === true ||
      q.answer === null || q.answer === undefined ||
      (Array.isArray(q.answer) && q.answer.length === 0) ||
      (typeof q.answer === 'string' && q.answer.trim() === '')));
    var note = q.note ? String(q.note).trim() : '';
    var right = ok ? '' : plainText(L.correctText(q));
    var partial = '';
    if (q.type === 'drag') {
      var r = L.dragResult(q, v);
      partial = '<div class="q-feedback-answer">العناصر في مجموعتها: ' + r.right + ' من ' + r.total + '</div>';
    }
    if (unknown) {
      return '<div class="q-feedback">' +
        '<div class="q-feedback-head">' + I.warn + (q && q.keyMissing
            ? ' مفتاح هذا السؤال غير مسجل في بنك الأسئلة — بلّغي المدربة'
            : ' تعذر جلب الإجابة الصحيحة من السيرفر — أعد فتح السؤال') + '</div>' +
        (note ? '<div class="q-feedback-note" dir="auto">السبب: ' + esc(note) + '</div>' : '') +
        pageLine(q, sess) +
      '</div>';
    }
    return '<div class="q-feedback ' + (ok ? 'ok' : 'bad') + '">' +
      '<div class="q-feedback-head">' + (ok ? I.check + ' إجابة صحيحة' : I.warn + ' إجابة غير صحيحة') + '</div>' +
      partial +
      (right ? '<div class="q-feedback-answer">الإجابة الصحيحة: ' + esc(right) + '</div>' : '') +
      (note ? '<div class="q-feedback-note">السبب: ' + esc(note) + '</div>' : '') +
      pageLine(q, sess) +
    '</div>';
  }

  /* لينك الصفحة في ملف المادة، ولو مفيش رقم صفحة نعرض النص بس */
  function pageLine(q, sess) {
    var pg = pageNumber(q.page);
    var file = sess && sess.pdf ? String(sess.pdf) : '';
    if (pg && file) {
      return '<div class="q-feedback-page">راجع الصفحة <a class="q-page-link" href="' + escAttr(file + '#page=' + pg) + '" target="_blank" rel="noopener">' + pg + ' في المادة</a></div>';
    }
    if (q.page) return '<div class="q-feedback-page">موضع السؤال: ' + esc(String(q.page)) + '</div>';
    return '';
  }

  function isRevealed() {
    return !!(activeTest && activeTest.revealed && activeTest.revealed[activeTest.index]);
  }

  function questionPanel(s) {
    var q = s.quiz[activeTest.index];
    var v = activeTest.answers[activeTest.index];
    var rev = isRevealed();
    var dots = s.quiz.map(function (qq, i) {
      var cls = 'q-dot';
      if (i === activeTest.index) cls += ' current';
      else if (L.isAnswered(qq, activeTest.answers[i])) cls += ' answered';
      return '<span class="' + cls + '"></span>';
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
          '<div class="q-progress">السؤال <b>' + (activeTest.index + 1) + '</b> من <b>' + s.quiz.length + '</b> · اليوم ' + s.n +
            ' · <span class="qtype-chip">' + esc(L.QTYPE_NAMES[L.qType(q)]) + '</span></div>' +
          '<div class="test-tools">' + timerHtml +
            '<button type="button" class="sound-toggle' + (soundOn ? '' : ' off') + '" id="soundToggle" aria-label="' + (soundOn ? 'إيقاف الصوت' : 'تشغيل الصوت') + '" title="' + (soundOn ? 'إيقاف الصوت' : 'تشغيل الصوت') + '">' + (soundOn ? I.sound : I.mute) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="q-dots">' + dots + '</div>' +
        '<div class="question">' + esc(q.q) + '</div>' +
        '<div class="options" id="options">' + optionsHtml(q, v, rev) + '</div>' +
        (rev ? feedbackHtml(q, v, s) : '') +
        '<div class="test-nav">' +
          '<button class="btn btn-quiet" id="prevQ"' + (activeTest.index === 0 ? ' disabled' : '') + '>السؤال السابق</button>' +
          (rev
            ? '<button class="btn btn-primary" id="nextQ">' +
                (activeTest.index === s.quiz.length - 1 ? 'إنهاء الاختبار وإظهار النتيجة' : 'السؤال التالي') + '</button>'
            : (L.needsConfirm(q)
                ? '<button class="btn btn-primary" id="nextQ">تأكيد الإجابة</button>'
                : '<button class="btn btn-quiet" id="nextQ">التالي</button>')) +
        '</div>' +
      '</div>';
  }

  /* إعادة الاختبار: لو المحاولة السابقة متسجلة «مسلَّمة» في مسودة السيرفر،
     نصفّرها قبل البدء، وإلا اتحفظت الإجابات الجديدة على المسودة القديمة. */
  function resetDraft(sessionId) {
    var cfg = window.QUIZORA_CONFIG || {};
    var t = me();
    if (!t || !t.code) return Promise.resolve(false);
    if (String(cfg.mode || '') !== 'supabase') return Promise.resolve(false);
    var base = String(cfg.supabaseUrl || '').replace(/\/+$/, '');
    var anon = String(cfg.supabaseAnonKey || '');
    if (!base || !anon) return Promise.resolve(false);
    return fetch(base + '/rest/v1/rpc/qz_draft_reset', {
      method: 'POST',
      headers: { apikey: anon, Authorization: 'Bearer ' + anon, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_code: t.code, p_session: Number(sessionId) })
    }).then(function (r) { return r.json(); }).then(function (r) { return !!(r && r.ok); })
      .catch(function () { return false; });
  }

  /* ---------- سحب أسئلة عشوائية لكل محاولة ---------- */
  var QUIZ_N = 10;

  /* حجم الاختبار: ١٠ أسئلة، أو كل أسئلة الجلسة لو أقل من ١٠ */
  function quizSize(s) {
    return s.quiz.length > QUIZ_N ? QUIZ_N : s.quiz.length;
  }

  /* الأسئلة المسحوبة لهذه المحاولة: من المسودة لو موجودة، وإلا أسئلة الجلسة */
  function drawnQuiz(s) {
    if (activeTest && String(activeTest.id) === String(s.id) &&
        Array.isArray(activeTest.quiz) && activeTest.quiz.length) {
      return activeTest.quiz;
    }
    return s.quiz;
  }

  /* نسخة من الجلسة بأسئلة المحاولة المسحوبة، عشان إعادة تحميل الصفحة
     ترجّع نفس الأسئلة ونفس الترتيب */
  function withDrawn(s) {
    var q = drawnQuiz(s);
    if (q === s.quiz) return s;
    var copy = {};
    for (var k in s) copy[k] = s[k];
    copy.quiz = q;
    return copy;
  }

  function startTest(s, drawn) {
    var saved = savedDraw(s);
    var drawnIds = (Array.isArray(drawn) && drawn.length) ? drawn.map(function (q) { return q.id; }) : null;
    /* نفس المجموعة المحفوظة بنفس الترتيب؟ الإجابات المحفوظة تُرجع في هذه الحالة فقط */
    var sameSet = !!(saved && drawnIds && saved.ids.length === drawnIds.length &&
      saved.ids.every(function (id, i) { return String(id) === String(drawnIds[i]); }));
    if (Array.isArray(drawn) && drawn.length) {
      saveDraw(s, drawn);
      var copy = {};
      for (var k in s) copy[k] = s[k];
      copy.quiz = drawn;
      s = copy;
    }
    activeTest = {
      id: s.id,
      quiz: (Array.isArray(drawn) && drawn.length) ? drawn : null,
      pinned: sameSet,
      index: 0,
      answers: new Array(s.quiz.length).fill(null),
      revealed: new Array(s.quiz.length).fill(false),
      startedAt: Date.now(),
      deadline: settings.timer ? Date.now() + s.testMinutes * 60 * 1000 : null
    };
    saveJSON(testKey(), activeTest);
    render();
    if (window.QZ_PROGRESS) {
      window.QZ_PROGRESS.get(s.id).then(function (d) {
        if (!d || !d.exists || !activeTest) return;
        if (d.submitted) {
          /* محاولة جديدة: نصفّر مسودة السيرفر ونكمل بالاختبار المفتوح الآن */
          resetDraft(s.id).then(function () { render(); });
          return;
        }
        if (Array.isArray(d.answers) && d.answers.length) {
          /* الإجابات المحفوظة تُرجع فقط لو الأسئلة الحالية هي نفس المسحوبة
             المحفوظة. غير ذلك تُصفَّر المسودة ويبدأ المتدرب نظيف، بدل ما
             إجابته تتقفل على سؤال تاني وتُحسب غلط. */
          if (!activeTest.pinned) {
            resetDraft(s.id).then(function () { render(); });
            return;
          }
          var arr = new Array(s.quiz.length).fill(null);
          d.answers.forEach(function (v, i) { if (i < arr.length) arr[i] = v; });
          activeTest.answers = arr;
        }
        if (d.remaining_seconds !== null && d.remaining_seconds !== undefined && settings.timer) {
          activeTest.deadline = Date.now() + Number(d.remaining_seconds) * 1000;
        }
        saveJSON(testKey(), activeTest);
        render();
      }).catch(function () {});
    }
  }

  /* محاولة جديدة: نسحب مجموعة أسئلة من قاعدة البيانات ثم نبدأ.
     لو السحب مش متاح أو فشل، نكمل بأسئلة الجلسة زي الأول. */
  function beginTest(s, btn) {
    var api = window.QUIZORA_API;
    var label = btn ? btn.innerHTML : '';
    if (!api || typeof api.drawQuestions !== 'function') { startTest(s); return; }
    if (btn) { btn.disabled = true; btn.textContent = 'جارٍ تجهيز الأسئلة…'; }
    var done = function () { if (btn) { btn.disabled = false; btn.innerHTML = label; } };
    var draw = function () {
      api.drawQuestions(s.id, quizSize(s)).then(function (list) {
        done();
        if (!list || !list.length) { startTest(s); return; }
        startTest(s, list);
      }).catch(function () {
        done();
        toast('تعذر سحب أسئلة جديدة — بدأنا بأسئلة الجلسة');
        startTest(s);
      });
    };
    /* فيه محاولة سابقة لنفس الكود والجلسة: نكمل بنفس الأسئلة بدل سحب جديد */
    var prev = savedDraw(s);
    if (prev) { done(); startTest(s, prev.quiz); return; }
    draw();
  }

  function bindTest(s, p) {
    s = withDrawn(s);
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
      beginTest(s, start);
    });
    var bm = document.getElementById('backMaterial');
    if (bm) bm.addEventListener('click', function () { location.hash = '#/session/' + s.id + '/material'; });

    if (!activeTest || activeTest.id !== s.id) {
      var retry0 = document.getElementById('retryTest');
      if (retry0) retry0.addEventListener('click', function () { lastResult = null; beginTest(s, retry0); });
      var back0 = document.getElementById('backList');
      if (back0) back0.addEventListener('click', function () { location.hash = '#/'; });
      var exp0 = document.getElementById('exportResult');
      if (exp0) exp0.addEventListener('click', function () { exportResult(s, lastResult.attempt); });
      if (lastResult) fillReview(s, lastResult.attempt);
      return;
    }

    /* قائمة أسئلة فعلية بعد التسليم: نص السؤال، إجابة المتدرب، والإجابة الصحيحة */
    function fillReview(sess, attempt) {
      var box = document.getElementById('reviewList');
      if (!box || !attempt || !Array.isArray(attempt.answers)) return;
      var qs = (Array.isArray(attempt.quiz) && attempt.quiz.length) ? attempt.quiz : sess.quiz;
      var rows = qs.map(function (q, i) {
        var v = attempt.answers[i];
        var empty = (v === null || v === undefined) || (Array.isArray(v) && v.length === 0) || (typeof v === 'string' && !v.trim());
        return { q: q, i: i, v: v, empty: empty };
      });
      box.innerHTML = rows.map(function (r) {
        return '<div class="rev-row">' +
          '<div class="rev-q"><b>' + (r.i + 1) + '.</b> ' + esc(r.q.q) + '</div>' +
          '<div class="rev-a">إجابتك: ' + (r.empty ? '<span class="muted">لم تُجب</span>' : esc(L.answerText(r.q, r.v))) + '</div>' +
          '<div class="rev-c" id="revC' + r.i + '"></div>' +
          '</div>';
      }).join('');
      rows.forEach(function (r) {
        if (r.empty || !window.QUIZORA_API || !window.QUIZORA_API.revealAnswer) return;
        window.QUIZORA_API.revealAnswer(r.q.id).then(function (res) {
          var cell = document.getElementById('revC' + r.i);
          if (!cell || !res) return;
          if (!absorbDragAnswer(r.q, res.answer)) r.q.answer = res.answer;
          var ok = L.isCorrect(r.q, r.v);
          cell.innerHTML = (ok ? '<span class="rev-ok">✓ صحيحة</span>' : '<span class="rev-no">✗ غير صحيحة</span>') +
            ' — الإجابة الصحيحة: <b>' + esc(L.answerText(r.q, r.q.answer)) + '</b>' +
            (r.q.page ? ' · <span class="muted">' + esc(String(r.q.page)) + '</span>' : '');
        }).catch(function () {});
      });
    }

    /* بعد كشف الإجابة في السحب: نرجّع التوزيع الصح للعناصر عشان التغذية الراجعة */
  function absorbDragAnswer(q, ans) {
    if (!q || q.type !== 'drag' || !ans || typeof ans !== 'object' || Array.isArray(ans)) return false;
    var its = Array.isArray(ans.items) ? ans.items : [];
    if (!its.length) return false;
    q.items = its.map(function (it) {
      return { t: String(it && it.t !== undefined ? it.t : (it && it.text) || ''), g: Number(it && it.g) };
    });
    if (Array.isArray(ans.groups) && ans.groups.length) q.groups = ans.groups.map(function (g) { return String(g); });
    q.answer = q.items.map(function (it) { return it.g; });
    return true;
  }

  function reveal() {
      if (!activeTest.revealed) activeTest.revealed = [];
      var q = s.quiz[activeTest.index];
      var i = activeTest.index;
      function show() {
        activeTest.revealed[i] = true;
        saveJSON(testKey(), activeTest);
        /* كل الأنواع الستة تمر من هنا عند كشف الإجابة */
        playFeedback(L.isCorrect(s.quiz[i], activeTest.answers[i]));
        render();
      }
      function afterSave() {
        if (q && (q.answer === undefined || q.answer === null) && window.QUIZORA_API && window.QUIZORA_API.revealAnswer) {
          window.QUIZORA_API.revealAnswer(q.id).then(function (r) {
            if (r) { if (!absorbDragAnswer(q, r.answer)) q.answer = r.answer; }
            show();
          }, function () { show(); });
          return;
        }
        show();
      }
      /* الكشف مشروط في السيرفر: السؤال لازم يكون متسجل في مسودة الكود،
         فبنحفظ الإجابة الأول وبعدها نطلب الإجابة الصحيحة. */
      if (window.QZ_PROGRESS && activeTest.answers[i] !== null && activeTest.answers[i] !== undefined) {
        var saved = window.QZ_PROGRESS.save(s.id, i, activeTest.answers[i], remainingSeconds(), s.quiz[i] && s.quiz[i].id);
        if (saved && saved.then) { saved.then(afterSave, afterSave); return; }
      }
      afterSave();
    }
    function setAnswer(v) {
      activeTest.answers[activeTest.index] = v;
      saveJSON(testKey(), activeTest);
      if (window.QZ_PROGRESS) {
        window.QZ_PROGRESS.save(s.id, activeTest.index, v, remainingSeconds(), s.quiz[activeTest.index] && s.quiz[activeTest.index].id);
      }
    }

    /* زر الصوت: نفس الزر ونفس الحفظ quizora-sound-v1 */
    var sndBtn = document.getElementById('soundToggle');
    if (sndBtn) sndBtn.addEventListener('click', function () {
      soundOn = !soundOn;
      saveJSON(SOUND_KEY, soundOn);
      if (soundOn) playTick();
      syncMusic(route());
      render();
    });

    /* single و tf: الكشف فور الاختيار */
    document.querySelectorAll('[data-opt]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (isRevealed()) return;
        setAnswer(Number(b.getAttribute('data-opt')));
        reveal();
      });
    });

    /* multi: اختيار أكثر من إجابة ثم تأكيد */
    document.querySelectorAll('[data-multi]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (isRevealed()) return;
        var k = Number(b.getAttribute('data-multi'));
        var cur = activeTest.answers[activeTest.index];
        cur = Array.isArray(cur) ? cur.slice() : [];
        var at = cur.indexOf(k);
        if (at >= 0) cur.splice(at, 1); else cur.push(k);
        cur.sort(function (x, y) { return x - y; });
        setAnswer(cur);
        playTick();
        render();
      });
    });

    /* order: تحريك الخطوة أعلى وأسفل */
    document.querySelectorAll('[data-move]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (isRevealed()) return;
        var qq = s.quiz[activeTest.index];
        var seq = L.orderSeq(qq, activeTest.answers[activeTest.index]);
        var pos = Number(b.getAttribute('data-pos'));
        var to = b.getAttribute('data-move') === 'up' ? pos - 1 : pos + 1;
        if (to < 0 || to >= seq.length) return;
        var tmp = seq[pos]; seq[pos] = seq[to]; seq[to] = tmp;
        setAnswer(seq);
        playTick();
        render();
      });
    });

    /* fill: كتابة الإجابة ثم Enter أو تأكيد */
    var fillEl = document.getElementById('fillInput');
    if (fillEl) {
      fillEl.addEventListener('input', function () {
        if (isRevealed()) return;
        setAnswer(fillEl.value);
      });
      fillEl.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || isRevealed()) return;
        e.preventDefault();
        setAnswer(fillEl.value);
        reveal();
      });
    }

    /* drag: سحب بالماوس أو بالإصبع، أو اختيار العنصر ثم المجموعة */
    bindDrag(s, setAnswer);

    var prev = document.getElementById('prevQ');
    var next = document.getElementById('nextQ');
    if (prev) prev.addEventListener('click', function () {
      if (activeTest.index > 0) { activeTest.index--; saveJSON(testKey(), activeTest); render(); }
    });
    if (next) next.addEventListener('click', function () {
      var curQ = s.quiz[activeTest.index];
      if (!isRevealed() && L.needsConfirm(curQ)) {
        var curV = activeTest.answers[activeTest.index];
        var empty = (curV === null || curV === undefined) ||
          (Array.isArray(curV) && curV.filter(function (x) { return x !== null && x !== undefined && x !== ''; }).length === 0) ||
          (typeof curV === 'string' && !curV.trim());
        if (empty) { toast('اختر إجابة أولًا'); return; }
        reveal();
        return;
      }
      if (activeTest.index < s.quiz.length - 1) {
        activeTest.index++;
        saveJSON(testKey(), activeTest);
        render();
      } else submitTest(s);
    });
    startTimer(s);
  }

  function bindDrag(s, setAnswer) {
    var board = document.getElementById('dragBoard');
    if (!board) return;
    var q = s.quiz[activeTest.index];
    var total = (q.items || []).length;
    var selected = null;
    var ghost = null, dragIdx = -1, moved = false, startX = 0, startY = 0;

    function answerArray() {
      var cur = activeTest.answers[activeTest.index];
      var arr = Array.isArray(cur) ? cur.slice() : [];
      for (var i = 0; i < total; i++) if (arr[i] === undefined) arr[i] = null;
      return arr;
    }
    function place(itemIdx, zoneIdx) {
      var arr = answerArray();
      arr[itemIdx] = zoneIdx;
      setAnswer(arr);
      playTick();
      render();
    }
    function unplace(itemIdx) {
      var arr = answerArray();
      arr[itemIdx] = null;
      setAnswer(arr);
      playTick();
      render();
    }
    function clearGhost() {
      if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
      ghost = null;
    }

    board.querySelectorAll('[data-item]').forEach(function (btn) {
      var idx = Number(btn.getAttribute('data-item'));
      var isPlaced = btn.parentNode && btn.parentNode.classList.contains('dz-body');

      btn.addEventListener('pointerdown', function (e) {
        if (isRevealed()) return;
        dragIdx = idx; moved = false; startX = e.clientX; startY = e.clientY;
        try { btn.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
      });

      btn.addEventListener('pointermove', function (e) {
        if (dragIdx !== idx || isRevealed()) return;
        var dx = e.clientX - startX, dy = e.clientY - startY;
        if (!moved && (Math.abs(dx) + Math.abs(dy)) > 8) {
          moved = true;
          ghost = btn.cloneNode(true);
          ghost.className = 'drag-item drag-ghost';
          ghost.style.left = e.clientX + 'px';
          ghost.style.top = e.clientY + 'px';
          document.body.appendChild(ghost);
          btn.classList.add('is-dragging');
        }
        if (moved && ghost) {
          ghost.style.left = e.clientX + 'px';
          ghost.style.top = e.clientY + 'px';
        }
      });

      btn.addEventListener('pointerup', function (e) {
        if (dragIdx !== idx) return;
        dragIdx = -1;
        clearGhost();
        btn.classList.remove('is-dragging');
        if (moved) {
          moved = false;
          var under = document.elementFromPoint(e.clientX, e.clientY);
          var zone = under && under.closest ? under.closest('[data-zone]') : null;
          if (zone) place(idx, Number(zone.getAttribute('data-zone')));
          return;
        }
        if (isPlaced) { unplace(idx); return; }
        /* اختيار عنصر من قائمة العناصر */
        if (selected === idx) {
          selected = null;
          btn.classList.remove('is-selected');
          return;
        }
        Array.prototype.forEach.call(board.querySelectorAll('.drag-item.is-selected'), function (x) {
          x.classList.remove('is-selected');
        });
        selected = idx;
        btn.classList.add('is-selected');
      });

      btn.addEventListener('pointercancel', function () {
        dragIdx = -1; moved = false;
        clearGhost();
        btn.classList.remove('is-dragging');
      });
    });

    board.querySelectorAll('[data-zone]').forEach(function (zone) {
      zone.addEventListener('click', function (e) {
        if (isRevealed() || selected === null) return;
        var target = e.target && e.target.closest ? e.target.closest('[data-item]') : null;
        if (target) return;
        place(selected, Number(zone.getAttribute('data-zone')));
      });
    });
  }

  function remainingSeconds() {
    if (!activeTest || !activeTest.deadline) return null;
    return Math.max(0, Math.round((activeTest.deadline - Date.now()) / 1000));
  }

  var timerHandle = null;
  function startTimer(s) {
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
    if (!settings.timer) return;
    var total = s.testMinutes * 60;
    function tick() {
      /* حارس: لو الاختبار اتسلم/اتقفل والمؤقت لسه شغال، ما نضربش TypeError */
      if (!activeTest || !activeTest.deadline) { clearInterval(timerHandle); timerHandle = null; return; }
      var left = Math.round((activeTest.deadline - Date.now()) / 1000);
      if (left < 0) left = 0;
      if (window.QZ_PROGRESS && left % 20 === 0) {
        window.QZ_PROGRESS.save(activeTest.id, null, null, left);
      }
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
    /* تحذير قبل التسليم لو فيه أسئلة من غير إجابة (٢٨ ديسمبر ٢٠٢٦):
       زر «تخطي» كان بيسمح بتسليم ناقص من غير ما الطالب ياخد باله. */
    if (!timedOut) {
      var blank = 0;
      for (var bi = 0; bi < s.quiz.length; bi++) {
        if (!L.isAnswered(s.quiz[bi], activeTest.answers[bi])) blank++;
      }
      if (blank > 0 && !window.confirm('فيه ' + blank + ' سؤال من غير إجابة من ' + s.quiz.length +
          '. تأكيد تسليم الاختبار؟')) return;
    }
    if (window.QZ_PROGRESS) window.QZ_PROGRESS.finish(s.id);
    var startedAt = new Date(activeTest.startedAt).toISOString();
    var answers = activeTest.answers.slice();
    var payload = {
      sessionId: s.id,
      name: myName() || '',
      seconds: L.clampSeconds(Math.round((Date.now() - activeTest.startedAt) / 1000)),
      timedOut: !!timedOut,
      startedAt: startedAt,
      answers: s.quiz.map(function (q, i) { return L.answerPayload(q, answers[i]); })
    };
    var attempt = {
      score: null,
      total: s.quiz.length,
      at: new Date().toISOString(),
      seconds: payload.seconds,
      answers: answers,
      quiz: s.quiz,
      timedOut: !!timedOut,
      name: payload.name,
      pending: true
    };
    lastResult = { sessionId: s.id, attempt: attempt };
    if (timerHandle) { clearInterval(timerHandle); timerHandle = null; }
    activeTest = null;
    try { localStorage.removeItem(testKey()); } catch (e) {}
    musicStop();
    playFinish();
    render();

    if (!window.QUIZORA_API) { attempt.pending = false; attempt.failed = true; attempt.error = 'لا يوجد اتصال بقاعدة البيانات'; render(); return; }
    window.QUIZORA_API.submitAttempt(payload).then(function (res) {
      attempt.score = res.score;
      attempt.total = res.total;
      attempt.at = res.at || attempt.at;
      attempt.pending = false;
      attempt.saved = true;
      clearDraw(s);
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
    var when = new Date(attempt.at);
    var lines = [];
    lines.push('مواهب — نتيجة اختبار');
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
    var qsF = (Array.isArray(attempt.quiz) && attempt.quiz.length) ? attempt.quiz : s.quiz;
    qsF.forEach(function (q, i) {
      var chosen = attempt.answers[i];
      var ok = L.isCorrect(q, chosen);
      lines.push((i + 1) + ') ' + (ok ? 'صحيحة' : 'خطأ') + ' — [' + L.QTYPE_NAMES[L.qType(q)] + '] ' + q.q + ' (' + q.page + ')');
      lines.push('   إجابة المتدرب: ' + L.answerText(q, chosen));
      if (!ok) lines.push('   الإجابة الصحيحة: ' + L.correctText(q));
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
      toast('تم تنزيل ملف النتيجة، أرسله إلى المدرب');
    } catch (e) {
      toast('لم يتم التنزيل تلقائيا. جرّب متصفحا آخر.');
    }
  }

  /* في السحب والإفلات: بيان كل عنصر ومجموعته الصحيحة */
  function dragBreakdown(q, v) {
    var placed = Array.isArray(v) ? v : [];
    return '<div class="drag-breakdown">' + (q.items || []).map(function (it, i) {
      var ok = Number(placed[i]) === Number(it.g);
      return '<span class="db-item ' + (ok ? 'ok' : 'no') + '">' + (ok ? '✓' : '✗') + ' ' + esc(it.t) +
        ' ← ' + esc(q.groups[it.g] || '') + '</span>';
    }).join('') + '</div>';
  }

  function resultPanel(s, attempt) {
    var scored = typeof attempt.score === 'number' && attempt.total;
    var pct = scored ? Math.round(attempt.score / attempt.total * 100) : 0;
    var ring = pct >= 80 ? '#13315c' : pct >= 50 ? '#d97706' : '#e11d48';
    var verdict = pct === 100 ? 'درجة كاملة. أداء ممتاز.' : pct >= 80 ? 'نتيجة قوية. راجع الأسئلة التي أخطأت فيها.' :
      pct >= 50 ? 'نتيجة مقبولة. أعد قراءة صفحات الأسئلة التي أخطأت فيها ثم أعد المحاولة.' :
      'تحتاج مراجعة للمادة قبل إعادة المحاولة.';

    return '' +
      '<div class="panel" style="--c1:' + s.c1 + ';--c2:' + s.c2 + '">' +
        '<div class="result">' +
          '<div class="score-ring" style="--pct:' + pct + ';--ring:' + ring + '">' +
            '<div class="score-in"><b>' + (scored ? attempt.score : '—') + '/' + attempt.total + '</b><span>' + (scored ? pct + '%' : '') + '</span></div>' +
          '</div>' +
          '<h2>' + (pct >= 50 ? 'أنهيت اختبار اليوم ' + s.n : 'تحتاج مراجعة') + '</h2>' +
          '<p class="verdict">' + verdict + (attempt.timedOut ? ' (انتهى الوقت قبل الإنهاء)' : '') + '</p>' +
          '<p class="hint" style="justify-content:center;margin-bottom:6px">' +
            (attempt.pending ? 'جار حفظ النتيجة في قاعدة البيانات…'
              : attempt.saved ? I.check + ' تم حفظ النتيجة في قاعدة البيانات وإرسالها إلى إدارة المواهب.'
              : attempt.failed ? I.warn + ' لم تُحفظ النتيجة: ' + esc(attempt.error || '') + ' — أرسل ملف النتيجة للمدرب.'
              : '') +
          '</p>' +
          '<div style="max-width:460px;margin:0 auto 16px">' +
            '<div class="bar"><div class="bar-fill" style="width:' + (scored ? pct : 0) + '%"></div></div>' +
            '<div class="progress-legend"><span>نسبتك في هذه الجلسة</span><span>' + (scored ? pct + '%' : '—') + '</span></div>' +
          '</div>' +
          '<div class="rules" style="margin-bottom:18px">' +
            '<div class="rule"><b>' + (scored ? attempt.score : '—') + '</b><span>إجابات صحيحة</span></div>' +
            '<div class="rule"><b>' + (scored ? (attempt.total - attempt.score) : '—') + '</b><span>إجابات خاطئة</span></div>' +
            '<div class="rule"><b>' + L.fmtClock(attempt.seconds) + '</b><span>زمن الحل</span></div>' +
          '</div>' +
          '<div class="actions" style="justify-content:center">' +
            '<button class="btn btn-primary" id="exportResult">' + I.download + ' تصدير النتيجة كملف</button>' +
            '<button class="btn btn-secondary" id="retryTest">إعادة الاختبار</button>' +
            '<button class="btn btn-quiet" id="backList">رجوع إلى الجلسات</button>' +
          '</div>' +
        '</div>' +
        myAttemptsBlock(s) +
        '<div class="section-head" style="margin:26px 0 10px"><div><h2 style="font-size:17px">مراجعة الأسئلة</h2>' +
        '<p>راجع الأسئلة التي أخطأت فيها مع المدرب، وموضعها في كتاب ' + esc(C.subjects[s.subject].name) + '.</p></div></div>' +
        '<div id="reviewList" class="review-list"><p class="hint">جارٍ تحضير قائمة الأسئلة…</p></div>' +
      '</div>';
  }

  /* ---------- سجل محاولات المتدرب ---------- */
  function attemptsRows(list, withSession) {
    return list.map(function (r, i) {
      var a = r.a;
      var pct = pctOf(a);
      var s = r.s;
      return '<tr>' +
        '<td>' + (i + 1) + '</td>' +
        (withSession ? '<td>' + (s ? 'اليوم ' + s.n + ' · ' + esc(s.title) : '—') + '</td>' : '') +
        '<td><b><span dir="ltr" style="unicode-bidi:isolate">' + a.score + '/' + a.total + '</span></b></td>' +
        '<td>' + pct + '%</td>' +
        '<td>' + whenLabel(a.at) + '</td>' +
        '<td>' + (a.seconds ? L.fmtClock(a.seconds) : '—') + '</td>' +
        '</tr>';
    }).join('');
  }
  function attemptsTable(list, withSession) {
    return '<div class="table-wrap"><table class="qz-table"><thead><tr>' +
      '<th>#</th>' + (withSession ? '<th>الجلسة</th>' : '') +
      '<th>الدرجة</th><th>النسبة</th><th>التاريخ</th><th>زمن الحل</th>' +
      '</tr></thead><tbody>' + attemptsRows(list, withSession) + '</tbody></table></div>';
  }
  /* جدول محاولات المتدرب في الجلسة نفسها، يظهر في شاشة النتيجة. */
  function myAttemptsBlock(s) {
    var list = attemptsOf(s.id);
    if (!list.length) return '';
    var rows = list.slice().reverse().map(function (a) { return { s: s, a: a }; });
    var b = L.bestScore(state, s.id);
    return '<div class="section-head" style="margin:26px 0 10px"><div><h2 style="font-size:17px">محاولاتك في هذه الجلسة</h2>' +
      '<p>عدد محاولاتك ' + list.length + (list.length > 1 && b ? ' — أفضل نتيجة ' + b.score + '/' + b.total : '') + '.</p></div>' +
      '<div class="hint"><a class="linklike" href="#/history">سجل محاولاتي كامل</a></div></div>' +
      attemptsTable(rows, false);
  }

  /* ---------- صفحة «سجلي»: كل محاولات المتدرب ---------- */
  function renderHistory() {
    var app = document.getElementById('app');
    var t = me();
    var rows = [];
    allSessions().forEach(function (s) {
      attemptsOf(s.id).forEach(function (a) { rows.push({ s: s, a: a }); });
    });
    rows.sort(function (x, y) { return String(y.a.at || '').localeCompare(String(x.a.at || '')); });

    var head = '<section class="hero"><div class="hero-grid"><div>' +
      '<span class="hero-eyebrow">' + I.check + ' سجل المتدرب</span>' +
      '<h1>سجل محاولاتي</h1>' +
      '<p class="hero-sub">' + esc(myName() || 'بدون اسم') + (t && t.code ? ' · كود ' + esc(t.code) : '') +
      ' · المجموعة ' + esc(C.group) + '</p>' +
      '</div></div></section>';

    if (!rows.length) {
      app.innerHTML = head +
        '<div class="panel" style="text-align:center;padding:34px">' +
        '<div style="font-size:30px;margin-bottom:10px">' + I.quiz + '</div>' +
        '<h2 style="font-size:19px;margin-bottom:8px">لا توجد محاولات بعد</h2>' +
        '<p class="hint" style="justify-content:center">أول ما تسلّم اختبار جلسة، نتيجتها تظهر هنا ومعاها نسبتك.</p>' +
        '<p style="margin-top:16px"><a class="btn btn-primary" href="#/">رجوع إلى الجلسات</a></p></div>';
      syncChrome();
      return;
    }

    var scores = rows.map(function (r) { return pctOf(r.a); });
    var avg = Math.round(scores.reduce(function (m, v) { return m + v; }, 0) / scores.length);
    var best = Math.max.apply(null, scores);
    var sessionsWith = {};
    rows.forEach(function (r) { sessionsWith[String(r.s && r.s.id)] = 1; });

    app.innerHTML = head +
      '<div class="progress-card" style="margin-bottom:16px">' +
        '<div class="progress-top"><b>' + rows.length + '</b><span>محاولة مسجلة</span></div>' +
        '<div class="progress-label">متوسط نسبتك في كل المحاولات</div>' +
        '<div class="bar"><div class="bar-fill" style="width:' + avg + '%"></div></div>' +
        '<div class="progress-legend"><span>المتوسط ' + avg + '%</span><span>أفضل نسبة ' + best + '%</span></div>' +
        '<div class="progress-stats">' +
          '<div class="pstat"><b>' + rows.length + '</b><span>عدد المحاولات</span></div>' +
          '<div class="pstat"><b>' + Object.keys(sessionsWith).length + '</b><span>جلسات اختبرتها</span></div>' +
          '<div class="pstat"><b>' + avg + '%</b><span>المتوسط</span></div>' +
        '</div>' +
      '</div>' +
      myLevelBlock(rows, avg, best) +
      '<div class="section-head"><div><h2>كل محاولاتي</h2>' +
      '<p>الدرجة والنسبة وتاريخ التسليم لكل محاولة، مرتبة من الأحدث.</p></div></div>' +
      attemptsTable(rows, true) +
      '<p style="margin-top:16px"><a class="btn btn-quiet" href="#/">رجوع إلى الجلسات</a></p>';
    syncChrome();
  }

  /* مستوى المتدرب وتطوره عبر محاولاته — كلها من محاولاته المسجلة بكوده */
  function myLevelBlock(rows, avg, best) {
    var chron = rows.slice().reverse();
    var lv = levelOf(avg);
    var first = chron.length ? pctOf(chron[0].a) : null;
    var lastP = chron.length ? pctOf(chron[chron.length - 1].a) : null;
    var diff = (first === null || lastP === null) ? null : lastP - first;
    var tail = chron.slice(-12);
    var series = tail.map(function (r) {
      var p = pctOf(r.a);
      return { label: (r.s ? 'ي' + r.s.n : '—'), value: p, color: levelColor(p) };
    });
    var bySub = {}, order = [];
    rows.forEach(function (r) {
      var s = r.s;
      if (!s) return;
      var k = String(s.subject);
      if (!bySub[k]) { bySub[k] = { name: (C.subjects[k] || {}).name || '—', correct: 0, total: 0, n: 0 }; order.push(k); }
      bySub[k].correct += r.a.score;
      bySub[k].total += r.a.total;
      bySub[k].n++;
    });
    var subRows = order.map(function (k) {
      var o = bySub[k];
      var p = o.total ? Math.round(o.correct / o.total * 100) : null;
      var l = levelOf(p);
      return '<tr>' +
        '<td>' + esc(o.name) + '</td>' +
        '<td>' + o.n + '</td>' +
        '<td><b>' + (p === null ? '—' : p + '%') + '</b></td>' +
        '<td><span style="padding:2px 9px;border-radius:999px;font-size:12px;color:#fff;background:' + levelColor(p) + '">' + l.label + '</span></td>' +
        '<td><div class="bar" style="width:110px"><div class="bar-fill" style="width:' + (p || 0) + '%;background:' + levelColor(p) + '"></div></div></td>' +
      '</tr>';
    }).join('');
    return '<div class="progress-card" style="margin-bottom:16px">' +
      '<div class="progress-top"><b>' + lv.label + '</b><span>مستواك العام</span></div>' +
      '<div class="progress-label">تطور نسبتك في آخر ' + tail.length + ' محاولة (من الأقدم إلى الأحدث)</div>' +
      chartCols(series, { height: 170, title: 'تطور نسبتك' }) +
      '<div class="progress-legend">' +
        '<span>أول محاولة ' + (first === null ? '—' : first + '%') + '</span>' +
        '<span>آخر محاولة ' + (lastP === null ? '—' : lastP + '%') + '</span>' +
        '<span>الفرق ' + (diff === null ? '—' : (diff > 0 ? '+' : '') + diff + ' نقطة') + '</span>' +
        '<span>أفضل نسبة ' + best + '%</span>' +
      '</div>' +
      (order.length ? '<div class="table-wrap" style="margin-top:12px"><table class="qz-table"><thead><tr>' +
        '<th>المادة</th><th>محاولات</th><th>النسبة</th><th>المستوى</th><th></th></tr></thead><tbody>' + subRows + '</tbody></table></div>' : '') +
      '<p class="hint" style="margin-top:10px">مستواك محسوب من كل محاولاتك المسجلة بكودك، على أي جهاز تدخل منه.</p>' +
    '</div>';
  }

  /* ---------- صفحة «رسائلي»: مراسلة الإدارة ---------- */
  function renderMessages() {
    var app = document.getElementById('app');
    var t = me();
    var head = '<section class="hero"><div class="hero-grid"><div>' +
      '<span class="hero-eyebrow">' + I.user + ' تواصل مع الإدارة</span>' +
      '<h1>رسائلي</h1>' +
      '<p class="hero-sub">' + esc(myName() || 'بدون اسم') + (t && t.code ? ' · كود ' + esc(t.code) : '') +
      ' · المجموعة ' + esc(C.group) + '</p>' +
      '</div></div></section>';
    app.innerHTML = head +
      '<div class="panel" style="margin-bottom:16px">' +
        '<h2 style="font-size:17px;margin-bottom:6px">راسل إدارة المواهب</h2>' +
        '<p class="hint" style="margin-bottom:10px">اكتب سؤالك أو ملاحظتك، وتوصل الإدارة باسمك وكودك ووقت الإرسال.</p>' +
        '<textarea id="msgBody" rows="4" maxlength="2000" placeholder="اكتب رسالتك هنا…" ' +
          'style="width:100%;box-sizing:border-box;padding:12px;border:1px solid #cbd5e1;border-radius:12px;font:inherit;line-height:1.9;resize:vertical"></textarea>' +
        '<div style="display:flex;align-items:center;gap:10px;margin-top:10px;flex-wrap:wrap">' +
          '<button class="btn btn-primary" id="msgSend" type="button">إرسال الرسالة</button>' +
          '<span class="hint" id="msgState"></span>' +
        '</div>' +
      '</div>' +
      '<div class="section-head"><div><h2>رسائلي السابقة</h2><p>رسائلك وردود الإدارة عليها، من الأحدث.</p></div></div>' +
      '<div id="msgList"><p class="hint">جار التحميل…</p></div>' +
      '<p style="margin-top:16px"><a class="btn btn-quiet" href="#/">رجوع إلى الجلسات</a></p>';

    function fmt(iso) {
      if (!iso) return '';
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      return arDate(L.isoDate(d)) + ' · ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    }

    function paint(list) {
      var box = document.getElementById('msgList');
      if (!box) return;
      if (!list || !list.length) {
        box.innerHTML = '<div class="panel" style="text-align:center;padding:26px"><p class="hint" style="justify-content:center">مفيش رسائل لسه. أول رسالة تكتبها هتظهر هنا مع رد الإدارة.</p></div>';
        return;
      }
      var unreadAdmin = [];
      box.innerHTML = list.map(function (m) {
        var isAdmin = m.direction === 'admin';
        if (isAdmin && !m.read) unreadAdmin.push(m.id);
        return '<div class="panel" style="margin-bottom:12px">' +
          '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
            '<b style="font-size:14px">' + (isAdmin ? esc(m.title || 'رسالة من الإدارة') : 'رسالتك') +
              (isAdmin ? ' <span style="font-size:11.5px;color:#3b6ea8">— من الإدارة</span>' : '') + '</b>' +
            '<span class="hint" style="font-size:12px">' + esc(fmt(m.at)) + '</span>' +
          '</div>' +
          '<p style="margin:8px 0 0;line-height:1.9">' + esc(m.body) + '</p>' +
          (isAdmin ? '' :
          (m.reply
            ? '<div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:#eef6ff;border:1px solid #cfe3ff">' +
                '<b style="font-size:13px;color:#13315c">رد الإدارة</b>' +
                '<p style="margin:6px 0 0;line-height:1.9">' + esc(m.reply) + '</p>' +
                '<span class="hint" style="font-size:12px">' + esc(fmt(m.replied_at)) + '</span>' +
              '</div>'
            : '<p class="hint" style="margin-top:8px;font-size:12px">لم يصل رد بعد.</p>')) +
        '</div>';
      }).join('');
      if (unreadAdmin.length && window.QUIZORA_API && window.QUIZORA_API.adminMessageRead) {
        unreadAdmin.forEach(function (id) { window.QUIZORA_API.adminMessageRead(id); });
      }
    }

    function loadList() {
      if (!window.QUIZORA_API || !window.QUIZORA_API.myMessages) { paint([]); return; }
      window.QUIZORA_API.myMessages().then(paint).catch(function () { paint([]); });
    }

    var btn = document.getElementById('msgSend');
    var state = document.getElementById('msgState');
    if (btn) btn.addEventListener('click', function () {
      var ta = document.getElementById('msgBody');
      var text = ta ? ta.value.trim() : '';
      if (text.length < 2) { if (state) state.textContent = 'اكتب رسالة أولًا.'; return; }
      if (!window.QUIZORA_API || !window.QUIZORA_API.sendMessage) { if (state) state.textContent = 'لا يوجد اتصال بقاعدة البيانات.'; return; }
      btn.disabled = true;
      if (state) state.textContent = 'جار الإرسال…';
      window.QUIZORA_API.sendMessage(text).then(function () {
        if (ta) ta.value = '';
        if (state) state.textContent = 'تم إرسال رسالتك إلى إدارة المواهب.';
        loadList();
      }).catch(function (e) {
        if (state) state.textContent = 'تعذر الإرسال: ' + (e && e.message ? e.message : '');
      }).then(function () { btn.disabled = false; });
    });
    loadList();
  }

  /* ---------- صوت الإشعارات (Web Audio، بدون ملفات) ---------- */
  var SND_KEY = 'quizora-notif-sound';
  var sndOn = (function () {
    try { var v = localStorage.getItem(SND_KEY); return v === null ? true : v === '1'; } catch (e) { return true; }
  })();
  var sndCtx = null, sndLastUnread = null, sndPlays = 0;

  function sndSave() {
    try { localStorage.setItem(SND_KEY, sndOn ? '1' : '0'); } catch (e) {}
  }

  function sndPlay() {
    if (!sndOn) return false;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      sndCtx = sndCtx || new AC();
      if (sndCtx.state === 'suspended' && sndCtx.resume) sndCtx.resume();
      var t0 = sndCtx.currentTime + 0.02;
      [880, 1174.66].forEach(function (f, i) {
        var o = sndCtx.createOscillator(), g = sndCtx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, t0 + i * 0.17);
        g.gain.setValueAtTime(0.0001, t0 + i * 0.17);
        g.gain.exponentialRampToValueAtTime(0.16, t0 + i * 0.17 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.17 + 0.15);
        o.connect(g);
        g.connect(sndCtx.destination);
        o.start(t0 + i * 0.17);
        o.stop(t0 + i * 0.17 + 0.17);
      });
      sndPlays++;
      window.__notifSoundPlays = sndPlays;
      return true;
    } catch (e) { return false; }
  }

  function sndToggle() {
    sndOn = !sndOn;
    sndSave();
    if (sndOn) sndPlay();
    var b = document.getElementById('qzSndToggle');
    if (b) b.textContent = sndOn ? 'الصوت: مفعل' : 'الصوت: مكتوم';
    return sndOn;
  }

  function sndMaybePlay(unread) {
    if (unread > 0 && sndLastUnread !== null && unread > sndLastUnread) sndPlay();
    sndLastUnread = unread;
  }

  /* ---------- جرس الإشعارات ---------- */
  var notifItems = [], notifUnread = 0, notifLoaded = false;

  function notifBadge() {
    var c = document.getElementById('qzBellCount');
    if (!c) return;
    if (notifUnread > 0) { c.textContent = notifUnread; c.style.display = 'inline-block'; }
    else { c.style.display = 'none'; }
  }

  function ensureBell(host) {
    if (document.getElementById('qzBell')) { notifBadge(); return; }
    var bell = document.createElement('button');
    bell.id = 'qzBell';
    bell.type = 'button';
    bell.setAttribute('aria-label', 'الإشعارات');
    bell.style.cssText = 'position:relative;display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;' +
      'border:1px solid #dbe3ee;background:#fff;font:inherit;font-size:13px;cursor:pointer;margin-inline-start:8px';
    bell.innerHTML = '<span style="font-size:15px">\uD83D\uDD14</span>' +
      '<span id="qzBellCount" style="display:none;min-width:18px;height:18px;line-height:18px;border-radius:999px;' +
      'background:#c5342b;color:#fff;font-size:11px;font-weight:700;padding:0 5px;text-align:center"></span>';
    bell.addEventListener('click', function () { toggleNotifPanel(); });
    host.appendChild(bell);
    notifBadge();
  }

  function loadNotifs() {
    if (!window.QUIZORA_API || !window.QUIZORA_API.notifications) return;
    window.QUIZORA_API.notifications().then(function (res) {
      notifItems = (res && res.items) || [];
      notifUnread = (res && res.unread) || 0;
      notifLoaded = true;
      notifBadge();
      sndMaybePlay(notifUnread);
    }).catch(function () {});
  }

  function toggleNotifPanel() {
    var p = document.getElementById('qzNotifPanel');
    if (p) { p.remove(); return; }
    p = document.createElement('div');
    p.id = 'qzNotifPanel';
    p.style.cssText = 'position:fixed;top:172px;left:16px;z-index:9999;width:min(360px,92vw);max-height:70vh;overflow:auto;' +
      'background:#fff;border:1px solid #e2e8f0;border-radius:16px;box-shadow:0 18px 40px rgba(15,23,42,.18);padding:10px;font-size:13.5px';
    p.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 6px 8px;gap:8px;flex-wrap:wrap">' +
        '<b>الإشعارات</b>' +
        '<span style="display:flex;gap:6px;align-items:center">' +
          '<button type="button" id="qzSndToggle" style="border:1px solid #dbe3ee;background:#fff;border-radius:999px;padding:4px 10px;font:inherit;font-size:12px;cursor:pointer">' + (sndOn ? 'الصوت: مفعل' : 'الصوت: مكتوم') + '</button>' +
          '<button type="button" id="qzSndTest" style="border:1px solid #dbe3ee;background:#fff;border-radius:999px;padding:4px 10px;font:inherit;font-size:12px;cursor:pointer">تجربة الصوت</button>' +
          '<button type="button" id="qzNotifClose" style="border:0;background:transparent;font:inherit;cursor:pointer;color:#64748b">إغلاق</button>' +
        '</span></div>' +
      (notifItems.length ? notifItems.map(function (it) {
        return '<div style="padding:9px;border-radius:10px;margin-bottom:6px;background:' + (it.read ? '#f8fafc' : '#eef6ff') + '">' +
          '<div style="font-weight:700">' + esc(it.title) + '</div>' +
          '<div style="color:#475569;line-height:1.8">' + esc(it.body || '') + '</div>' +
          '<div style="color:#94a3b8;font-size:11.5px;margin-top:4px">' + esc(whenLabel(it.at)) + '</div>' +
        '</div>';
      }).join('') : '<p style="color:#64748b;text-align:center;padding:16px 0">لا توجد إشعارات.</p>');
    document.body.appendChild(p);
    var close = document.getElementById('qzNotifClose');
    if (close) close.addEventListener('click', function () { p.remove(); });
    var st = document.getElementById('qzSndToggle');
    if (st) st.addEventListener('click', function () { sndToggle(); });
    var stt = document.getElementById('qzSndTest');
    if (stt) stt.addEventListener('click', function () { sndPlay(); });
    var keys = notifItems.filter(function (it) { return !it.read; }).map(function (it) { return it.key; });
    if (keys.length && window.QUIZORA_API && window.QUIZORA_API.notificationsRead) {
      window.QUIZORA_API.notificationsRead(keys).then(function () {
        notifItems = notifItems.map(function (it) { it.read = true; return it; });
        notifUnread = 0;
        notifBadge();
      }).catch(function () {});
    }
  }

  /* ---------- الرسم الرئيسي ---------- */
  function render() {
    var r = route();
    if (r.view === 'session') renderSession(r);
    else if (r.view === 'schedule') renderSchedule();
    else if (r.view === 'materials') renderMaterials();
    else if (r.view === 'attendance') renderAttendance();
    else if (r.view === 'history') renderHistory();
    else if (r.view === 'messages') renderMessages();
    else renderList();
    syncChrome();
    syncMusic(r);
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
        saveJSON(testKey(), activeTest);
      }
      render();
    });
    var reset = document.getElementById('previewReset');
    if (reset) reset.addEventListener('click', function () {
      state = { sessions: {} };
      activeTest = null;
      lastResult = null;
      saveJSON(STORE_KEY, state);
      try { localStorage.removeItem(testKey()); } catch (e) {}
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
