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
    var cols = 'id,day_no,session_date,weekday,subject_id,instructor,start_time,end_time,has_test,material_available';
    return get('sessions?select=' + cols + '&group_id=eq.' + encodeURIComponent(GROUP) + '&order=day_no.asc')
      .then(function (rows) {
        existing = (rows || []).map(function (r) {
          return {
            id: r.id,
            dayNo: r.day_no,
            day: r.weekday || '',
            date: r.session_date,
            material: SUBJ[r.subject_id] || r.subject_id,
            instructor: r.instructor || '',
            minutes: toMin(r.end_time) - toMin(r.start_time),
            start: r.start_time,
            end: r.end_time,
            hasTest: r.has_test !== false,
            hasMaterial: r.material_available !== false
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

  function statusCell(it) {
    var map = {
      'new': ['st-new', 'جديدة'],
      'exists': ['st-exists', 'موجودة بالفعل'],
      'dup': ['st-dup', 'مكررة في الملف'],
      'error': ['st-error', 'خطأ']
    };
    var m = map[it.status] || map.error;
    var t = '<span class="st ' + m[0] + '">' + m[1] + '</span>';
    if (it.reason) t += '<div style="font-size:11px;color:#64748b;margin-top:2px">' + esc(it.reason) + '</div>';
    return t;
  }

  function renderPreview(res) {
    var card = $('#previewCard');
    if (res.missing && res.missing.length) {
      card.hidden = true;
      say('الملف ناقص أعمدة: ' + res.missing.join('، ') + '. استخدمي القالب المرفق.', 'err');
      return;
    }
    if (!res.items.length) {
      card.hidden = true;
      say('الملف لا يحتوي على صفوف.', 'err');
      return;
    }
    var c = res.counts;
    $('#counts').innerHTML =
      '<span>جديدة: <b>' + c['new'] + '</b></span>' +
      '<span>موجودة بالفعل: <b>' + c.exists + '</b></span>' +
      '<span>مكررة في الملف: <b>' + c.dup + '</b></span>' +
      '<span>أخطاء: <b>' + c.error + '</b></span>';

    var head = '<thead><tr><th>#</th><th>اليوم</th><th>التاريخ</th><th>المادة</th><th>المدرب</th><th>المدة</th><th>الحالة</th></tr></thead>';
    var body = res.items.map(function (it, i) {
      return '<tr><td>' + (i + 1) + '</td>' +
        '<td>' + esc(it.day) + '</td>' +
        '<td dir="ltr">' + esc(it.date || '') + '</td>' +
        '<td dir="ltr">' + esc(it.material) + '</td>' +
        '<td class="mid">' + esc(it.instructor) + '</td>' +
        '<td>' + minutesText(it.duration && it.duration.minutes) + '</td>' +
        '<td>' + statusCell(it) + '</td></tr>';
    }).join('');
    $('#previewTable').innerHTML = head + '<tbody>' + body + '</tbody>';

    var btn = $('#confirmBtn');
    btn.disabled = c['new'] === 0;
    btn.textContent = c['new'] ? ('إضافة ' + c['new'] + ' جلسة') : 'لا يوجد جديد يُضاف';
    card.hidden = false;
    current = res;
    say('تمت قراءة الملف. راجعي المعاينة قبل الإضافة.', 'ok');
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

  function renderSessions() {
    var box = $('#sessionList');
    if (!existing.length) {
      box.innerHTML = '<span class="imp-empty">لا توجد جلسات لهذه المجموعة بعد.</span>';
      return;
    }
    var rows = existing.slice().sort(function (a, b) { return a.dayNo - b.dayNo; });
    var head = '<thead><tr><th>اليوم</th><th>التاريخ</th><th>المادة</th><th>المدرب</th><th>المدة</th><th>المحتوى</th></tr></thead>';
    var body = rows.map(function (s) {
      var state = (s.hasTest || s.hasMaterial)
        ? '<span class="st st-new">مكتمل</span>'
        : '<span class="st st-exists">بلا أسئلة ولا مادة</span>';
      return '<tr><td>' + s.dayNo + '</td>' +
        '<td dir="ltr">' + esc(s.date) + '</td>' +
        '<td dir="ltr">' + esc(s.material) + '</td>' +
        '<td class="mid">' + esc(s.instructor) + '</td>' +
        '<td>' + minutesText(s.minutes) + '</td>' +
        '<td>' + state + '</td></tr>';
    }).join('');
    box.innerHTML = '<div class="imp-scroll"><table class="imp-table">' + head + '<tbody>' + body + '</tbody></table></div>';
  }

  function refresh() {
    return loadExisting().then(function () {
      renderSessions();
      $('#chipGroup').textContent = GROUP;
      var tpl = $('#tplFull');
      tpl.href = 'templates/schedule-' + GROUP + '.xlsx';
      tpl.setAttribute('download', 'schedule-' + GROUP + '.xlsx');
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
    rpc('import_sessions', { p_group: GROUP, p_rows: payload }).then(function (r) {
      var n = (r && r.inserted) || 0;
      $('#previewCard').hidden = true;
      current = null;
      $('#fileInput').value = '';
      say('تمت إضافة ' + n + ' جلسة.', 'ok');
      return refresh();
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
    return loadSubjects().then(refresh).catch(function (e) {
      say(e.message || 'تعذر تحميل الجلسات.', 'err');
    });
  }

  function bind() {
    $('#fileInput').addEventListener('change', function () { handleFile($('#fileInput').files[0]); });
    $('#confirmBtn').addEventListener('click', doConfirm);
    $('#cancelBtn').addEventListener('click', function () {
      $('#previewCard').hidden = true;
      current = null;
      $('#fileInput').value = '';
      say('تم الإلغاء. لم يُضف شيء.', '');
    });

    var sel = $('#groupSel');
    sel.addEventListener('change', function () {
      GROUP = sel.value;
      $('#previewCard').hidden = true;
      current = null;
      $('#fileInput').value = '';
      say('');
      refresh().catch(function (e) { say(e.message || 'تعذر التحميل.', 'err'); });
    });

    $('#loginBtn').addEventListener('click', function () {
      var mail = ($('#loginEmail').value || '').trim();
      var pass = $('#loginPass').value || '';
      var m = $('#loginMsg');
      if (!mail || !pass) { m.hidden = false; m.className = 'imp-msg err'; m.textContent = 'اكتبي البريد وكلمة المرور.'; return; }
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
    file: handleFile
  };
})();
