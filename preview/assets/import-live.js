/* كويزورا — جدول الجلسات على الموقع الحقيقي (GitHub + Supabase)
   الإضافة فقط: لا يوجد في هذه الصفحة أي تعديل أو حذف لأي جلسة موجودة.
   القراءة من جدول sessions، والإضافة عبر دالة import_sessions في قاعدة البيانات. */
(function () {
  'use strict';

  var IMP = window.QUIZORA_IMPORT;
  var S = window.QUIZORA_STORE;
  var cfg = window.QUIZORA_CONFIG || {};
  var base = String(cfg.supabaseUrl || '').replace(/\/+$/, '');
  var anon = String(cfg.supabaseAnonKey || '');
  var TOKEN_KEY = 'quizora-instructor-token';
  var EMAIL_KEY = 'quizora-instructor-email';

  var GROUP = 'G1';
  var SUBJ = {};
  var existing = [];
  var current = null;
  var pendingMaterial = null;

  var $ = function (s) { return document.querySelector(s); };

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------------- الاتصال ---------------- */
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
      Accept: 'application/json'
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
      if (!r || !r.access_token) throw new Error('لم يصل رمز دخول.');
      setSession(r.access_token, (r.user && r.user.email) || mail);
      return r.user || {};
    }, function (e) {
      throw new Error(/invalid/i.test(e.message || '') ? 'البريد أو كلمة المرور غير صحيحة.' : (e.message || 'تعذر الدخول.'));
    });
  }

  /* ---------------- البيانات ---------------- */
  function toMin(t) {
    if (!t) return 0;
    var p = String(t).split(':');
    return (Number(p[0]) || 0) * 60 + (Number(p[1]) || 0);
  }
  function hhmm(t) { return t ? String(t).slice(0, 5) : ''; }

  function loadSubjects() {
    return get('subjects?select=id,short_name,name').then(function (rows) {
      SUBJ = {};
      (rows || []).forEach(function (r) { SUBJ[r.id] = r.short_name || r.name; });
    });
  }

  function loadExisting() {
    var cols = 'id,day_no,session_date,weekday,subject_id,instructor,start_time,end_time,has_test,material_available,pdf_path';
    return get('sessions?select=' + cols + '&group_id=eq.' + encodeURIComponent(GROUP) + '&order=day_no.asc')
      .then(function (rows) {
        existing = (rows || []).map(function (r) {
          return {
            id: r.id,
            subjectId: r.subject_id,
            dayNo: r.day_no,
            day: r.weekday || '',
            date: r.session_date,
            material: SUBJ[r.subject_id] || r.subject_id,
            instructor: r.instructor || '',
            minutes: toMin(r.end_time) - toMin(r.start_time),
            start: r.start_time,
            end: r.end_time,
            hasTest: r.has_test !== false,
            hasMaterial: r.material_available !== false,
            pdf: r.pdf_path || ''
          };
        });
        return existing;
      });
  }

  /* ---------------- الشاشة ---------------- */
  function say(text, kind) {
    var m = $('#msg');
    m.hidden = !text;
    m.className = 'imp-msg' + (kind ? ' ' + kind : '');
    m.textContent = text || '';
  }

  function minutesText(m) { return m ? m + ' دقيقة' : '—'; }

  /* ---------------- مطابقة أسماء المدربين ---------------- */
  function normName(v) {
    if (window.QZ_NAMES && window.QZ_NAMES.norm) return window.QZ_NAMES.norm(v);
    return String(v === null || v === undefined ? '' : v).replace(/\s+/g, ' ').trim();
  }
  /* يوم/شهر/سنة في الحقل، وسنة-شهر-يوم في الحفظ */
  function dmy(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return m ? (m[3] + '/' + m[2] + '/' + m[1]) : '';
  }
  function isoOf(v) {
    var m = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(String(v || '').replace(/[^0-9\/\-]/g, '').trim());
    return m ? (m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2)) : '';
  }
  function tn(v) { return (window.QZ_NAMES && window.QZ_NAMES.pick) ? window.QZ_NAMES.pick(null, v) : v; }
  function rowWord(n) { return n === 1 ? 'صف واحد' : (n === 2 ? 'صفان' : (n <= 10 ? n + ' صفوف' : n + ' صفًا')); }
  function trainerDirectory() {
    return get('instructors?select=full_name').then(function (rows) {
      return (rows || []).map(function (r) { return normName(r.full_name); }).filter(function (x) { return x; });
    }).catch(function () { return []; });
  }
  /* الاسم غير المطابق لا يُنشئ سجل مدرب، ويظهر في نتيجة الاستيراد بعدد صفوفه. */
  function unmatchedNote(names) {
    return trainerDirectory().then(function (known) {
      var count = {}, order = [];
      (names || []).forEach(function (n) {
        var k = normName(n);
        if (!k || known.indexOf(k) >= 0) return;
        var label = String(n).replace(/\s+/g, ' ').trim();
        if (!count[label]) { count[label] = 0; order.push(label); }
        count[label]++;
      });
      if (!order.length) return '';
      return 'أسماء غير مطابقة لدليل المدربين: ' + order.map(function (l) {
        return '«' + l + '» (' + rowWord(count[l]) + ')';
      }).join(' · ');
    });
  }

  function statusCell(it) {
    var map = {
      'new': ['st-new', 'جديدة'],
      'exists': ['st-exists', 'موجودة'],
      'dup': ['st-dup', 'مكررة'],
      'error': ['st-error', 'خطأ']
    };
    var m = map[it.status] || map.error;
    var t = '<span class="st ' + m[0] + '">' + m[1] + '</span>';
    if (it.status === 'error' && it.reason) t += '<div style="font-size:13.5px;color:#64748b;margin-top:2px">' + esc(it.reason) + '</div>';
    return t;
  }

  function renderPreview(res) {
    var card = $('#previewCard');
    if (res.missing && res.missing.length) {
      card.hidden = true;
      say('الأعمدة المطلوبة غير الموجودة: ' + res.missing.join('، '), 'err');
      return;
    }
    if (!res.items.length) {
      card.hidden = true;
      say('لا توجد صفوف.', 'err');
      return;
    }
    var c = res.counts;
    $('#counts').innerHTML =
      '<span>جديدة: <b>' + c['new'] + '</b></span>' +
      '<span>موجودة: <b>' + c.exists + '</b></span>' +
      '<span>مكررة: <b>' + c.dup + '</b></span>' +
      '<span>أخطاء: <b>' + c.error + '</b></span>';

    var head = '<thead><tr><th>#</th><th>الحالة</th><th>اليوم</th><th>التاريخ</th><th>المادة</th><th>المدرب</th><th>المدة</th></tr></thead>';
    var body = res.items.map(function (it) {
      return '<tr><td>' + it.line + '</td>' +
        '<td>' + statusCell(it) + '</td>' +
        '<td>' + esc(it.day) + '</td>' +
        '<td dir="ltr">' + esc(it.date || '') + '</td>' +
        '<td dir="ltr">' + esc(it.material) + '</td>' +
        '<td class="mid">' + esc(tn(it.instructor)) + '</td>' +
        '<td>' + minutesText(it.duration && it.duration.minutes) + '</td></tr>';
    }).join('');
    $('#previewTable').innerHTML = head + '<tbody>' + body + '</tbody>';

    var btn = $('#confirmBtn');
    btn.disabled = c['new'] === 0;
    btn.textContent = c['new'] ? ('إضافة ' + c['new'] + ' جلسة') : 'إضافة';
    card.hidden = false;
    current = res;
    say('');
  }

  function handleFile(file) {
    if (!file) return;
    say('جارٍ قراءة الملف…');
    IMP.parseFile(file).then(function (rows) {
      renderPreview(IMP.validate(rows, { existing: existing, group: GROUP }));
    }).catch(function (e) {
      $('#previewCard').hidden = true;
      say('تعذر قراءة الملف: ' + e.message, 'err');
    });
  }

  var MAT_MAX = 41943040;

  function isStoredMaterial(path) {
    return /\/storage\/v1\/object\/public\/materials\//.test(String(path || ''));
  }

  function materialUrl(path) {
    return base + '/storage/v1/object/public/materials/' + path;
  }

  function uploadMaterial(sessionId, file) {
    var path = GROUP + '/s' + sessionId + '.pdf';
    return S.jsonFetch(base + '/storage/v1/object/materials/' + path, {
      method: 'POST',
      headers: headers({ 'Content-Type': 'application/pdf', 'x-upsert': 'true' }),
      body: file
    }, 180000).then(function () {
      return rpc('set_session_material', {
        p_session_id: Number(sessionId),
        p_url: materialUrl(path) + '?v=' + Date.now(),
        p_page: null
      });
    });
  }

  function materialStatus(text, kind) {
    var m = $('#matMsg');
    m.textContent = text;
    m.className = 'imp-msg' + (kind ? ' ' + kind : '');
  }

  function onMaterialFile(file) {
    if (!file || !pendingMaterial) return;
    var id = pendingMaterial;
    if (!/\.pdf$/i.test(file.name) || (file.type && file.type !== 'application/pdf')) {
      materialStatus('الملف ليس PDF.', 'err'); return;
    }
    if (file.size > MAT_MAX) { materialStatus('الحجم أكبر من 40 ميجابايت.', 'err'); return; }
    return file.slice(0, 5).text().then(function (start) {
      if (start !== '%PDF-') { materialStatus('الملف ليس PDF صالحًا.', 'err'); return; }
      pendingMaterial = null;
      materialStatus('جار رفع المادة…');
      return uploadMaterial(id, file).then(function () {
        materialStatus('تم رفع المادة.', 'ok');
        return refresh();
      });
    }).catch(function () { materialStatus('تعذّر رفع المادة.', 'err'); });
  }

  function renderSessions() {
    var box = $('#sessionList');
    if (!existing.length) {
      box.innerHTML = '<span class="imp-empty">لا توجد جلسات.</span>';
      return;
    }
    var rows = existing.slice().sort(function (a, b) { return a.dayNo - b.dayNo; });
    var head = '<thead><tr><th>اليوم</th><th>التاريخ</th><th>المادة</th><th>المدرب</th><th>المدة</th><th>المحتوى</th><th>ملف المادة</th><th>تعديل</th></tr></thead>';
    var body = rows.map(function (s) {
      var state = (s.hasTest || s.hasMaterial)
        ? '<span class="st st-new">مكتمل</span>'
        : '<span class="st st-exists">بلا محتوى</span>';
      return '<tr><td>' + s.dayNo + '</td>' +
        '<td dir="ltr">' + esc(s.date) + '</td>' +
        '<td dir="ltr">' + esc(s.material) + '</td>' +
        '<td class="mid">' + esc(tn(s.instructor)) + '</td>' +
        '<td>' + minutesText(s.minutes) + '</td>' +
        '<td>' + state + '</td>' +
        '<td><button class="btn btn-ghost mat-btn" type="button" data-mat="' + esc(s.id) + '">' +
        (isStoredMaterial(s.pdf) ? 'استبدال' : 'رفع PDF') + '</button></td>' +
        '<td><button class="btn btn-ghost mat-btn" type="button" data-edit="' + esc(s.id) + '">تعديل</button></td></tr>';
    }).join('');
    box.innerHTML = '<div class="imp-scroll"><table class="imp-table">' + head + '<tbody>' + body + '</tbody></table></div>';
  }

  function refresh() {
    return loadExisting().then(function () {
      renderSessions();
      $('#chipGroup').textContent = GROUP;
      var tpl = $('#tplFull');
      var full = '../templates/schedule-' + GROUP + '.xlsx';
      tpl.href = full;
      tpl.setAttribute('download', 'schedule-' + GROUP + '.xlsx');
      fetch(full, { method: 'HEAD' }).then(function (r) {
        if (!r.ok) tpl.href = '../templates/schedule-blank.xlsx';
      }).catch(function () { tpl.href = '../templates/schedule-blank.xlsx'; });
    });
  }

  function doConfirm() {
    if (!current) return;
    var fresh = current.items.filter(function (it) { return it.status === 'new'; });
    if (!fresh.length) return;
    var btn = $('#confirmBtn');
    btn.disabled = true;
    btn.textContent = 'جارٍ الإضافة…';
    var payload = fresh.map(function (it) {
      return {
        date: it.date,
        material: it.material,
        instructor: it.instructor,
        minutes: it.duration && it.duration.minutes,
        start: (it.duration && it.duration.start) || null,
        end: (it.duration && it.duration.end) || null
      };
    });
    var names = payload.map(function (x) { return x.instructor; });
    rpc('import_sessions', { p_group: GROUP, p_rows: payload }).then(function (r) {
      var n = (r && r.inserted) || 0;
      $('#previewCard').hidden = true;
      current = null;
      $('#fileInput').value = '';
      return refresh().then(syncCodes).then(function () {
        return unmatchedNote(names);
      }).then(function (note) {
        say('تمت إضافة ' + n + ' جلسة.' + (note ? ' ' + note : ''), note ? 'err' : 'ok');
      }).catch(function (e) {
        say('تمت إضافة ' + n + ' جلسة. ' + (e.message || ''), 'ok');
      });
    }).catch(function (e) {
      btn.disabled = false;
      btn.textContent = 'إعادة المحاولة';
      say('تعذر الحفظ: ' + (e.message || 'خطأ غير معروف'), 'err');
    });
  }

  /* ---------------- الدخول ---------------- */
  function showApp(signedIn) {
    $('#loginCard').hidden = !!signedIn;
    ['#importCard', '#sessionsCard', '#codesCard'].forEach(function (s) { $(s).hidden = !signedIn; });
    $('#whoami').textContent = signedIn ? (userEmail() || 'مدرب') : '';
    $('#signOutBtn').hidden = !signedIn;
  }

  function afterSignIn() {
    showApp(true);
    var ready = window.QZ_GROUPS ? window.QZ_GROUPS.load().then(function () {
      var sel = $('#groupSel');
      if (sel) { window.QZ_GROUPS.fill(sel, GROUP); GROUP = sel.value || GROUP; }
    }).catch(function () {}) : Promise.resolve();
    var names = (window.QZ_NAMES && window.QZ_NAMES.load) ? window.QZ_NAMES.load() : Promise.resolve({});
    return Promise.all([ready, names]).then(function () { return loadSubjects(); }).then(refresh).then(function () {
      if (window.QZ_CODES && window.QZ_CODES.initCodes) return window.QZ_CODES.initCodes();
    }).catch(function (e) {
      say(e.message || 'تعذر تحميل الجلسات.', 'err');
    });
  }

  function syncCodes() {
    if (window.QZ_CODES && window.QZ_CODES.setGroup) {
      return window.QZ_CODES.setGroup(GROUP).catch(function () {});
    }
    return Promise.resolve();
  }

  /* ---------------- حذف/أرشفة المجموعة ---------------- */
  function doDeleteGroup() {
    var msg = $('#delGroupMsg');
    var btn = $('#delGroupBtn');
    if (!window.QZ_GROUPS || !window.QZ_GROUPS.stats) return;
    btn.disabled = true;
    window.QZ_GROUPS.stats(GROUP).then(function (s) {
      var sessions = Number(s && s.sessions || 0);
      var codes = Number(s && s.codes || 0);
      var attempts = Number(s && s.attempts || 0);
      var counts = 'الجلسات ' + sessions + ' · الأكواد ' + codes + ' · المحاولات ' + attempts;
      var ask = (attempts > 0 ? 'أرشفة ' + GROUP + '؟' : 'حذف ' + GROUP + '؟') + '\n' + counts +
        (attempts > 0 ? '\nالمجموعة عليها نتائج مسلَّمة، ستُؤرشف ولن تُحذف.' : '\nالحذف نهائي.');
      if (!window.confirm(ask)) { btn.disabled = false; return; }
      return window.QZ_GROUPS.remove(GROUP).then(function (r) {
        var act = r && r.action;
        msg.hidden = false;
        msg.className = 'imp-msg ok';
        msg.textContent = act === 'archived' ? 'تمت أرشفة ' + GROUP + '.' : ('تم حذف ' + GROUP + '.');
        return window.QZ_GROUPS.load().then(function () {
          var sel = $('#groupSel');
          window.QZ_GROUPS.fill(sel);
          GROUP = sel.value || GROUP;
          $('#chipGroup').textContent = GROUP;
          $('#previewCard').hidden = true;
          current = null;
          btn.disabled = false;
          return refresh().then(syncCodes);
        });
      });
    }).catch(function (e) {
      btn.disabled = false;
      msg.hidden = false;
      msg.className = 'imp-msg err';
      msg.textContent = (e && e.message) ? e.message : 'تعذر التنفيذ.';
    });
  }

  function doNewGroup() {
    var name = ($('#ngName').value || '').trim();
    var start = $('#ngStart').value || '10:00';
    var date = $('#ngDate').value || '';
    if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(start)) {
      msg.hidden = false; msg.className = 'imp-msg err'; msg.textContent = 'الوقت بنظام 24 ساعة، مثال 10:00.';
      return;
    }
    var min = parseInt($('#ngMin').value, 10) || 45;
    var msg = $('#ngMsg');
    if (!window.QZ_GROUPS) {
      msg.hidden = false; msg.className = 'imp-msg err'; msg.textContent = 'تعذر الإنشاء.';
      return;
    }
    if (!name) {
      msg.hidden = false; msg.className = 'imp-msg err'; msg.textContent = 'اسم المجموعة مطلوب.';
      return;
    }
    var dm = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(date);
    if (!dm) {
      msg.hidden = false; msg.className = 'imp-msg err'; msg.textContent = 'التاريخ بصيغة يوم/شهر/سنة، مثال 29/11/2026.';
      return;
    }
    var dd = Number(dm[1]), mm = Number(dm[2]), yy = Number(dm[3]);
    var dt = new Date(Date.UTC(yy, mm - 1, dd));
    if (dt.getUTCFullYear() !== yy || dt.getUTCMonth() !== mm - 1 || dt.getUTCDate() !== dd) {
      msg.hidden = false; msg.className = 'imp-msg err'; msg.textContent = 'التاريخ غير صحيح.';
      return;
    }
    date = yy + '-' + ('0' + mm).slice(-2) + '-' + ('0' + dd).slice(-2);
    var btn = $('#ngSave');
    btn.disabled = true;
    msg.hidden = false; msg.className = 'imp-msg'; msg.textContent = '';
    window.QZ_GROUPS.create(name, start, min, date).then(function (g) {
      return window.QZ_GROUPS.load().then(function () {
        var sel = $('#groupSel');
        window.QZ_GROUPS.fill(sel, g && g.id);
        GROUP = sel.value || (g && g.id) || GROUP;
        $('#chipGroup').textContent = GROUP;
        $('#ngName').value = '';
        $('#newGroupCard').hidden = true;
        $('#previewCard').hidden = true;
        current = null;
        $('#fileInput').value = '';
        btn.disabled = false;
        say('تم إنشاء ' + GROUP + '.', 'ok');
        return refresh();
      });
    }).then(syncCodes).catch(function (e) {
      btn.disabled = false;
      msg.hidden = false; msg.className = 'imp-msg err'; msg.textContent = (e.message || 'تعذر الإنشاء.');
    });
  }

  /* ---------------- تعديل الجلسة وسجل التعديلات ---------------- */
  var editingId = null;

  var AUDIT_FIELDS = [
    ['subject_id', 'المادة'],
    ['instructor', 'المدرب'],
    ['session_date', 'التاريخ'],
    ['weekday', 'اليوم'],
    ['start_time', 'وقت البدء'],
    ['end_time', 'وقت الانتهاء']
  ];

  function auditChanges(oldRow, newRow) {
    var out = [];
    AUDIT_FIELDS.forEach(function (f) {
      var a = oldRow[f[0]], b = newRow[f[0]];
      if (String(a === undefined || a === null ? '' : a) === String(b === undefined || b === null ? '' : b)) return;
      var av = f[0] === 'subject_id' ? (SUBJ[a] || a || '') : a;
      var bv = f[0] === 'subject_id' ? (SUBJ[b] || b || '') : b;
      out.push(f[1] + ': ' + av + ' ← ' + bv);
    });
    return out;
  }

  function auditList(rows) {
    if (!rows.length) return '<span class="imp-empty">لا توجد تعديلات بعد.</span>';
    return '<div class="audit-list">' + rows.map(function (r) {
      var ch = auditChanges(r.old_row || {}, r.new_row || {});
      var when = String(r.changed_at || '').slice(0, 16).replace('T', ' ');
      return '<div class="audit-row">' +
        '<div class="audit-when" dir="ltr">' + esc(when) + ' · ' + esc(r.changed_by || '') + '</div>' +
        '<div class="audit-what">' + (ch.length ? ch.map(function (t) { return esc(t); }).join('<br>') : '—') + '</div>' +
      '</div>';
    }).join('') + '</div>';
  }

  function loadAudit(id) {
    var box = $('#edAudit');
    box.innerHTML = '<span class="imp-empty">جار التحميل…</span>';
    get('session_audit?select=changed_at,changed_by,old_row,new_row&session_id=eq.' +
      encodeURIComponent(id) + '&order=changed_at.desc&limit=20')
      .then(function (rows) { box.innerHTML = auditList(rows || []); })
      .catch(function (e) { box.innerHTML = '<div class="imp-msg err">' + esc(e.message || 'تعذر تحميل السجل.') + '</div>'; });
  }

  function openEdit(id) {
    var s = existing.filter(function (x) { return String(x.id) === String(id); })[0];
    if (!s) return;
    editingId = s.id;
    var sel = $('#edSubject');
    sel.innerHTML = Object.keys(SUBJ).map(function (k) {
      return '<option value="' + esc(k) + '"' + (k === s.subjectId ? ' selected' : '') + '>' + esc(SUBJ[k]) + '</option>';
    }).join('');
    $('#edInstructor').value = tn(s.instructor) || '';
    $('#edDate').value = dmy(s.date);
    $('#edMinutes').value = s.minutes || 45;
    var m = $('#edMsg');
    m.hidden = true; m.textContent = '';
    $('#editCard').hidden = false;
    loadAudit(s.id);
    try { $('#editCard').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
  }

  function saveEdit() {
    if (!editingId) return;
    var id = editingId;
    var btn = $('#edSave');
    var m = $('#edMsg');
    var instructor = ($('#edInstructor').value || '').trim();
    var minutes = Number($('#edMinutes').value);
    var date = isoOf($('#edDate').value);
    if (!instructor) { m.hidden = false; m.className = 'imp-msg err'; m.textContent = 'اسم المدرب مطلوب.'; return; }
    if (!(minutes >= 15 && minutes <= 300)) { m.hidden = false; m.className = 'imp-msg err'; m.textContent = 'المدة من 15 إلى 300 دقيقة.'; return; }
    btn.disabled = true;
    m.hidden = false; m.className = 'imp-msg'; m.textContent = 'جار الحفظ…';
    rpc('update_session', {
      p_session_id: Number(id),
      p_subject: $('#edSubject').value,
      p_instructor: instructor,
      p_date: date || null,
      p_minutes: minutes
    }).then(function () {
      btn.disabled = false;
      m.className = 'imp-msg ok';
      m.textContent = 'تم الحفظ.';
      return refresh().then(function () { loadAudit(id); });
    }).catch(function (e) {
      btn.disabled = false;
      m.className = 'imp-msg err';
      m.textContent = 'تعذر الحفظ: ' + (e.message || '');
    });
  }

  function bind() {
    $('#fileInput').addEventListener('change', function () { handleFile($('#fileInput').files[0]); });
    $('#confirmBtn').addEventListener('click', doConfirm);
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-mat]') : null;
      if (!b) return;
      pendingMaterial = b.getAttribute('data-mat');
      var inp = $('#matFile');
      if (!inp) return;
      inp.value = '';
      $('#matPicker').hidden = false;
      materialStatus('');
      inp.focus();
    });

    var matInput = $('#matFile');
    if (matInput) matInput.addEventListener('change', function () { onMaterialFile(matInput.files[0]); });

    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-edit]') : null;
      if (!b) return;
      openEdit(b.getAttribute('data-edit'));
    });
    var edSaveBtn = $('#edSave');
    if (edSaveBtn) edSaveBtn.addEventListener('click', saveEdit);
    var edCancelBtn = $('#edCancel');
    if (edCancelBtn) edCancelBtn.addEventListener('click', function () {
      editingId = null;
      $('#editCard').hidden = true;
    });

    $('#cancelBtn').addEventListener('click', function () {
      $('#previewCard').hidden = true;
      current = null;
      $('#fileInput').value = '';
      say('تم الإلغاء.', '');
    });

    var sel = $('#groupSel');
    sel.addEventListener('change', function () {
      GROUP = sel.value;
      $('#previewCard').hidden = true;
      current = null;
      $('#fileInput').value = '';
      say('');
      refresh().then(syncCodes).catch(function (e) { say(e.message || 'تعذر التحميل.', 'err'); });
    });

    var ngBtn = $('#newGroupBtn');
    if (ngBtn) {
      ngBtn.addEventListener('click', function () {
        var card = $('#newGroupCard');
        card.hidden = !card.hidden;
        if (!card.hidden) { $('#ngMsg').hidden = true; $('#ngName').focus(); }
      });
      $('#ngCancel').addEventListener('click', function () {
        $('#newGroupCard').hidden = true;
        $('#ngMsg').hidden = true;
      });
      $('#ngSave').addEventListener('click', doNewGroup);
    }
    var delBtn = $('#delGroupBtn');
    if (delBtn) delBtn.addEventListener('click', doDeleteGroup);

    $('#loginBtn').addEventListener('click', function () {
      var mail = ($('#loginEmail').value || '').trim();
      var pass = $('#loginPass').value || '';
      var m = $('#loginMsg');
      if (!mail || !pass) { m.hidden = false; m.className = 'imp-msg err'; m.textContent = 'البريد أو اسم المستخدم وكلمة المرور مطلوبان.'; return; }
      m.hidden = false; m.className = 'imp-msg'; m.textContent = 'جارٍ الدخول…';
      signIn(mail, pass).then(function () {
        m.hidden = true;
        $('#loginPass').value = '';
        return afterSignIn();
      }).catch(function (e) {
        m.hidden = false; m.className = 'imp-msg err'; m.textContent = e.message || 'تعذر الدخول.';
      });
    });

    $('#signOutBtn').addEventListener('click', function () {
      setSession('', '');
      existing = []; current = null;
      showApp(false);
    });
  }

  bind();
  if (token()) { afterSignIn(); } else { showApp(false); }

  /* للتجربة الآلية */
  window.QZ_IMPORT_LIVE = {
    group: function () { return GROUP; },
    setGroup: function (g) { GROUP = g; return refresh(); },
    list: function () { return existing.slice(); },
    preview: function () { return current; },
    rows: function (rows) { return renderPreview(IMP.validate(rows, { existing: existing, group: GROUP })); },
    confirm: doConfirm,
    file: handleFile,
    groups: function () { return window.QZ_GROUPS ? window.QZ_GROUPS.list() : []; },
    newGroup: doNewGroup,
    deleteGroup: doDeleteGroup,
    unmatched: unmatchedNote,
    uploadMaterial: function (id, file) { pendingMaterial = id; onMaterialFile(file); },
    materialUrl: materialUrl
  };
})();
