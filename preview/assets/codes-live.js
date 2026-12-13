/* كويزورا — أكواد الحضور على الموقع الحقيقي (GitHub + Supabase)
   إضافة فقط: لا يوجد في هذا الملف أي تعديل أو حذف لأي جلسة أو دخول.
   المفتاح الوحيد القابل للتغيير هو تفعيل الكود أو إيقافه. */
(function () {
  'use strict';

  var IMP = window.QUIZORA_IMPORT;
  var S = window.QUIZORA_STORE;
  var cfg = window.QUIZORA_CONFIG || {};
  var base = String(cfg.supabaseUrl || '').replace(/\/+$/, '');
  var anon = String(cfg.supabaseAnonKey || '');
  function tn(v) { return (window.QZ_NAMES && window.QZ_NAMES.pick) ? window.QZ_NAMES.pick(null, v) : v; }
  if (window.QZ_NAMES && window.QZ_NAMES.load) { try { window.QZ_NAMES.load(); } catch (e) {} }
  var TOKEN_KEY = 'quizora-instructor-token';
  var EMAIL_KEY = 'quizora-instructor-email';

  var GROUP = 'G1';
  var SUBJ = {};
  var SESS = [];
  var CODES = [];
  var $ = function (s) { return document.querySelector(s); };

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function token() { try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }
  function userEmail() { try { return sessionStorage.getItem(EMAIL_KEY) || ''; } catch (e) { return ''; } }
  function setSession(t, e) {
    try {
      if (t) { sessionStorage.setItem(TOKEN_KEY, t); sessionStorage.setItem(EMAIL_KEY, e || ''); }
      else { sessionStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(EMAIL_KEY); }
    } catch (err) {}
  }
  function headers(extra) {
    var h = {
      apikey: anon,
      Authorization: 'Bearer ' + (token() || anon),
      Accept: 'application/json',
      'x-device-id': S.deviceId()
    };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  function get(path) { return S.jsonFetch(base + '/rest/v1/' + path, { headers: headers() }); }
  function rpc(name, body) {
    return S.jsonFetch(base + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body)
    });
  }
  function signIn(mail, pass) {
    mail = /@/.test(String(mail)) ? String(mail).trim() : String(mail).trim() + '@quizora.app';
    return S.jsonFetch(base + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { apikey: anon, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: mail, password: pass })
    }).then(function (r) {
      if (!r || !r.access_token) throw new Error('تعذر الدخول.');
      if (window.QZ_SESSION) window.QZ_SESSION.clearTrainee();
      setSession(r.access_token, (r.user && r.user.email) || mail);
      return r.user || {};
    }, function (e) {
      throw new Error(/invalid/i.test(e.message || '') ? 'البريد أو كلمة المرور غير صحيحة.' : (e.message || 'تعذر الدخول.'));
    });
  }
  function enc(v) { return encodeURIComponent(v); }

  function loadSubjects() {
    return get('subjects?select=id,short_name,name').then(function (rows) {
      SUBJ = {};
      (rows || []).forEach(function (r) { SUBJ[r.id] = r.short_name || r.name; });
    });
  }
  function loadSessions() {
    var cols = 'id,day_no,session_date,subject_id,instructor';
    return get('sessions?select=' + cols + '&group_id=eq.' + enc(GROUP) + '&order=day_no.asc')
      .then(function (rows) { SESS = rows || []; return SESS; });
  }
  function sessionOf(id) {
    for (var i = 0; i < SESS.length; i++) if (String(SESS[i].id) === String(id)) return SESS[i];
    return null;
  }

  /* ---------- المدرب: توليد الأكواد وتفعيلها ---------- */
  function stateChip(active) {
    return active
      ? '<span class="st st-new">نشط</span>'
      : '<span class="st st-error">موقوف</span>';
  }

  function renderCodes() {
    var box = $('#codeList');
    if (!box) return;
    var sid = $('#codeSession') ? $('#codeSession').value : '';
    var list = CODES.filter(function (c) { return String(c.session_id) === String(sid); });
    if (!list.length) { box.innerHTML = '<span class="imp-empty">لا توجد أكواد.</span>'; return; }
    var head = '<thead><tr><th>الكود</th><th>المتدرب</th><th>الحالة</th><th></th></tr></thead>';
    var body = list.map(function (c) {
      return '<tr data-code-row="' + esc(c.id) + '"><td dir="ltr"><span class="code">' + esc(c.code) + '</span></td>' +
        '<td>' + esc(c.trainee_name || '—') + '</td>' +
        '<td>' + (/^[A-Z0-9]{6}$/.test(c.code) ? stateChip(c.active) : '<span class="st st-error">غير صالح للبوابة (صيغة قديمة)</span>') + '</td>' +
        '<td><button class="btn btn-ghost" type="button" data-code="' + esc(c.id) + '" data-active="' + (c.active ? '1' : '0') + '">' +
        (c.active ? 'إيقاف' : 'تنشيط') + '</button></td></tr>';
    }).join('');
    box.innerHTML = '<div class="imp-scroll"><table class="imp-table">' + head + '<tbody>' + body + '</tbody></table></div>';
  }

  var codeFetch = 0;
  function signInNote(box) {
    box.innerHTML = '<div class="imp-empty">سجّلي الدخول لعرض هذه البيانات. ' +
      '<a href="#loginCard" onclick="var c=document.getElementById(\'loginCard\');if(c){c.hidden=false;c.scrollIntoView({block:\'start\'});}return false;">تسجيل الدخول</a></div>';
  }
  function refreshCodes() {
    var sel = $('#codeSession'), box = $('#codeList');
    if (!sel || !box) return Promise.resolve([]);
    var sid = sel.value, group = GROUP, request = ++codeFetch;
    CODES = [];
    if (!token()) { signInNote(box); return Promise.resolve([]); }
    if (!sid) { box.textContent = 'يجب اختيار جلسة.'; return Promise.resolve([]); }
    box.textContent = 'جارٍ تحميل الأكواد…';
    return get('session_codes?select=id,code,session_id,active,created_at,trainee_name&group_id=eq.' + enc(group) + '&session_id=eq.' + enc(sid) + '&order=created_at.desc,id.desc').then(function(rows) {
      if (request !== codeFetch || group !== GROUP || sid !== sel.value) return [];
      if (!Array.isArray(rows)) throw new Error('تعذّر تحميل الأكواد.');
      CODES = rows;
      renderCodes();
      return rows;
    }).catch(function(error) {
      if (request === codeFetch) box.textContent = 'تعذّر تحميل الأكواد. يُرجى إعادة المحاولة.';
      throw error;
    });
  }
  function generateCodes(sid,n,name) {
    return window.QZ_MANAGE.api('codes_generate',{session:sid,count:n,name:name||''}).then(function(rows) {
      if (!Array.isArray(rows) || rows.length !== n) throw new Error('تعذّر تأكيد توليد الأكواد.');
      return rows;
    });
  }
  function setCodeActive(id,next) {
    return window.QZ_MANAGE.api('code_update',{code_id:id,active:next?'1':'0'}).then(function(r) {
      if (!r || !r.ok) throw new Error('تعذّر تغيير حالة الكود.');
      return refreshCodes();
    });
  }

  function fillSessionPicker() {
    var sel = $('#codeSession');
    if (!sel) return;
    var prev = sel.value;
    sel.innerHTML = SESS.map(function (s) {
      var label = 'اليوم ' + s.day_no + ' · ' + (SUBJ[s.subject_id] || '') + ' · ' + s.session_date;
      return '<option value="' + esc(s.id) + '">' + esc(label) + '</option>';
    }).join('');
    if (prev && Array.from(sel.options).some(function(o) { return o.value === prev; })) sel.value = prev;
  }

  var CODES_BOUND = false;

  function initImportCodes() {
    var sel = $('#codeSession');
    if (!sel) return;
    if (CODES_BOUND) { fillSessionPicker(); return refreshCodes(); }
    CODES_BOUND = true;
    fillSessionPicker();
    refreshCodes().catch(function(){});
    sel.addEventListener('change', function () { $('#genMsg').hidden = true; refreshCodes().catch(function(){}); });
    $('#genBtn').addEventListener('click', function () {
      var n = Number($('#attCount').value), sid = sel.value, group = GROUP;
      var wantName = $('#genName') ? String($('#genName').value || '').trim() : '';
      var msg = $('#genMsg'), btn = $('#genBtn'), grp = $('#groupSel'), generated = false;
      msg.hidden = false; msg.className = 'imp-msg err';
      if (!sid || !Number.isInteger(n) || n < 1 || n > 60) { msg.textContent = 'يجب اختيار جلسة وإدخال عدد صحيح من 1 إلى 60.'; return; }
      msg.className = 'imp-msg'; msg.textContent = 'جارٍ توليد الأكواد…';
      btn.disabled = true; sel.disabled = true; if (grp) grp.disabled = true;
      generateCodes(sid,n,wantName).then(function(made) {
        generated = true;
        return refreshCodes().then(function(shown) {
          var visible = new Set(shown.map(function(c) { return String(c.id); }));
          if (group !== GROUP || sel.value !== sid || !made.every(function(c) { return visible.has(String(c.id)); })) throw new Error('تعذّر التحقق من ظهور الأكواد.');
          msg.className = 'imp-msg ok'; msg.textContent = 'تم توليد ' + made.length + ' كود.';
        });
      }).catch(function() {
        msg.className = 'imp-msg err';
        msg.textContent = generated ? 'حُفظت الأكواد، لكن تعذّر تأكيد ظهورها. يُرجى تحديث الصفحة قبل إعادة التوليد.' : 'تعذّر تأكيد التوليد. يُرجى التحقق من القائمة قبل إعادة المحاولة.';
      }).finally(function() { btn.disabled = false; sel.disabled = false; if (grp) grp.disabled = false; });
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-code]') : null;
      if (!b) return;
      var id = b.getAttribute('data-code');
      var next = b.getAttribute('data-active') !== '1';
      b.disabled = true;
      setCodeActive(id,next)
        .catch(function () { b.disabled = false; });
    });
  }

  /* ---------- صفحة الأكواد والحضور ---------- */
  function hhmm(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }


  function dmy(v) {
    if (!v) return '';
    var s = String(v);
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[3] + '/' + m[2] + '/' + m[1];
    return s;
  }

  function attendanceRows() {
    return get('attendance_view?select=*&group_id=eq.' + enc(GROUP) + '&order=session_date.asc,code.asc')
      .then(function (rows) { return rows || []; });
  }

  function renderAttendance(rows) {
    var box = $('#attBody');
    if (!box) return;
    if (!token()) { box.innerHTML = '<tr><td colspan="8"><span class="imp-empty">سجّلي الدخول لعرض الحضور. <a href="#loginCard">تسجيل الدخول</a></span></td></tr>'; return; }
    if (!rows.length) { box.innerHTML = '<tr><td colspan="8"><span class="imp-empty">لا توجد أكواد.</span></td></tr>'; return; }
    box.innerHTML = rows.map(function (r) {
      return '<tr>' +
        '<td>' + esc(r.day_no) + '</td>' +
        '<td dir="ltr"><span class="code">' + esc(r.code) + '</span></td>' +
        '<td>' + stateChip(r.active) + '</td>' +
        '<td class="mid">' + esc(r.name || '') + '</td>' +
        '<td class="mid">' + esc(r.job_title || '') + '</td>' +
        '<td class="mid">' + esc(r.department || '') + '</td>' +
        '<td dir="ltr">' + esc(dmy(r.session_date)) + '</td>' +
        '<td dir="ltr">' + esc(hhmm(r.entered_at)) + '</td>' +
        '</tr>';
    }).join('');
  }

  function exportAttendance(rows) {
    var head = ['اليوم', 'الكود', 'الحالة', 'الاسم', 'المسمى الوظيفي', 'الإدارة', 'التاريخ', 'وقت الدخول', 'عدد الدخول', 'المادة', 'المدرب'];
    var data = [head].concat(rows.map(function (r) {
      return [
        r.day_no, r.code, r.active ? 'نشط' : 'موقوف', r.name || '', r.job_title || '',
        r.department || '', dmy(r.session_date), hhmm(r.entered_at), r.entries || 0,
        SUBJ[r.subject_id] || '', tn(r.instructor)
      ];
    }));
    var blob = IMP.writeXlsx(data, { sheetName: 'الأكواد' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'attendance-' + GROUP + '.xlsx';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  function initAttendance() {
    if (!$('#attBody')) return;
    var cache = [];
    function load() {
      return attendanceRows().then(function (rows) { cache = rows; renderAttendance(rows); });
    }
    var sel = $('#groupSel');
    if (sel) sel.addEventListener('change', function () { GROUP = sel.value; load(); });
    $('#exportBtn').addEventListener('click', function () { if (cache.length) exportAttendance(cache); });
    load();
    if (sel && window.QZ_GROUPS) {
      window.QZ_GROUPS.load().then(function () {
        window.QZ_GROUPS.fill(sel, GROUP);
        GROUP = sel.value || GROUP;
        return load();
      }).catch(function () {});
    }
  }

  /* ---------- شاشة الكود للمتدرب ---------- */
  var GATE_MSG = {
    'bad code': 'الكود غير صحيح.',
    'inactive code': 'الكود موقوف.',
    'no device': 'تعذر التعرف على الجهاز.',
    'name mismatch': 'الاسم غير مطابق للكود.'
  };

  function initGate() {
    if (!$('#gateForm')) return;
    $('#gateBtn').addEventListener('click', function () {
      var msg = $('#gateMsg');
      var code = ($('#gCode').value || '').trim();
      var name = ($('#gName').value || '').trim();
      var title = ($('#gTitle').value || '').trim();
      var dept = ($('#gDept').value || '').trim();
      if (!code || !name) { msg.hidden = false; msg.className = 'imp-msg err'; msg.textContent = 'الاسم والكود مطلوبان.'; return; }
      msg.hidden = false; msg.className = 'imp-msg'; msg.textContent = '';
      rpc('redeem_session_code', { p_code: code, p_name: name, p_title: title, p_dept: dept })
        .then(function (sessionId) {
          return Promise.all([loadSubjects(), loadSessions()]).then(function () {
            var s = sessionOf(sessionId);
            var card = $('#gateResult');
            card.hidden = false;
            card.innerHTML = '<div class="imp-card">' +
              '<h2>اليوم ' + esc(s ? s.day_no : '') + '</h2>' +
              '<p style="margin:0;font-size:14px">' + esc(SUBJ[s ? s.subject_id : ''] || '') + ' · ' + esc(s ? s.session_date : '') + ' · ' + esc(tn(s ? s.instructor : '')) + '</p>' +
              '</div>';
            $('#gateForm').hidden = true;
            msg.hidden = true;
          });
        })
        .catch(function (e) {
          msg.className = 'imp-msg err';
          msg.textContent = GATE_MSG[e.message] || 'تعذر الدخول.';
        });
    });
  }

  function boot() {
    initGate();
    if ($('#attBody')) { initAttendance(); return; }
    if ($('#codeSession')) {
      if (!token()) return;
      loadSubjects().then(loadSessions).then(initImportCodes);
    }
  }
  boot();

  window.QZ_CODES = {
    group: function () { return GROUP; },
    codes: function () { return CODES.slice(); },
    sessions: function () { return SESS.slice(); },
    refresh: function () { return refreshCodes(); },
    generate: function (sid, n) { return generateCodes(sid,n).then(refreshCodes); },
    setActive: function (id, on) { return setCodeActive(id,!!on); },
    attendance: function () { return attendanceRows(); },
    exportRows: function (rows) { exportAttendance(rows); },
    signIn: signIn,
    initCodes: function () { return loadSubjects().then(loadSessions).then(initImportCodes); },
    setGroup: function (g) { GROUP = g; return loadSubjects().then(loadSessions).then(initImportCodes); },
    hasToken: function () { return !!token(); }
  };
})();
