/* مواهب — إدارة الجلسات (وضع سيرفر العمل: IIS + SQL Server) */
(function () {
  'use strict';
  var API = 'server/api.asp';
  var state = { group: 'G1', sessions: [], subjects: [], current: null, codes: [] };

  function el(id) { return document.getElementById(id); }
  /* اسم المدرب الرسمي من دليل المدربين */
  function tn(v) { return (window.QZ_NAMES && window.QZ_NAMES.pick) ? window.QZ_NAMES.pick(null, v) : v; }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function api(action, params) {
    if (window.QZ_MANAGE && window.QZ_MANAGE.api) return window.QZ_MANAGE.api(action, params);
    var body = new URLSearchParams();
    body.set('a', action); body.set('device', (function () { try { var v = localStorage.getItem('quizora-device-v1'); if (!v) { v = (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID() : '00000000-0000-4000-8000-000000000001'; localStorage.setItem('quizora-device-v1', v); } return v; } catch (e) { return '00000000-0000-4000-8000-000000000001'; } })());
    Object.keys(params || {}).forEach(function (k) {
      if (params[k] !== undefined && params[k] !== null && params[k] !== '') body.set(k, params[k]);
    });
    return fetch(API, { method: 'POST', body: body, credentials: 'same-origin' })
      .then(function (r) { return r.text(); })
      .then(function (t) {
        try { return JSON.parse(t); } catch (e) { return { error: t ? t.slice(0, 200) : 'empty response' }; }
      })
      .catch(function (e) { return { error: String(e) }; });
  }

  /* ---------------- login ---------------- */
  function gate() {
    el('manageContent').hidden = true;
    el('group').disabled = true;
    api('whoami').then(function (r) {
      if (r && r.email) {
        el('loginCard').hidden = true;
        el('manageContent').hidden = false;
        el('group').disabled = false;
        state.role = r.role || '';
        if (state.role === 'viewer') document.body.classList.add('qz-readonly');
        state.sessionIds = new Set((r.sessionIds || []).map(String));
        el('who').textContent = 'مدرب';
        el('lvAdd').disabled = !canManageLeaves();
        loadLeaveTrainees();
        loadSubjects();
        safeLoadGroups().then(function () { loadSessions(); });
        loadTrainers();
        loadLeaves();
        loadExams();
      } else {
        el('loginCard').hidden = false;
        if (r && r.expired) el('loginErr').textContent = 'انتهت جلسة الدخول. يُرجى تسجيل الدخول مجددًا.';
        if (r && r.unavailable) el('loginErr').textContent = 'تعذّر التحقق من جلسة الدخول. يُرجى المحاولة مجددًا.';
      }
    });
  }
  el('loginBtn').onclick = function () {
    var email = el('email').value.trim(), password = el('pwd').value;
    if (!email || !password) { el('loginErr').textContent = 'البريد أو اسم المستخدم وكلمة المرور مطلوبان.'; return; }
    api('login', { password: password, email: email }).then(function (r) {
      if (r && r.email) { el('loginErr').textContent = ''; gate(); }
      else { el('loginErr').textContent = 'البريد أو كلمة المرور غير صحيحة.'; }
    });
  };

  /* ---------------- data ---------------- */
  function loadGroups() {
    try {
      if (!window.QZ_GROUPS || !window.QZ_GROUPS.load) return Promise.resolve();
    } catch (e) { return Promise.resolve(); }
    return window.QZ_GROUPS.load().then(function () {
      var sel = el('group');
      var prev = state.group || sel.value || 'G1';
      window.QZ_GROUPS.fill(sel, prev);
      state.group = sel.value || prev;
    }).catch(function () {});
  }
  function safeLoadGroups() {
    try { return loadGroups(); } catch (e) { return Promise.resolve(); }
  }

  function loadSubjects() {
    api('catalogue').then(function (r) {
      state.subjects = (r && r.subjects) || [];
      var sel = el('fSubject');
      sel.innerHTML = state.subjects.map(function (s) {
        return '<option value="' + esc(s.id) + '">' + esc(s.name) + '</option>';
      }).join('');
    });
  }

  function loadSessions() {
    el('rows').innerHTML = '<tr><td colspan="8" class="muted">جار التحميل…</td></tr>';
    var group = state.group;
    var names = (window.QZ_NAMES && window.QZ_NAMES.load) ? window.QZ_NAMES.load() : Promise.resolve({});
    Promise.all([api('manage_sessions', { group: group }), names]).then(function (res) {
      var r = res[0];
      if (group !== state.group) return;
      if (!Array.isArray(r)) {
        el('rows').innerHTML = '<tr><td colspan="8" class="err">' + esc((r && r.error) || 'تعذر التحميل') + '</td></tr>';
        return;
      }
      if (state.role === 'trainer') r = r.filter(function(s) { return state.sessionIds.has(String(s.id)); });
      state.sessions = r;
      el('groupMeta').textContent = state.group + ' · ' + r.length + ' جلسة';
      fillSessions();
      el('rows').innerHTML = r.map(function (s) {
        var mat = s.material_file
          ? '<span class="tag">' + esc(s.material_name || s.material_file) + '</span>'
          : '<span class="muted">' + esc(s.pdf_path || '—') + '</span>';
        return '<tr>' +
          '<td data-l="اليوم">' + esc(s.day_no) + ' · ' + esc(s.weekday || '') + '</td>' +
          '<td data-l="التاريخ">' + esc(toDmy(s.session_date)) + '<div class="muted">' + esc(String(s.start_time || '').slice(0, 5)) + ' – ' + esc(String(s.end_time || '').slice(0, 5)) + '</div></td>' +
          '<td data-l="المادة">' + esc(s.subject_name) + '</td>' +
          '<td data-l="المدرب">' + esc(tn(s.instructor)) + '</td>' +
          '<td data-l="مدة اختبار قبل">' + esc(s.pre_test_minutes != null ? s.pre_test_minutes : s.test_minutes) + ' د</td>' +
          '<td data-l="مدة اختبار بعد">' + esc(s.post_test_minutes != null ? s.post_test_minutes : s.test_minutes) + ' د</td>' +
          '<td data-l="ملف المادة">' + mat + '</td>' +
          '<td class="acts" data-l="إجراءات"><div class="row">' +
            '<button class="quiet" data-edit="' + esc(s.id) + '">تعديل</button>' +
            '<button class="quiet" data-mat="' + esc(s.id) + '">مادة</button>' +
            '<button class="quiet" data-codes="' + esc(s.id) + '">أكواد</button>' +
            (s.cancelled_at
              ? '<span class="tag off">ملغى</span><button class="quiet" data-undel="' + esc(s.id) + '">رجوع</button>'
              : '<button class="quiet" data-del="' + esc(s.id) + '">إلغاء</button>') +
          '</div></td>' +
        '</tr>';
      }).join('');
      bindRows();
    });
  }

  function bindRows() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-edit]'), function (b) {
      b.onclick = function () { openEdit(Number(b.getAttribute('data-edit'))); };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-mat]'), function (b) {
      b.onclick = function () { assignMaterial(Number(b.getAttribute('data-mat'))); };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-del]'), function (b) {
      b.onclick = function () {
        var id = Number(b.getAttribute('data-del'));
        api('session_attempts', { session: id }).then(function (n) {
          var count = Number(n) || 0;
          var msg = 'إلغاء الجلسة رقم ' + id + '؟\nعدد المحاولات المرتبطة بها: ' + count + '\nالبيانات هتفضل في القاعدة وممكن ترجعها.';
          if (!window.confirm(msg)) return;
          api('session_cancel', { session: id, reason: 'إلغاء من شاشة إدارة الجلسات' }).then(function (r) {
            if (!(r && r.ok)) { window.alert('تعذر الإلغاء'); return; }
            load();
          });
        });
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-undel]'), function (b) {
      b.onclick = function () {
        api('session_uncancel', { session: Number(b.getAttribute('data-undel')) }).then(function (r) {
          if (!(r && r.ok)) { window.alert('تعذر الرجوع'); return; }
          load();
        });
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-codes]'), function (b) {
      b.onclick = function () { openCodes(Number(b.getAttribute('data-codes'))); };
    });
  }

  /* مدة الجلسة بالدقايق من وقت البداية والنهاية */
  function isoOf(v) {
    var m = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(String(v || '').replace(/[^0-9\/\-]/g, '').trim());
    return m ? (m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2)) : '';
  }

  function minutesBetween(a, b) {
    function m(t) { var p = String(t || '').split(':'); return (Number(p[0]) || 0) * 60 + (Number(p[1]) || 0); }
    var d = m(b) - m(a);
    return d > 0 ? d : null;
  }

  function toIso(v) {
    var t = String(v || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t);
    if (!m) return '';
    var d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return '';
    return y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2);
  }
  function toDmy(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return m ? (m[3] + '/' + m[2] + '/' + m[1]) : '';
  }

  function findSession(id) {
    return state.sessions.filter(function (s) { return Number(s.id) === Number(id); })[0];
  }

  /* ---------------- edit + audit ---------------- */
  function openEdit(id) {
    var s = findSession(id);
    if (!s) return;
    state.current = s;
    var hd = el('editPanel').querySelector('h2');
    if (hd && hd.firstChild) hd.firstChild.nodeValue = 'تعديل الجلسة ';
    el('editTitle').textContent = '— ' + s.day_no + ' · ' + s.session_date;
    el('fSubject').value = s.subject_id;
    el('fInstructor').value = tn(s.instructor) || '';
    el('fDate').value = toDmy(s.session_date);
    el('fPre').value = s.pre_test_minutes != null ? s.pre_test_minutes : (s.test_minutes || 10);
    el('fPost').value = s.post_test_minutes != null ? s.post_test_minutes : (s.test_minutes || 10);
    el('fStart').value = String(s.start_time || '').slice(0, 5);
    el('fTime').textContent = (s.end_time || '—');
    el('editErr').textContent = '';
    el('editPanel').style.display = 'block';
    loadAudit(id);
    el('editPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openCreate() {
    state.current = { create: true };
    var h = el('editPanel').querySelector('h2');
    if (h && h.firstChild) h.firstChild.nodeValue = 'إضافة جلسة ';
    el('editTitle').textContent = '— في ' + state.group;
    el('fSubject').value = (state.subjects[0] && state.subjects[0].id) || '';
    el('fInstructor').value = '';
    el('fDate').value = '';
    el('fPre').value = 10;
    el('fPost').value = 10;
    el('fStart').value = '';
    el('fTime').textContent = '—';
    el('editErr').textContent = '';
    el('editPanel').style.display = 'block';
    el('editPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function loadAudit(id) {
    api('session_audit', { session: id }).then(function (r) {
      var rows = Array.isArray(r) ? r : [];
      if (!rows.length) {
        el('auditRows').innerHTML = '<tr><td colspan="3" class="muted">لا تعديلات بعد.</td></tr>';
        return;
      }
      el('auditRows').innerHTML = rows.map(function (a) {
        var ch = [];
        try { ch = JSON.parse(a.changes) || []; } catch (e) { ch = []; }
        var LBL = { subject: 'المادة', instructor: 'المدرب', instructor_id: 'المدرب', date: 'التاريخ',
                    minutes: 'مدة الاختبار', pre_minutes: 'مدة اختبار قبل', post_minutes: 'مدة اختبار بعد',
                    material_name: 'اسم المادة', material_file: 'الملف' };
        var txt = ch.map(function (c) { return esc(LBL[c.field] || c.field) + ': ' + esc(c.old_value) + ' ← ' + esc(c.new_value); }).join(' · ');
        return '<tr><td>' + esc(a.changed_at) + '</td><td>' + esc(a.changed_by) + '</td><td>' + txt + '</td></tr>';
      }).join('');
    });
  }

  if (el('addSessionBtn')) el('addSessionBtn').onclick = openCreate;

  el('cancelBtn').onclick = function () { el('editPanel').style.display = 'none'; state.current = null; };

  el('saveBtn').onclick = function () {
    var s = state.current;
    if (!s) return;
    el('editErr').textContent = '';
    if (s.create) {
      var iso = toIso(el('fDate').value);
      if (!iso) { el('editErr').textContent = 'التاريخ بصيغة يوم/شهر/سنة، مثال 29/11/2026.'; return; }
      if (!el('fSubject').value) { el('editErr').textContent = 'المادة مطلوبة.'; return; }
      api('session_create', {
        group: state.group, subject: el('fSubject').value, instructor: el('fInstructor').value,
        date: iso, start: (el('fStart').value || (state.groupRow && state.groupRow.start_time) || null),
        minutes: (state.groupRow && state.groupRow.duration_minutes) || 45
      }).then(function (r) {
        if (r && r.error) { el('editErr').textContent = r.error; return; }
        el('editPanel').style.display = 'none';
        state.current = null;
        load();
      });
      return;
    }
    api('session_update', {
      session: s.id,
      subject: el('fSubject').value,
      instructor: el('fInstructor').value,
      date: toIso(el('fDate').value),
      start: el('fStart').value,
      minutes: minutesBetween(s.start_time, s.end_time),
      pre_minutes: el('fPre').value,
      post_minutes: el('fPost').value,
      by: 'instructor'
    }).then(function (r) {
      if (r && r.ok) {
        el('editPanel').style.display = 'none';
        state.current = null;
        loadSessions();
      } else {
        el('editErr').textContent = (r && r.error) || 'تعذر الحفظ';
      }
    });
  };

  /* ---------------- material ---------------- */
  function assignMaterial(id) {
    var s = findSession(id);
    if (!s) return;
    api('pdf_files').then(function (files) {
      openMaterialModal(id, s, Array.isArray(files) ? files : []);
    });
  }

  function openMaterialModal(id, s, list) {
    var old = el('qzMatModal');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var cur = String(s.pdf_path || '').replace(/^pdf\//i, '');
    var opts = ['<option value="">— اختر ملف —</option>'];
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      opts.push('<option value="' + esc(f) + '"' + (f === cur ? ' selected' : '') + '>' + esc(f) + '</option>');
    }
    var wrap = document.createElement('div');
    wrap.id = 'qzMatModal';
    wrap.setAttribute('style', 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px');
    wrap.innerHTML = '<div dir="rtl" style="background:#fff;border-radius:14px;padding:18px;max-width:440px;width:100%;box-shadow:0 12px 40px rgba(0,0,0,.28)">' +
      '<div style="font-weight:700;font-size:16px;margin-bottom:4px">مادة الجلسة</div>' +
      '<div class="muted" style="margin-bottom:12px">يوم ' + esc(s.day_no) + ' — ' + esc(s.session_date) + '</div>' +
      '<select id="qzMatSel" style="width:100%;padding:10px;border:1px solid #c9c9c9;border-radius:10px;font-size:15px;font-family:inherit;background:#fff">' + opts.join('') + '</select>' +
      '<div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap">' +
        '<button id="qzMatOk" style="flex:1;min-width:130px;padding:10px 14px;border:0;border-radius:10px;background:var(--qz-navy, #13315c);color:#fff;font-size:15px;cursor:pointer;font-family:inherit">تعيين المادة</button>' +
        '<button id="qzMatUp" style="flex:1;min-width:130px;padding:10px 14px;border:1px solid var(--qz-navy, #13315c);border-radius:10px;background:#fff;color:var(--qz-navy, #13315c);font-size:15px;cursor:pointer;font-family:inherit">رفع ملف جديد</button>' +
        '<button id="qzMatCancel" style="padding:10px 16px;border:1px solid #c9c9c9;border-radius:10px;background:#fff;font-size:15px;cursor:pointer;font-family:inherit">إلغاء</button>' +
      '</div></div>';
    document.body.appendChild(wrap);
    function close() { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }
    el('qzMatCancel').onclick = close;
    el('qzMatUp').onclick = function () { close(); uploadPrompt(id); };
    el('qzMatOk').onclick = function () {
      var sel = el('qzMatSel');
      var choice = sel ? sel.value : '';
      if (!choice) { window.alert('اختر ملفا من القائمة أولا.'); return; }
      api('session_update', {
        session: id,
        material_name: choice,
        material_file: 'pdf/' + choice,
        by: 'instructor'
      }).then(function (r) {
        if (r && r.ok) { close(); loadSessions(); }
        else window.alert((r && r.error) || 'تعذر الحفظ');
      });
    };
    wrap.onclick = function (e) { if (e.target === wrap) close(); };
  }

  function uploadPrompt(id) {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/pdf';
    input.onchange = function () {
      var f = input.files && input.files[0];
      if (!f) return;
      if (!/\.pdf$/i.test(f.name)) { window.alert('الملف ليس PDF.'); return; }
      if (f.size > 52428800) { window.alert('الحجم أكبر من 50 ميجابايت.'); return; }
      var safe = f.name.replace(/[^A-Za-z0-9._-]/g, '_');
      var up = (window.QZ_MANAGE && window.QZ_MANAGE.upload)
        ? window.QZ_MANAGE.upload(id, f)
        : fetch('server/upload.asp?session=' + encodeURIComponent(id), {
            method: 'POST',
            body: f,
            credentials: 'same-origin',
            headers: { 'X-File-Name': safe }
          }).then(function (r) { return r.text(); }).then(function (t) {
            try { return JSON.parse(t); } catch (e) { return { error: t.slice(0, 200) }; }
          });
      up.then(function (res) {
        if (!res || !res.ok) { window.alert('تعذر الرفع: ' + ((res && res.error) || '')); return; }
        api('session_update', {
          session: id,
          material_name: f.name,
          material_file: res.file,
          material_size: res.size,
          by: 'instructor'
        }).then(function (r2) {
          if (!(r2 && r2.ok)) window.alert((r2 && r2.error) || 'تعذر حفظ اسم المادة');
          loadSessions();
        });
      });
    };
    input.click();
  }

  /* ---------------- codes ---------------- */
  function openCodes(id) {
    var s = findSession(id);
    if (!s) return;
    state.current = s;
    el('codesTitle').textContent = '— ' + s.day_no + ' · ' + dmy(s.session_date);
    el('codesPanel').style.display = 'block';
    loadCodes(id);
    el('codesPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function loadCodes(id) {
    el('codeRows').innerHTML = '<tr><td colspan="7">جارٍ تحميل الأكواد…</td></tr>';
    api('codes_list', { session: id }).then(function (r) {
      if (!state.current || String(state.current.id) !== String(id)) return;
      if (!Array.isArray(r)) { el('codeRows').innerHTML = '<tr><td colspan="7" class="err">تعذّر تحميل الأكواد.</td></tr>'; return; }
      state.codes = Array.isArray(r) ? r : [];
      if (!state.codes.length) {
        el('codeRows').innerHTML = '<tr><td colspan="7" class="muted">لا أكواد بعد.</td></tr>';
        return;
      }
      el('codeRows').innerHTML = state.codes.map(function (c) {
        return '<tr data-code="' + esc(c.id) + '">' +
          '<td><b>' + esc(c.code) + '</b></td>' +
          '<td><input data-f="full_name" class="ro" readonly value="' + esc(c.full_name) + '" size="14"></td>' +
          '<td><input data-f="job_title" class="ro" readonly value="' + esc(c.job_title || '') + '" size="12"></td>' +
          '<td><input data-f="department" class="ro" readonly value="' + esc(c.department || '') + '" size="12"></td>' +
          '<td>' + (!/^[A-Z0-9]{6}$/.test(c.code) ? '<span class="tag off">غير صالح للبوابة (صيغة قديمة)</span>' : Number(c.is_active) ? '<span class="tag">مفعل</span>' : '<span class="tag off">موقوف</span>') + '</td>' +
          '<td class="muted" style="white-space:nowrap">' + (c.entered_at ? esc(dmy(c.entered_at) + ' · ' + hhmmOf(c.entered_at)) : '—') + '</td>' +
          '<td><div class="row">' +
            '<button class="quiet" data-edit="' + esc(c.id) + '">تعديل</button>' +
            '<button class="quiet" data-save="' + esc(c.id) + '" hidden>حفظ</button>' +
            '<button class="quiet" data-cancel="' + esc(c.id) + '" hidden>إلغاء</button>' +
            '<button class="quiet" data-toggle="' + esc(c.id) + '" data-active="' + (Number(c.is_active) ? 0 : 1) + '">' +
              (Number(c.is_active) ? 'إيقاف' : 'تفعيل') + '</button>' +
            (c.cancelled
              ? '<span class="tag off">ملغى</span><button class="quiet" data-codeundo="' + esc(c.code) + '">رجوع</button>'
              : '<button class="quiet" data-codecancel="' + esc(c.code) + '">إلغاء</button>') +
          '</div></td>' +
        '</tr>';
      }).join('');
      Array.prototype.forEach.call(document.querySelectorAll('[data-save]'), function (b) {
        b.onclick = function () {
          var tr = b.closest('tr');
          var id = b.getAttribute('data-save');
          var get = function (f) { return tr.querySelector('[data-f="' + f + '"]').value; };
          api('code_update', {
            code_id: id, full_name: get('full_name'), job_title: get('job_title'), department: get('department')
          }).then(function (r) { if (!(r && r.ok)) window.alert((r && r.error) || 'تعذر الحفظ'); loadCodes(state.current.id); });
        };
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-edit]'), function (b) {
        b.onclick = function () {
          var tr = b.closest('tr');
          var orig = {};
          Array.prototype.forEach.call(tr.querySelectorAll('[data-f]'), function (i) { orig[i.getAttribute('data-f')] = i.value; });
          tr.dataset.orig = JSON.stringify(orig);
          Array.prototype.forEach.call(tr.querySelectorAll('[data-f]'), function (i) { i.readOnly = false; i.classList.remove('ro'); });
          var sv = tr.querySelector('[data-save]'), cn = tr.querySelector('[data-cancel]');
          if (sv) sv.hidden = false;
          if (cn) cn.hidden = false;
          b.hidden = true;
          var f = tr.querySelector('[data-f="full_name"]'); if (f) f.focus();
        };
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-cancel]'), function (b) {
        b.onclick = function () {
          var tr = b.closest('tr');
          var orig = {};
          try { orig = JSON.parse(tr.dataset.orig || '{}'); } catch (e) {}
          Array.prototype.forEach.call(tr.querySelectorAll('[data-f]'), function (i) {
            var k = i.getAttribute('data-f');
            if (k in orig) i.value = orig[k];
            i.readOnly = true; i.classList.add('ro');
          });
          var sv = tr.querySelector('[data-save]'), ed = tr.querySelector('[data-edit]');
          if (sv) sv.hidden = true;
          b.hidden = true;
          if (ed) ed.hidden = false;
        };
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-codecancel]'), function (b) {
        b.onclick = function () {
          if (!window.confirm('إلغاء هذا الكود؟ البيانات تفضل في القاعدة وممكن ترجعه.')) return;
          api('code_cancel', { code: b.getAttribute('data-codecancel'), reason: 'إلغاء من شاشة إدارة المتدربين' })
            .then(function (r) { if (!(r && r.ok)) window.alert((r && r.error) || 'تعذر الإلغاء'); loadCodes(state.current.id); });
        };
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-codeundo]'), function (b) {
        b.onclick = function () {
          api('code_uncancel', { code: b.getAttribute('data-codeundo') })
            .then(function (r) { if (!(r && r.ok)) window.alert((r && r.error) || 'تعذر الرجوع'); loadCodes(state.current.id); });
        };
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-toggle]'), function (b) {
        b.onclick = function () {
          api('code_update', { code_id: b.getAttribute('data-toggle'), active: b.getAttribute('data-active') })
            .then(function () { loadCodes(state.current.id); });
        };
      });
    });
  }

  el('genBtn').onclick = function () {
    if (!state.current) return;
    el('codesErr').textContent = '';
    var count = Number(el('codeCount').value);
    if (!Number.isInteger(count) || count < 1 || count > 60) { el('codesErr').textContent = 'عدد الأكواد يجب أن يكون عددًا صحيحًا من 1 إلى 60.'; return; }
    var wantName = el('genName') ? String(el('genName').value || '').trim() : '';
    api('codes_generate', { session: state.current.id, count: count, name: wantName, by: 'instructor' })
      .then(function (r) {
        if (Array.isArray(r)) loadCodes(state.current.id);
        else el('codesErr').textContent = (r && r.error) || 'تعذر التوليد';
      });
  };

  function downloadTable(blob, filename) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }


  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dmy(v) {
    if (!v) return '';
    var s = String(v);
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[3] + '/' + m[2] + '/' + m[1];
    var d = new Date(v);
    if (isNaN(d.getTime())) return s;
    return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function hhmmOf(v) {
    if (!v) return '';
    var d = new Date(v);
    if (isNaN(d.getTime())) return String(v);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function csvTable(rows) {
    return new Blob(['\ufeff' + rows.map(function (row) {
      return row.map(function (v) {
        var cell = String(v === null || v === undefined ? '' : v);
        if (/^\s*[=+@-]|^[\t\r\n]/.test(cell)) cell = "'" + cell;
        return '"' + cell.replace(/"/g, '""') + '"';
      }).join(',');
    }).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  }

  function exportCodes(format) {
    var group = state.group;
    el('codesErr').textContent = '';
    api('codes_export', { group: group }).then(function (r) {
      if (!Array.isArray(r)) { el('codesErr').textContent = 'تعذّر تصدير الأكواد.'; return; }
      if (!r.length) { el('codesErr').textContent = 'لا توجد أكواد للتصدير.'; return; }
      var data = [['الكود', 'الاسم', 'المسمى الوظيفي', 'الإدارة', 'الحالة', 'وقت الدخول', 'اليوم', 'التاريخ', 'رمز المادة']];
      r.forEach(function (c) { data.push([c.code, c.full_name, c.job_title, c.department, c.state, hhmmOf(c.entered_at), c.day_no, dmy(c.session_date), c.subject_id]); });
      var blob = format === 'xlsx' ? window.QUIZORA_IMPORT.writeXlsx(data, { sheetName: 'الأكواد' }) : csvTable(data);
      downloadTable(blob, 'quizora-codes-' + group + '.' + format);
    }).catch(function () { el('codesErr').textContent = 'تعذّر تصدير الأكواد.'; });
  }

  el('exportBtn').onclick = function () { exportCodes('csv'); };
  el('exportXlsxBtn').onclick = function () { exportCodes('xlsx'); };

  /* ---------------- رفع شيت أسماء المتدربين وتوليد الأكواد ---------------- */
  var sheetNames = [];
  function sheetMsg(txt) { if (el('sheetMsg')) el('sheetMsg').textContent = txt || ''; }
  function normName(v) { return String(v || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function namedCodes() {
    return (state.codes || []).filter(function (c) { return String(c.full_name || '').trim(); });
  }

  if (el('codesSheet')) {
    el('codesSheet').onchange = function () {
      var f = el('codesSheet').files && el('codesSheet').files[0];
      sheetNames = [];
      sheetMsg('');
      if (!f) return;
      if (!window.QZ_XLSX || !window.QZ_XLSX.readFile) { sheetMsg('تعذّر قراءة الملف على المتصفح ده.'); return; }
      window.QZ_XLSX.readFile(f).then(function (rows) {
        var out = [], seen = {};
        (rows || []).forEach(function (r) {
          var v = '';
          for (var i = 0; i < (r || []).length; i++) { if (String(r[i] === null || r[i] === undefined ? '' : r[i]).trim()) { v = String(r[i]).trim(); break; } }
          if (!v) return;
          var k = normName(v);
          if (/^(الاسم|اسم المتدرب|اسم الطالب|name|trainee|full name)$/.test(k)) return;
          if (seen[k]) return;
          seen[k] = 1; out.push(v);
        });
        sheetNames = out;
        sheetMsg(out.length ? ('اتقرأ ' + out.length + ' اسم من الشيت. دوس «رفع وتوليد الأكواد».') : 'الشيت فاضي أو مفيش فيه أسماء.');
      }).catch(function () { sheetMsg('تعذّر قراءة الشيت. جرّب ملف إكسل (xlsx) أو CSV.'); });
    };
  }

  if (el('sheetBtn')) {
    el('sheetBtn').onclick = function () {
      if (!state.current || !state.current.id) { sheetMsg('اختار جلسة الأول.'); return; }
      if (!sheetNames.length) { sheetMsg('اختار شيت فيه أسماء المتدربين الأول.'); return; }
      var sid = state.current.id;
      sheetMsg('جارٍ التوليد…');
      api('codes_list', { session: sid }).then(function (rows) {
        var have = {};
        (rows || []).forEach(function (r) { have[normName(r.full_name)] = r; });
        var created = [], kept = [], failed = [];
        var chain = Promise.resolve();
        sheetNames.forEach(function (name) {
          chain = chain.then(function () {
            if (have[normName(name)]) { kept.push(name); return; }
            return api('codes_generate', { session: sid, count: 1, name: name, by: 'instructor' }).then(function (r) {
              if (Array.isArray(r) && r.length) { created.push(name); have[normName(name)] = r[0]; }
              else failed.push(name);
            }).catch(function () { failed.push(name); });
          });
        });
        return chain.then(function () {
          loadCodes(sid);
          sheetMsg('تم: ' + created.length + ' كود جديد، ' + kept.length + ' اسم عنده كود بالفعل (ما اتغيرش)' + (failed.length ? ('، فشل ' + failed.length) : '') + '.');
        });
      }).catch(function () { sheetMsg('تعذّر قراءة أكواد الجلسة.'); });
    };
  }

  if (el('sheetXlsxBtn')) {
    el('sheetXlsxBtn').onclick = function () {
      var rows = namedCodes();
      if (!rows.length) { sheetMsg('مفيش أكواد بأسماء في الجلسة دي.'); return; }
      var data = [['الاسم', 'الكود']];
      rows.forEach(function (c) { data.push([c.full_name, c.code]); });
      downloadTable(window.QUIZORA_IMPORT.writeXlsx(data, { sheetName: 'الأكواد' }),
        'quizora-codes-' + (state.current && state.current.day_no ? 'day' + state.current.day_no : 'session') + '.xlsx');
    };
  }

  if (el('printBtn')) {
    el('printBtn').onclick = function () {
      var rows = namedCodes();
      if (!rows.length) { sheetMsg('مفيش أكواد بأسماء في الجلسة دي.'); return; }
      var s = state.current || {};
      var day = s.day_no || '';
      var when = s.session_date ? dmy(s.session_date) : '';
      var prev = document.getElementById('qzPrintSheet');
      if (prev) prev.remove();
      var st = document.getElementById('qzPrintStyle');
      if (!st) {
        st = document.createElement('style');
        st.id = 'qzPrintStyle';
        st.textContent = '#qzPrintSheet{display:none}' +
          '@media print{body>*{display:none !important}#qzPrintSheet{display:block !important;margin:0}' +
          '@page{size:A4;margin:12mm}}';
        document.head.appendChild(st);
      }
      var box = document.createElement('div');
      box.id = 'qzPrintSheet';
      box.innerHTML =
        '<h1 style="font-size:20px;margin:0 0 4px;color:#13315c">أكواد المتدربين — اليوم ' + esc(String(day)) + (when ? (' · ' + esc(when)) : '') + '</h1>' +
        '<div style="color:#475569;font-size:13px;margin-bottom:14px">' + esc(s.title || '') + '</div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:14px">' +
        '<thead><tr><th style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;background:#13315c;color:#fff">#</th>' +
        '<th style="border:1px solid #cbd5e1;padding:8px 10px;text-align:right;background:#13315c;color:#fff">الاسم</th>' +
        '<th style="border:1px solid #cbd5e1;padding:8px 10px;text-align:center;background:#13315c;color:#fff;width:150px">الكود</th></tr></thead><tbody>' +
        rows.map(function (c, i) {
          return '<tr><td style="border:1px solid #cbd5e1;padding:8px 10px">' + (i + 1) + '</td>' +
            '<td style="border:1px solid #cbd5e1;padding:8px 10px">' + esc(c.full_name || '') + '</td>' +
            '<td style="border:1px solid #cbd5e1;padding:8px 10px;text-align:center;font-weight:700;letter-spacing:1px;direction:ltr">' + esc(c.code) + '</td></tr>';
        }).join('') +
        '</tbody></table>' +
        '<div style="margin-top:14px;font-size:12px;color:#64748b">مواهب · إعداد: ابتسام دسوقي — ' + rows.length + ' متدرب</div>';
      var tb = box.querySelector('table');
      if (tb) tb.setAttribute('data-qz-tools', '1');
      Array.prototype.forEach.call(box.querySelectorAll('.qz-filter-row'), function (r) { r.remove(); });
      document.body.appendChild(box);
      var done = false;
      function cleanup() { if (done) return; done = true; var b = document.getElementById('qzPrintSheet'); if (b) b.remove(); }
      window.addEventListener('afterprint', cleanup, { once: true });
      try { window.print(); } catch (e) { cleanup(); sheetMsg('تعذّر فتح الطباعة من المتصفح ده.'); return; }
      setTimeout(cleanup, 60000);
    };
  }

  /* ---------------- المدربون (قائمة الاقتراح في تعديل الجلسة) ---------------- */
  function loadTrainers() {
    api('trainers_list').then(function (r) {
      var sel = el('fInstructor');
      if (!sel || !Array.isArray(r)) return;
      var cur = sel.value;
      sel.innerHTML = '<option value="">— بدون —</option>' + r.filter(function (t) { return t.is_active !== false; }).map(function (t) {
        return '<option value="' + esc(t.full_name || '') + '">' + esc(t.full_name || '') + '</option>';
      }).join('');
      if (cur) sel.value = cur;
    });
  }

  /* ---------------- الحضور والغياب ---------------- */
  var attTicket = 0, attCache = null;
  var ATT = { present: 'حاضر', excused: 'غياب بعذر', absent: 'غياب بدون عذر' };

  function fillSessions() {
    var sel = el('attSession');
    if (!sel) return;
    var cur = sel.value;
    sel.innerHTML = state.sessions.map(function (s) {
      return '<option value="' + esc(s.id) + '">جلسة ' + esc(s.day_no) + ' · ' + esc(s.session_date) + ' · ' + esc(s.title || '') + '</option>';
    }).join('');
    if (cur && Array.prototype.some.call(sel.options, function (o) { return o.value === cur; })) sel.value = cur;
    el('attLoad').disabled = !sel.value;
    if (sel.value) loadAttendance(sel.value);
    else el('attRows').innerHTML = '<tr><td colspan="3" class="muted">لا توجد جلسات متاحة لعرض الحضور.</td></tr>';
  }

  function paintAttendance(rows, sessionId) {
    var box = el('attRows');
    if (!box) return;
    if (!rows.length) {
      box.innerHTML = '<tr><td colspan="3" class="muted">لا توجد أكواد نشطة أو سجلات حضور لهذه الجلسة.</td></tr>';
      return;
    }
    box.innerHTML = rows.map(function (r) {
      var code = r.code || '';
      var buttons = ['present', 'excused', 'absent'].map(function (k) {
        return '<button type="button" class="att-btn"' + (state.role === 'viewer' ? ' disabled' : '') + ' aria-pressed="' + (r.status === k) + '" data-att="' + esc(sessionId) + '|' + esc(code) + '|' + k + '">' + ATT[k] + '</button>';
      }).join('');
      return '<tr><td data-l="الاسم">' + esc(r.trainee_name || r.full_name || '') + '</td><td data-l="الكود">' + esc(code) + '</td><td data-l="الحالة"><div class="att-row">' + buttons + (ATT[r.status] ? '' : '<span class="muted">لم تُسجَّل الحالة</span>') + '</div></td></tr>';
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('[data-att]'), function (b) {
      b.onclick = function () {
        var parts = b.getAttribute('data-att').split('|');
        var group = state.group;
        api('attendance_save', {
          session: parts[0], code: parts[1], status: parts[2], by: 'instructor'
        }).then(function (r) {
          if (group !== state.group || parts[0] !== el('attSession').value) return;
          if (r && r.error) { el('attMsg').textContent = r.error; return; }
          el('attMsg').textContent = 'تم تسجيل الحالة.';
          loadAttendance(parts[0]);
        });
      };
    });
  }

  function resetAttendance() {
    attTicket++;
    attCache = null;
    el('attExport').disabled = true;
    el('attMsg').textContent = '';
    el('attRows').innerHTML = '<tr><td colspan="3" class="muted">لم تُحمَّل قائمة المتدربين.</td></tr>';
  }

  function loadAttendance(sessionId) {
    var box = el('attRows');
    if (!box) return;
    var request = ++attTicket;
    var group = state.group;
    attCache = null;
    el('attExport').disabled = true;
    box.innerHTML = '<tr><td colspan="3" class="muted">جار التحميل…</td></tr>';
    api('attendance_list', { group: group, session: sessionId }).then(function (r) {
      if (request !== attTicket || state.group !== group || el('attSession').value !== String(sessionId)) return;
      if (!Array.isArray(r)) {
        box.innerHTML = '<tr><td colspan="3" class="err">تعذّر تحميل الحضور.</td></tr>';
        return;
      }
      attCache = { group: group, session: sessionId, rows: r };
      el('attExport').disabled = !r.length;
      paintAttendance(r, sessionId);
    });
  }

  el('attSession').onchange = function () {
    resetAttendance();
    if (this.value) loadAttendance(this.value);
  };
  el('attLoad').onclick = function () {
    var sel = el('attSession');
    if (!sel.value) { el('attMsg').textContent = 'يجب اختيار جلسة.'; return; }
    el('attMsg').textContent = '';
    loadAttendance(sel.value);
  };
  el('attExport').onclick = function () {
    if (!attCache || !attCache.rows.length) return;
    var data = [['المجموعة', 'رقم الجلسة', 'اليوم', 'التاريخ', 'المادة', 'الاسم', 'الكود', 'حالة الحضور']];
    attCache.rows.forEach(function (r) {
      data.push([attCache.group, attCache.session, r.day_no, r.session_date, r.title, r.trainee_name || r.full_name, r.code, ATT[r.status] || 'لم تُسجَّل الحالة']);
    });
    downloadTable(csvTable(data), 'quizora-attendance-' + attCache.group + '-' + attCache.session + '.csv');
  };

  /* ---------------- الإجازات ---------------- */
  function canManageLeaves() { return !state.role || ['admin','supervisor','data_entry'].includes(state.role); }
  var leaveNamesReady = false;
  function toggleLeaveName() {
    el('lvName').disabled = !canManageLeaves() || !leaveNamesReady || el('lvScope').value === 'group';
  }
  function loadLeaveTrainees() {
    var group = state.group, sel = el('lvName');
    leaveNamesReady = false;
    sel.innerHTML = '<option value="">' + (canManageLeaves() ? 'جارٍ تحميل الأسماء…' : 'عرض الإجازات فقط') + '</option>';
    toggleLeaveName();
    if (!canManageLeaves()) return;
    api('leave_trainees', { group:group }).then(function (names) {
      if (state.group !== group) return;
      if (!Array.isArray(names)) { sel.options[0].text = 'تعذّر تحميل الأسماء'; return; }
      sel.options[0].text = names.length ? 'اختيار متدرب' : 'لا توجد أكواد مسماة لهذه المجموعة';
      names.forEach(function(name) { var option = document.createElement('option'); option.value = name; option.textContent = name; sel.appendChild(option); });
      leaveNamesReady = names.length > 0;
      toggleLeaveName();
    });
  }
  function loadLeaves() {
    var box = el('lvRows');
    if (!box) return;
    var group = state.group;
    box.innerHTML = '<tr><td colspan="6" class="muted">جارٍ تحميل الإجازات…</td></tr>';
    api('leaves_list', { group: group }).then(function (r) {
      if (state.group !== group) return;
      if (r && r.error) {
        box.innerHTML = '<tr><td colspan="6" class="err">تعذر التحميل: ' + esc(r.error) +
          (r.error === 'unknown action' ? ' — شغّل السكربت 08-upgrade-20261210.sql أولا.' : '') + '</td></tr>';
        return;
      }
      var rows = Array.isArray(r) ? r : [];
      if (!rows.length) { box.innerHTML = '<tr><td colspan="6" class="muted">لا إجازات مسجلة.</td></tr>'; return; }
      box.innerHTML = rows.map(function (v) {
        return '<tr data-lv="' + esc(v.id) + '">' +
          '<td>' + (v.trainee_name ? esc(v.trainee_name) : '<span class="muted">المجموعة كلها</span>') + '</td>' +
          '<td>' + esc(v.from_date) + '</td>' +
          '<td>' + esc(v.to_date) + '</td>' +
          '<td>' + esc(v.kind || '—') + '</td>' +
          '<td class="muted">' + esc(v.note || '') + '</td>' +
          '<td>' + (canManageLeaves()
            ? (v.cancelled_at
                ? '<span class="tag off">ملغاة</span><button class="quiet" data-lvundo="' + esc(v.id) + '">رجوع</button>'
                : '<button class="quiet" data-lvdel="' + esc(v.id) + '">إلغاء</button>')
            : '') + '</td>' +
        '</tr>';
      }).join('');
      Array.prototype.forEach.call(box.querySelectorAll('[data-lvdel]'), function (b) {
        b.onclick = function () {
          if (!window.confirm('إلغاء هذه الإجازة؟ البيانات هتفضل في القاعدة وممكن ترجعيها.')) return;
          api('leave_delete', { leave_id: b.getAttribute('data-lvdel') }).then(function (r) {
            if (!(r && r.ok)) { window.alert('تعذر الإلغاء'); return; }
            loadLeaves();
          });
        };
      });
      Array.prototype.forEach.call(box.querySelectorAll('[data-lvundo]'), function (b) {
        b.onclick = function () {
          api('leave_uncancel', { leave_id: b.getAttribute('data-lvundo') }).then(function (r) {
            if (!(r && r.ok)) { window.alert('تعذر الرجوع'); return; }
            loadLeaves();
          });
        };
      });
    });
  }

  el('lvScope').onchange = function () {
    var isGroup = this.value === 'group';
    toggleLeaveName();
    if (isGroup) el('lvName').value = '';
    el('lvErr').textContent = '';
  };

  if (el('lvAdd')) el('lvAdd').onclick = function () {
    var err = el('lvErr');
    err.textContent = '';
    var scope = el('lvScope').value, name = el('lvName').value.trim();
    if (scope === 'individual' && !leaveNamesReady) { err.textContent = 'لا يتوفر اسم للاختيار من قائمة المتدربين.'; return; }
    if (scope === 'individual' && !name) { err.textContent = 'اسم المتدرب مطلوب للإجازة الفردية.'; return; }
    var lvFrom = isoOf(el('lvFrom').value), lvTo = isoOf(el('lvTo').value);
    if (!lvFrom || !lvTo) { err.textContent = 'التاريخ بصيغة يوم/شهر/سنة، مثال 29/11/2026.'; return; }
    if (lvFrom > lvTo) { err.textContent = 'تاريخ النهاية يجب ألا يسبق تاريخ البداية.'; return; }
    var btn = el('lvAdd');
    btn.disabled = true;
    api('leave_save', {
      group: state.group,
      name: scope === 'group' ? '' : name,
      from_date: lvFrom,
      to_date: lvTo,
      kind: el('lvKind').value.trim(),
      note: el('lvNote').value.trim(),
      by: 'instructor'
    }).then(function (r) {
      if (r && r.error) { err.textContent = r.error; return; }
      el('lvName').value = ''; el('lvKind').value = ''; el('lvNote').value = '';
      loadLeaves();
    }).finally(function () { btn.disabled = !canManageLeaves(); });
  };

  /* ---------------- اختبار قبل التدريب واختبار بعده ---------------- */
  function examLabel(phase) {
    return phase === 'pre' ? 'قبل التدريب' : 'بعد التدريب';
  }

  function loadExams() {
    var box = el('examRows');
    if (!box) return;
    box.innerHTML = '<tr><td colspan="5" class="muted">جار التحميل…</td></tr>';
    api('exam_sessions', { exam_action: 'list', group: state.group }).then(function (r) {
      if (r && r.error) {
        box.innerHTML = '<tr><td colspan="5" class="err">تعذر التحميل: ' + esc(r.error) +
          (r.error === 'unknown action' ? ' — شغّل السكربت 08-upgrade-20261210.sql أولا.' : '') + '</td></tr>';
        return;
      }
      paintExams(Array.isArray(r) ? r : []);
    });
  }

  function paintExams(rows) {
    var box = el('examRows');
    if (!box) return;
    if (!rows.length) {
      box.innerHTML = '<tr><td colspan="5" class="muted">لم يُعقد اختبار قبل أو بعد لهذه المجموعة.</td></tr>';
      return;
    }
    box.innerHTML = rows.map(function (x) {
      return '<tr>' +
        '<td><b>' + esc(examLabel(x.phase)) + '</b></td>' +
        '<td>' + esc(x.session_date || '—') + '</td>' +
        '<td>' + esc(x.minutes || '—') + ' دقيقة</td>' +
        '<td>' + esc(x.attempts || 0) + '</td>' +
        '<td>' + (x.cancelled
          ? '<span class="tag off">ملغى</span><button class="quiet" data-undel="' + esc(x.id) + '">رجوع</button>'
          : '<button class="quiet" data-exam-edit="' + esc(x.id) + '">تعديل الأسئلة</button> <button class="quiet" data-del="' + esc(x.id) + '">إلغاء</button>') + '</td>' +
      '</tr>';
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('[data-exam-edit]'), function (b) {
      b.onclick = function () { openExamEdit(b.getAttribute('data-exam-edit')); };
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-del]'), function (b) {
      b.onclick = function () {
        var id = Number(b.getAttribute('data-del'));
        if (!window.confirm('إلغاء هذا الاختبار؟ البيانات هتفضل في القاعدة وممكن ترجعها.')) return;
        api('session_cancel', { session: id, reason: 'إلغاء اختبار من شاشة الإدارة' }).then(function (r) {
          if (!(r && r.ok)) { window.alert('تعذر الإلغاء'); return; }
          setTimeout(loadExams, 500);
        });
      };
    });
    Array.prototype.forEach.call(box.querySelectorAll('[data-undel]'), function (b) {
      b.onclick = function () {
        api('session_uncancel', { session: Number(b.getAttribute('data-undel')) }).then(function (r) {
          if (!(r && r.ok)) { window.alert('تعذر الرجوع'); return; }
          setTimeout(function () { loadExams(); load(); }, 500);
        });
      };
    });
  }

  /* ---------- تعديل أسئلة الاختبار (بصلاحية المدرب) ---------- */
  var examEdit = { id: null, subject: null, group: null };

  function openExamEdit(id) {
    var panel = el('examEditPanel');
    if (!panel) return;
    panel.style.display = 'block';
    panel.innerHTML = '<p class="muted">جار التحميل…</p>';
    api('exam_questions', { session: id }).then(function (r) {
      if (!r || !r.ok) { panel.innerHTML = '<p class="err">تعذر تحميل أسئلة الاختبار.</p>'; return; }
      examEdit.id = id; examEdit.subject = r.subject; examEdit.group = r.group_id;
      api('exam_bank', { group: r.group_id, subject: r.subject, session: id }).then(function (b) {
        paintExamEdit(r, (b && b.bank) || []);
      });
    });
  }

  function paintExamEdit(r, bank) {
    var panel = el('examEditPanel');
    var locked = !!r.locked;
    var qs = r.questions || [];
    var active = qs.filter(function (q) { return q.active; }).length;
    var html = '<div class="row" style="align-items:center;gap:10px;flex-wrap:wrap">' +
      '<b>أسئلة الاختبار (' + active + ' مفعّل من ' + qs.length + ')</b>' +
      '<label class="muted">المدة <input id="eeMinutes" type="number" min="1" max="180" value="' + esc(r.minutes || 20) + '" style="width:90px"' + (locked ? ' disabled' : '') + '></label>' +
      '<label class="muted">عدد الأسئلة لكل محاولة <input id="eeDraw" type="number" min="1" max="100" value="' + esc(r.draw_count || 10) + '" style="width:90px"' + (locked ? ' disabled' : '') + '></label>' +
      '<button class="primary" id="eeSave" type="button"' + (locked ? ' disabled' : '') + '>حفظ المدة والعدد</button>' +
      '<button class="quiet" id="eeClose" type="button">إغلاق</button>' +
      '<span class="muted" id="eeMsg"></span></div>';
    if (locked) {
      html += '<p class="err" style="margin:8px 0">بدأ متدربون هذا الاختبار، فالتعديل متوقف. (الأسئلة والمدة محفوظة زي ما هي)</p>';
    } else {
      html += '<div class="row" style="margin:8px 0;gap:8px;flex-wrap:wrap"><label class="muted">إضافة من البنك <select id="eeBank" style="min-width:320px">' +
        '<option value="">— اختر سؤالًا —</option>' +
        bank.map(function (q) { return '<option value="' + esc(q.id) + '">' + esc(String(q.body || '').slice(0, 90)) + '</option>'; }).join('') +
        '</select></label><button class="quiet" id="eeAdd" type="button">إضافة</button></div>';
    }
    html += '<div class="table-wrap"><table><thead><tr><th>#</th><th>السؤال</th><th>النوع</th><th>الحالة</th><th>إدارة</th></tr></thead><tbody>';
    qs.forEach(function (q, i) {
      html += '<tr><td>' + (i + 1) + '</td><td>' + esc(String(q.body || '').slice(0, 110)) + '</td><td>' + esc(q.qtype || '') + '</td>' +
        '<td>' + (q.active ? '<span class="tag">مفعّل</span>' : '<span class="tag off">مستبعد</span>') + '</td>' +
        '<td>' + (locked ? '<span class="muted">—</span>' :
          (q.active
            ? '<button class="quiet" data-ee-remove="' + esc(q.id) + '">إزالة</button> <button class="quiet" data-ee-swap="' + esc(q.id) + '">تبديل</button>'
            : '<button class="quiet" data-ee-restore="' + esc(q.id) + '">إرجاع</button>')) + '</td></tr>';
    });
    html += '</tbody></table></div><p class="muted">كل تعديل بيتسجل في سجل تغييرات الاختبار (مين، إمتى، إيه اللي اتغير)، ومفيش سؤال بيتمسح نهائيًا.</p>';
    panel.innerHTML = html;

    el('eeClose').onclick = function () { panel.style.display = 'none'; };
    if (!locked) {
      el('eeSave').onclick = function () {
        api('exam_edit', { session: examEdit.id, action: 'minutes', minutes: el('eeMinutes').value })
          .then(function () { return api('exam_edit', { session: examEdit.id, action: 'draw_count', draw_count: el('eeDraw').value }); })
          .then(function (res) { el('eeMsg').textContent = (res && res.ok) ? 'تم الحفظ.' : ('تعذر الحفظ: ' + ((res && res.message) || (res && res.reason) || '')); openExamEdit(examEdit.id); });
      };
      el('eeAdd').onclick = function () {
        var src = el('eeBank').value;
        if (!src) { el('eeMsg').textContent = 'اختر سؤالًا من البنك أولًا.'; return; }
        api('exam_edit', { session: examEdit.id, action: 'add', source_question: src }).then(function (res) {
          if (!(res && res.ok)) { el('eeMsg').textContent = 'تعذر الإضافة: ' + ((res && res.message) || ''); return; }
          openExamEdit(examEdit.id);
        });
      };
      Array.prototype.forEach.call(panel.querySelectorAll('[data-ee-remove]'), function (b) {
        b.onclick = function () { api('exam_edit', { session: examEdit.id, action: 'remove', question_id: b.getAttribute('data-ee-remove') }).then(function () { openExamEdit(examEdit.id); }); };
      });
      Array.prototype.forEach.call(panel.querySelectorAll('[data-ee-restore]'), function (b) {
        b.onclick = function () { api('exam_edit', { session: examEdit.id, action: 'restore', question_id: b.getAttribute('data-ee-restore') }).then(function () { openExamEdit(examEdit.id); }); };
      });
      Array.prototype.forEach.call(panel.querySelectorAll('[data-ee-swap]'), function (b) {
        b.onclick = function () {
          var src = el('eeBank').value;
          if (!src) { el('eeMsg').textContent = 'اختار سؤال البديل من قائمة البنك الأول.'; return; }
          api('exam_edit', { session: examEdit.id, action: 'swap', question_id: b.getAttribute('data-ee-swap'), source_question: src })
            .then(function () { openExamEdit(examEdit.id); });
        };
      });
    }
  }

  if (el('examCreate')) el('examCreate').onclick = function () {
    var phase = el('examPhase').value;
    el('examMsg').textContent = 'جار الإنشاء…';
    api('exam_sessions', {
      exam_action: 'create', group: state.group, phase: phase,
      exam_date: toIso(el('examDate').value) || el('examDate').value || '', exam_minutes: el('examMinutes').value || ''
    }).then(function (r) {
      if (r && r.error) {
        el('examMsg').textContent = 'تعذر الإنشاء: ' + r.error;
        return;
      }
      el('examMsg').textContent = r && r.exists ? 'موجود بالفعل.' : 'تم الإنشاء.';
      loadExams();
    });
  };

  /* ---------------- start ---------------- */
  el('group').onchange = function () {
    state.group = el('group').value;
    loadLeaveTrainees();
    el('editPanel').style.display = 'none';
    el('codesPanel').style.display = 'none';
    el('attSession').innerHTML = '';
    resetAttendance();
    loadSessions();
    loadLeaves();
    loadExams();
  };
  gate();
})();
