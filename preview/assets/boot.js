/* ============================================================================
   كويزورا — الإقلاع
   يجلب بيانات المجموعة وتقدم هذا الجهاز من قاعدة البيانات، ثم يحمل واجهة
   البوابة (logic.js ثم app.js) بنفس الشكل الذي بنيت به النسخة المعتمدة.
   ============================================================================ */
(function () {
  'use strict';

  var STORE_KEY = 'quizora-course-state-v1';
  var SETTINGS_KEY = 'quizora-course-settings-v1';

  /* مسار مجلد assets مهما كان عمق الصفحة (‎/g1/‎ أو الجذر) */
  var ASSET_BASE = (function () {
    try {
      var src = document.currentScript && document.currentScript.src;
      if (src) return src.replace(/boot\.js(\?.*)?$/, '');
    } catch (e) {}
    return 'assets/';
  })();

  /* جذر التطبيق: مسار assets بلا assets نفسها. صفحة الجذر تعطي ''، وصفحة
     المجموعة تعطي '../'، وعلى IIS داخل مجلد افتراضي تعطي '../' كذلك.
     تستخدمه store.js لبناء مسارات ملفات PDF من جذر التطبيق لا من الصفحة. */
  var APP_ROOT = ASSET_BASE.replace(/assets\/?$/, '');
  window.QUIZORA_ROOT = APP_ROOT;

  function showError(msg, detail) {
    var app = document.getElementById('app');
    if (!app) return;
    app.innerHTML =
      '<div class="panel" style="max-width:640px;margin:40px auto;text-align:center">' +
        '<h2 style="font-size:19px;margin-bottom:10px">تعذر الاتصال بقاعدة البيانات</h2>' +
        '<p style="color:#475569;line-height:1.9">' + (msg || '') + '</p>' +
        (detail ? '<p class="hint" style="justify-content:center;margin-top:12px;font-size:12px;opacity:.8">' + detail + '</p>' : '') +
        '<p style="margin-top:18px"><button class="btn btn-quiet" onclick="location.reload()">إعادة المحاولة</button></p>' +
      '</div>';
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('تعذر تحميل ' + src)); };
      document.body.appendChild(s);
    });
  }

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function start() {
    var cfg = window.QUIZORA_CONFIG || {};
    var group = window.QUIZORA_GROUP || 'G1';
    /* طبقة التخزين تُحمّل ببصمة وقت قبل إنشاء الواجهة، فلا يقرأ المتصفح نسخة
       قديمة من الكاش بينما ملفات الواجهة نسخة جديدة. */
    var storeStamp = '?v=qz14-' + Math.floor(Date.now() / 60000);
    loadScript(ASSET_BASE + 'store.js' + storeStamp)
      .then(function () { return loadScript(ASSET_BASE + 'store-supabase.js' + storeStamp); })
      .then(function () { return loadScript(ASSET_BASE + 'store-iis.js' + storeStamp); })
      .then(function () { run(cfg, group); })
      .catch(function (e) { showError(esc(e && e.message ? e.message : String(e))); });
  }

  function run(cfg, group) {
    var api;
    try {
      api = window.QUIZORA_STORE.create(cfg, group);
    } catch (e) {
      showError(esc(e.message));
      return;
    }

    var names = (window.QZ_NAMES && window.QZ_NAMES.load) ? window.QZ_NAMES.load() : Promise.resolve({});
    Promise.all([api.bootstrap(), api.progress(), api.settings(), names]).then(function (res) {
      var course = res[0], state = res[1], settings = res[2];

      window.COURSE = course;
      window.QUIZORA_API = api;
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(state));
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({ timer: settings.timer }));
      } catch (e) {}

      document.title = 'كويزورا — بوابة المتدربين | ' + (course.groupName || course.group);
      var chip = document.getElementById('groupCode');
      if (chip) chip.textContent = course.group;
      var gname = document.getElementById('groupName');
      if (gname) gname.textContent = course.groupName || course.group;
      var used = Object.keys(course.subjects).filter(function (k) {
        return course.sessions.some(function (x) { return x.subject === k; });
      });
      var countChip = document.getElementById('countChip');
      if (countChip) countChip.textContent = used.length + ' مواد · ' + course.sessions.length + ' جلسة';
      var footLine = document.getElementById('footerLine');
      if (footLine) {
        footLine.textContent = 'كويزورا · نسخة قاعدة البيانات — ' + (course.groupName || course.group) +
          ' · ' + used.length + ' مواد · ' + course.sessions.length + ' جلسة';
      }

      /* بصمة وقت على ملفات الواجهة: تمنع إن المتصفح يخلط نسخة قديمة مع نسخة
         جديدة بعد أي تحديث، لأن الملفات بتتغير مع بعض. */
      var stamp = '?v=' + Math.floor(Date.now() / 60000);
      return loadScript(ASSET_BASE + 'logic.js' + stamp)
        .then(function () { return loadScript(ASSET_BASE + 'pdf-search.js?v=12'); })
        .then(function () { return loadScript(ASSET_BASE + 'app.js' + stamp); });
    }).catch(function (e) {
      showError(esc(e && e.message ? e.message : String(e)));
      if (window.console) console.error(e);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
