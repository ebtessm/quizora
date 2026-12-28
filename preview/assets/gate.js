/* ============================================================================
   مواهب — بوابة الكود
   لا دخول للمجموعة أو الاختبار بدون كود صحيح، والكود هو مصدر الاسم.
   قاعدة مهمة: البوابة تفتح مرة واحدة لكل جلسة تصفح (كل تاب)، فلو متدرب
   تانية استلمت الجهاز لازم تدخل بكودها، والاسم القديم لا يبقى في الخانة.
   ============================================================================ */
(function () {
  'use strict';

  var CODE_KEY = 'quizora-code-v1';
  var NAME_KEY = 'quizora-course-name-v1';
  var DEVICE_KEY = 'quizora-device-v1';
  var OPEN_KEY = 'quizora-unlocked';

  function clean(v) {
    var s = String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ').trim();
    if (s === '—' || s === '-') return '';
    return s;
  }
  function pathGroup() {
    var m = location.pathname.match(/\/g(\d)\//i);
    return m ? ('G' + m[1]) : '';
  }
  function apiBase() {
    var cfg = window.QUIZORA_CONFIG || {};
    if (cfg.apiBase) {
      var b = String(cfg.apiBase);
      return b.replace(/\/*$/, '/') + 'api.asp';
    }
    return pathGroup() ? '../server/api.asp' : 'server/api.asp';
  }
  function uuid() {
    try {
      if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
      var b = new Uint8Array(16);
      window.crypto.getRandomValues(b);
      b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
      var h = [];
      for (var i = 0; i < 16; i++) { h.push(('0' + b[i].toString(16)).slice(-2)); }
      var s = h.join('');
      return s.slice(0, 8) + '-' + s.slice(8, 12) + '-' + s.slice(12, 16) + '-' + s.slice(16, 20) + '-' + s.slice(20);
    } catch (e) { return '00000000-0000-4000-8000-000000000000'; }
  }
  function device() {
    var v = null;
    try { v = localStorage.getItem(DEVICE_KEY); } catch (e) {}
    if (!v) { v = uuid(); try { localStorage.setItem(DEVICE_KEY, v); } catch (e) {} }
    return v;
  }
  /* الجلسة محفوظة في sessionStorage: تبقى مع إعادة تحميل الصفحة (F5)، وتنتهي
     بإغلاق التاب أو بالانتقال إلى صفحة أخرى. */
  function readCode() {
    try {
      var r = sessionStorage.getItem(CODE_KEY);
      if (!r) r = localStorage.getItem(CODE_KEY);
      return r ? JSON.parse(r) : null;
    } catch (e) { return null; }
  }
  function saveCode(o) {
    /* يُحفظ في التاب وفي الجهاز: المتدرب لا يُطلب منه الكود مرة أخرى عند
       الانتقال بين صفحات البوابة أو فتح التمرين في تاب جديد. */
    try { sessionStorage.setItem(CODE_KEY, JSON.stringify(o)); } catch (e) {}
    try { localStorage.setItem(CODE_KEY, JSON.stringify(o)); } catch (e) {}
  }
  function setName(v) {
    try {
      var s = clean(v);
      if (s) localStorage.setItem(NAME_KEY, JSON.stringify(s));
      else localStorage.removeItem(NAME_KEY);
    } catch (e) {}
  }
  function unlockedThisTab() {
    try { if (sessionStorage.getItem(OPEN_KEY) === '1') return true; } catch (e) {}
    try { return localStorage.getItem(OPEN_KEY) === '1'; } catch (e) { return false; }
  }
  function markUnlocked() {
    try { sessionStorage.setItem(OPEN_KEY, '1'); } catch (e) {}
    try { localStorage.setItem(OPEN_KEY, '1'); } catch (e) {}
  }

  function publish(info) {
    window.QUIZORA_TRAINEE = info ? {
      code: info.code, group_id: info.group_id, session_id: info.session_id,
      full_name: clean(info.full_name), job_title: info.job_title, department: info.department,
      sessions: Array.isArray(info.sessions) ? info.sessions.map(Number) : null
    } : null;
  }

  function styles() {
    var css = document.createElement('style');
    css.textContent =
      '#qzGate{position:fixed;inset:0;z-index:99999;background:#f6f8fb;display:flex;align-items:center;justify-content:center;padding:20px}' +
      '#qzGate .qzcard{background:#fff;border:1px solid #e5e9ef;border-radius:18px;padding:26px 22px;max-width:400px;width:100%;text-align:center;box-shadow:0 18px 40px rgba(15,23,42,.08);font-family:inherit}' +
      '#qzGate h2{margin:0 0 8px;font-size:20px;color:#13315c}' +
      '#qzGate p{margin:0 0 16px;font-size:13.5px;color:#64748b;line-height:1.9}' +
      '#qzGate input{width:100%;box-sizing:border-box;padding:14px;border:1px solid #cbd5e1;border-radius:12px;font-size:20px;text-align:center;letter-spacing:6px;text-transform:uppercase;direction:ltr;font-family:inherit}' +
      '#qzGate input.qzName{font-size:16px;letter-spacing:0;text-transform:none;direction:rtl;margin-top:10px}' +
      '#qzGate button{margin-top:12px;width:100%;padding:13px;border:0;border-radius:12px;background:#13315c;color:#fff;font-size:15px;font-weight:700;cursor:pointer;font-family:inherit}' +
      '#qzGate button:disabled{opacity:.6}' +
      '#qzGate .qzerr{color:#b91c1c;font-size:13.5px;margin-top:10px;min-height:18px}' +
      '#qzGate .qzhint{font-size:11.5px;color:#94a3b8;margin-top:8px}';
    document.head.appendChild(css);
  }

  /* التحقق من الكود في وضع السحابة: دالة قاعدة البيانات تُرجع المجموعة فقط،
     ولا تُرجع أي كود آخر. */
  function sbCfg() {
    var c = window.QUIZORA_CONFIG || {};
    return { url: String(c.supabaseUrl || '').replace(/\/+$/, ''), key: String(c.supabaseAnonKey || '') };
  }
  function sbCheck(code) {
    var c = sbCfg();
    if (!c.url || !c.key) return Promise.reject(new Error('إعداد قاعدة البيانات غير مكتمل.'));
    return fetch(c.url + '/rest/v1/rpc/qz_code_check', {
      method: 'POST',
      headers: { 'apikey': c.key, 'Authorization': 'Bearer ' + c.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_code: code })
    }).then(function (r) { return r.json(); });
  }
  function sbRedeem(code, name) {
    var c = sbCfg();
    if (!c.url || !c.key) return Promise.reject(new Error('إعداد قاعدة البيانات غير مكتمل.'));
    return fetch(c.url + '/rest/v1/rpc/qz_redeem_code', {
      method: 'POST',
      headers: { 'apikey': c.key, 'Authorization': 'Bearer ' + c.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_code: code, p_name: name || '' })
    }).then(function (r) { return r.json(); });
  }
  function sbLog(code, fromGroup, codeGroup, result) {
    var c = sbCfg();
    if (!c.url || !c.key) return;
    try {
      fetch(c.url + '/rest/v1/code_attempts', {
        method: 'POST',
        headers: { 'apikey': c.key, 'Authorization': 'Bearer ' + c.key, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
        body: JSON.stringify([{ entered_code: code, from_group: fromGroup || null, code_group: codeGroup || null, result: result }])
      });
    } catch (e) {}
  }

  /* البوابة مفتوحة: نستبدل سطر «جار تحميل الجلسات» بنص واضح للمتدرب */
  function quietPlaceholder() {
    try {
      var app = document.getElementById('app');
      if (!app) return;
      if ((app.textContent || '').indexOf('جار تحميل') < 0) return;
      app.innerHTML = '<div class="panel" style="max-width:520px;margin:48px auto;text-align:center">' +
        '<p style="color:#475569;font-size:15px">أدخل كودك في الأعلى لعرض جلسات مجموعتك.</p></div>';
    } catch (e) {}
  }

  function lock() {
    styles();
    quietPlaceholder();
    var box = document.createElement('div');
    box.id = 'qzGate';
    box.innerHTML = '<div class="qzcard">' +
      '<h2>مواهب</h2>' +
      '<p>أدخل الكود الخاص بك للوصول إلى المجموعة والاختبار.</p>' +
      '<input id="qzCode" maxlength="6" autocomplete="off" placeholder="------" inputmode="latin">' +
      '<input id="qzName" class="qzName" maxlength="60" placeholder="الاسم الكامل" autocomplete="off" hidden>' +
      '<button id="qzGo">دخول</button>' +
      '<div class="qzerr" id="qzErr"></div>' +
      '<div class="qzhint">اطلب الكود من المدرب.</div>' +
      '</div>';
    document.body.appendChild(box);
    document.body.style.overflow = 'hidden';

    var btn = document.getElementById('qzGo');
    var inp = document.getElementById('qzCode');
    var nm = document.getElementById('qzName');
    var err = document.getElementById('qzErr');

    function go() {
      var code = String(inp.value || '').replace(/\s+/g, '').toUpperCase();
      if (code.length !== 6) { err.textContent = 'الكود من 6 خانات.'; inp.focus(); return; }
      btn.disabled = true;
      err.textContent = 'جار التحقق من الكود…';
      var CFG0 = window.QUIZORA_CONFIG || {};
      if (String(CFG0.mode || '') === 'supabase') {
        var here = pathGroup();
        sbRedeem(code, '').then(function (res) {
          var reason = res && res.reason;
          if (!res || !res.ok) {
            if (reason === 'inactive') {
              err.textContent = 'الكود موقوف. راجع المدرب.';
            } else {
              err.textContent = 'الكود غير صحيح.';
            }
            btn.disabled = false;
            return;
          }
          var got = String(res.group_id || '').toUpperCase();
          if (here && got && got !== here) {
            sbLog(code, here, got, 'wrong_group');
            err.innerHTML = 'هذا الكود لمجموعة ' + got + '. <a href="../' + got.toLowerCase() + '/">الانتقال إلى بوابة المجموعة</a>';
            btn.disabled = false;
            return;
          }
          var holder = clean(res.trainee_name) || 'متدرب';
          saveCode({ code: res.code || code, group_id: got, session_id: res.session_id, full_name: holder, sb: 1,
                     sessions: Array.isArray(res.sessions) ? res.sessions : null });
          setName(holder);
          markUnlocked();
          publish({ code: res.code || code, group_id: got, session_id: res.session_id, full_name: holder,
                    sessions: Array.isArray(res.sessions) ? res.sessions : null });
          location.hash = '';
          location.reload();
        }).catch(function () {
          err.textContent = 'تعذر الاتصال بقاعدة البيانات. أعد المحاولة.';
          btn.disabled = false;
        });
        return;
      }
      var url = apiBase() + '?a=code_enter&device=' + encodeURIComponent(device()) + '&code=' + encodeURIComponent(code);
      fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || j.error) {
          var map = { 'code not found': 'الكود غير صحيح.', 'code inactive': 'الكود موقوف. راجع المدرب.' };
          err.textContent = map[j && j.error] || ('تعذر الدخول: ' + (j && j.error ? j.error : 'خطأ غير معروف'));
          btn.disabled = false;
          return;
        }
        var name = clean(j.full_name);
        if (!name) {
          /* الكود مش مسمّى: نطلب الاسم مرة واحدة ونحفظه مع الكود على الجهاز */
          nm.hidden = false;
          nm.focus();
          var typed = clean(nm.value);
          if (typed.length < 2) {
            err.textContent = 'الكود صحيح لكنه غير مسجل باسم. أدخل الاسم الكامل.';
            btn.disabled = false;
            return;
          }
          name = typed;
        }
        saveCode({ code: j.code || code, group_id: j.group_id, session_id: j.session_id, full_name: name, job_title: j.job_title, department: j.department });
        setName(name);
        markUnlocked();
        publish({ code: j.code || code, group_id: j.group_id, session_id: j.session_id, full_name: name, job_title: j.job_title, department: j.department });
        location.hash = '';
        location.reload();
      }).catch(function () {
        err.textContent = 'تعذر الاتصال بالخادم. أعد المحاولة.';
        btn.disabled = false;
      });
    }
    btn.onclick = go;
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { go(); } });
    nm.addEventListener('keydown', function (e) { if (e.key === 'Enter') { go(); } });
    setTimeout(function () { inp.focus(); }, 250);
  }

  /* وضع السحابة: بوابة الكود مفعّلة عبر دالة قاعدة البيانات. */
  var CFG = window.QUIZORA_CONFIG || {};
  if (String(CFG.mode || '') === 'supabase') {
    /* حذف أي كود محفوظ من النسخة التجريبية القديمة (بلا وسم تحقق) */
    var stale = readCode();
    if (stale && !stale.sb) {
      try {
        localStorage.removeItem(CODE_KEY); localStorage.removeItem(OPEN_KEY);
        sessionStorage.removeItem(CODE_KEY); sessionStorage.removeItem(OPEN_KEY);
      } catch (e) {}
    }
  }

  function clearAll() {
    if (window.QZ_SESSION && window.QZ_SESSION.clearTrainee) { window.QZ_SESSION.clearTrainee(); return; }
    try {
      localStorage.removeItem(CODE_KEY); localStorage.removeItem(NAME_KEY);
      localStorage.removeItem('quizora-course-state-v1'); localStorage.removeItem('quizora-course-settings-v1');
    } catch (e) {}
    try { sessionStorage.removeItem(CODE_KEY); sessionStorage.removeItem(OPEN_KEY); } catch (e) {}
  }
  window.QZ_GATE = { clear: function () { clearAll(); location.reload(); }, info: readCode };

  /* إعادة التحميل (F5) تُبقي جلسة المتدرب، والانتقال إلى صفحة أخرى ينهيها. */
  var NAV_TYPE = (function () {
    try {
      var e = performance.getEntriesByType('navigation')[0];
      return e && e.type ? e.type : 'navigate';
    } catch (err) { return 'navigate'; }
  })();
  /* لم يعد يُمسح الكود عند الانتقال بين صفحات البوابة: الجلسة تبقى محفوظة
     حتى يضغط المتدرب «تغيير الكود» أو «خروج»، مع إعادة التحقق من الكود
     في قاعدة البيانات عند كل تحميل. */

  var info = readCode();
  var grp = pathGroup();
  publish(info);
  /* تحديث قائمة الجلسات المسموحة من قاعدة البيانات عند كل تحميل */
  (function () {
    var c = sbCfg();
    if (!info || !info.code || !c.url || !c.key) return;
    fetch(c.url + '/rest/v1/rpc/qz_code_check', {
      method: 'POST',
      headers: { 'apikey': c.key, 'Authorization': 'Bearer ' + c.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_code: info.code })
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (!res || !res.ok) return;
      var sess = Array.isArray(res.sessions) ? res.sessions.map(Number) : null;
      if (!sess) return;
      var next = { code: info.code, group_id: info.group_id, session_id: info.session_id,
                   full_name: info.full_name, sb: 1, sessions: sess };
      try { sessionStorage.setItem(CODE_KEY, JSON.stringify(next)); localStorage.setItem(CODE_KEY, JSON.stringify(next)); } catch (e) {}
      publish(next);
      if (window.QZ_ACCESS_CHANGED) { try { window.QZ_ACCESS_CHANGED(sess); } catch (e) {} }
    }).catch(function () {});
  })();
  if (info && info.code && String((window.QUIZORA_CONFIG || {}).mode || '') === 'supabase') {
    var cc = sbCfg();
    if (cc.url && cc.key) {
      fetch(cc.url + '/rest/v1/rpc/qz_code_check', {
        method: 'POST',
        headers: { apikey: cc.key, Authorization: 'Bearer ' + cc.key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_code: info.code })
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (!res || !res.ok) {
          clearAll();
          location.reload();
        }
      }).catch(function () {});
    }
  }
  if (info && info.code && unlockedThisTab() && (!grp || !info.group_id || String(info.group_id).toUpperCase() === grp)) {
    /* داخل بالفعل في نفس التاب: الاسم يظل هو اسم الكود */
    if (info.full_name) setName(info.full_name);
    return;
  }
  lock();
})();
