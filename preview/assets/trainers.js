/* مواهب — إدخال البيانات: المدربون (dbo.instructors) والمقررات (dbo.subjects)
   وربط المدرب بالمقررات اللي بيدرّسها (dbo.instructor_subjects، متعدد لمتعدد). */
(function () {
  'use strict';
  var API = 'server/api.asp';
  var state = { trainers: [], courses: [], links: [], picked: {} };

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function deviceId() {
    var k = 'quizora-device-v1';
    try {
      var v = localStorage.getItem(k);
      if (!v) {
        v = (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID() : '00000000-0000-4000-8000-000000000001';
        localStorage.setItem(k, v);
      }
      return v;
    } catch (e) { return '00000000-0000-4000-8000-000000000001'; }
  }
  function api(action, params) {
    if (window.QZ_TRAINERS && window.QZ_TRAINERS.api) return window.QZ_TRAINERS.api(action, params);
    var body = new URLSearchParams();
    body.set('a', action);
    body.set('device', deviceId());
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
  function validEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim());
  }
  function validPhone(v) {
    return /^[0-9+\-\s]{8,20}$/.test(String(v || '').trim());
  }
  /* الحقول الأربعة إلزامية. اللي ناقص بيتعلم في الجدول بدل ما يوقف القائمة. */
  /* كود الموظف والهاتف اختياريان في الصفوف المسجلة: التنبيه للاسم والبريد فقط */
  function missingOf(o) {
    var miss = [];
    if (String(o.full_name || '').trim().length < 3) miss.push('الاسم');
    if (!validEmail(o.email)) miss.push('البريد');
    return miss;
  }
  function hint(err) {
    var s = String(err || '');
    if (s.indexOf('unknown action') >= 0 || s.indexOf('Could not find stored procedure') >= 0) {
      return ' - لم يُشغَّل سكربت الترقية 08-upgrade-20261210.sql على قاعدة البيانات.';
    }
    return '';
  }

  /* التبويبات */
  function showTab(which) {
    el('secT').classList.toggle('hidden', which !== 't');
    el('secC').classList.toggle('hidden', which !== 'c');
    el('tabT').classList.toggle('on', which === 't');
    el('tabC').classList.toggle('on', which === 'c');
    var h1 = document.querySelector('.qz-hdr-mid h1') || document.querySelector('header h1');
    if (h1) h1.textContent = which === 't' ? 'مواهب — المدربون' : 'مواهب — المقررات';
    document.title = which === 't' ? 'مواهب — المدربون' : 'مواهب — المقررات';
  }
  el('tabT').onclick = function () { showTab('t'); };
  el('tabC').onclick = function () { showTab('c'); };

  function gate() {
    api('whoami').then(function (r) {
      if (r && r.email) {
        el('trainerContent').hidden = false;
        el('loginCard').classList.add('hidden');
        el('who').textContent = 'مدرب';
        state.readOnly = !!r.role && !['admin','supervisor','data_entry'].includes(r.role);
        if (state.readOnly) document.body.classList.add('directory-read-only');
        loadAll();
      } else {
        el('trainerContent').hidden = true;
        el('loginCard').classList.remove('hidden');
        el('rows').innerHTML = '<tr><td colspan="8" class="muted">دخول المدرب أولا.</td></tr>';
        el('cRows').innerHTML = '<div class="muted">دخول المدرب أولا.</div>';
      }
    });
  }
  el('loginBtn').onclick = function () {
    api('login', { email:el('trainerLoginEmail').value.trim(), password: el('pwd').value }).then(function (r) {
      if (r && r.email) { el('loginErr').textContent = ''; gate(); }
      else { el('loginErr').textContent = 'كلمة المرور غير صحيحة.'; }
    });
  };

  function loadAll() { loadCourses(); loadTrainers(); }

  /* ---------------- المقررات ---------------- */
  function loadCourses() {
    el('cRows').innerHTML = '<div class="muted">جار التحميل…</div>';
    api('subjects_list').then(function (r) {
      if (r && r.error) {
        el('cRows').innerHTML = '<div class="err">تعذر التحميل: ' + esc(r.error) + esc(hint(r.error)) + '</div>';
        return;
      }
      state.courses = Array.isArray(r) ? r : [];
      el('cMeta').textContent = state.courses.length + ' مقرر مسجل';
      if (!state.courses.length) {
        el('cRows').innerHTML = '<div class="muted">لا يوجد مقررات مسجلة بعد.</div>';
        return;
      }
      el('cRows').innerHTML = state.courses.map(function (c) {
        return '<div class="course" data-cid="' + esc(c.id) + '">' +
          '<div class="top"><span class="code">' + esc(c.id) + '</span>' +
            '<button class="quiet" data-csave="' + esc(c.id) + '">حفظ</button></div>' +
          '<div class="fields">' +
            '<label class="f">اسم المقرر<input data-c="name" value="' + esc(c.name || '') + '"></label>' +
            '<label class="f">المختصر<input data-c="short_name" value="' + esc(c.short_name || '') + '"></label>' +
            '<label class="f">الكتاب<input data-c="book_title" value="' + esc(c.book_title || '') + '"></label>' +
            '<label class="f">صفحات الكتاب<input data-c="book_pages" type="number" min="0" value="' + esc(c.book_pages || 0) + '"></label>' +
          '</div>' +
          '<div class="counts"><span>' + esc(c.sessions_count || 0) + ' جلسة</span><span>' + esc(c.questions_count || 0) + ' سؤال</span></div>' +
        '</div>';
      }).join('');

      Array.prototype.forEach.call(document.querySelectorAll('[data-csave]'), function (b) {
        b.onclick = function () {
          var box = b.closest('.course');
          function get(f) { var i = box.querySelector('[data-c="' + f + '"]'); return i ? i.value : ''; }
          api('subject_save', {
            subject_id: b.getAttribute('data-csave'),
            subject_name: get('name'), subject_short: get('short_name'),
            book_title: get('book_title'), book_pages: get('book_pages')
          }).then(function (r2) {
            if (r2 && r2.error) window.alert(r2.error + hint(r2.error));
            loadCourses();
          });
        };
      });
    });
  }

  el('cAddBtn').onclick = function () {
    el('cErr').textContent = '';
    var id = el('cId').value.trim().toUpperCase().replace(/\s+/g, '');
    var name = el('cName').value.trim();
    if (!id) { el('cErr').textContent = 'كود المقرر مطلوب.'; return; }
    if (name.length < 2) { el('cErr').textContent = 'اكتب اسم المقرر.'; return; }
    api('subject_save', {
      subject_id: id, subject_name: name,
      subject_short: el('cShort').value.trim(),
      book_title: el('cBook').value.trim(),
      book_pages: el('cPages').value.trim()
    }).then(function (r) {
      if (r && r.error) { el('cErr').textContent = r.error + hint(r.error); return; }
      el('cId').value = ''; el('cName').value = ''; el('cShort').value = '';
      el('cBook').value = ''; el('cPages').value = '';
      loadCourses();
    });
  };

  /* ---------------- المدربون ---------------- */
  function courseLabel(id) {
    for (var i = 0; i < state.courses.length; i++) {
      if (state.courses[i].id === id) return state.courses[i].short_name || state.courses[i].name || id;
    }
    return id;
  }
  function paintPicked() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-chosen]'), function (box) {
      var tid = box.getAttribute('data-chosen');
      var list = state.picked[tid] || [];
      box.innerHTML = list.length
        ? list.map(function (id) {
            return '<span class="chip on">' + esc(courseLabel(id)) +
              ' <b data-rm="' + esc(tid) + '|' + esc(id) + '" style="cursor:pointer;font-weight:700">×</b></span>';
          }).join('')
        : '<span class="muted">لا يوجد</span>';
      Array.prototype.forEach.call(box.querySelectorAll('[data-rm]'), function (x) {
        x.onclick = function () {
          var parts = x.getAttribute('data-rm').split('|');
          state.picked[parts[0]] = (state.picked[parts[0]] || []).filter(function (v) { return v !== parts[1]; });
          paintPicked();
        };
      });
    });
  }

  function loadTrainers() {
    el('rows').innerHTML = '<tr><td colspan="8" class="muted">جار التحميل…</td></tr>';
    Promise.all([api('trainers_list'), api('trainer_subjects_list')]).then(function (res) {
      var r = res[0], l = res[1];
      if (r && r.error) {
        el('rows').innerHTML = '<tr><td colspan="8" class="err">تعذر التحميل: ' + esc(r.error) + esc(hint(r.error)) + '</td></tr>';
        return;
      }
      state.trainers = Array.isArray(r) ? r : [];
      state.links = Array.isArray(l) ? l : [];
      el('listMeta').textContent = state.trainers.length + ' مدرب مسجل';
      if (!state.trainers.length) {
        el('rows').innerHTML = '<tr><td colspan="8" class="muted">لا يوجد مدربون مسجلون بعد.</td></tr>';
        return;
      }
      el('rows').innerHTML = state.trainers.map(function (t) {
        var mine = state.links.filter(function (x) { return String(x.instructor_id) === String(t.id); })
          .map(function (x) { return x.subject_id; });
        if (!state.picked[t.id]) state.picked[t.id] = mine.slice();
        var options = state.courses.map(function (c) {
          return '<option value="' + esc(c.id) + '">' + esc(c.short_name || c.name || c.id) + '</option>';
        }).join('');
        var miss = missingOf(t);
        function cls(f) { return miss.indexOf(f) >= 0 ? ' class="miss"' : ''; }
        var warn = miss.length ? '<div><span class="tag warn">ناقص: ' + esc(miss.join(' · ')) + '</span></div>' : '';
        return '<tr data-tid="' + esc(t.id) + '">' +
          '<td data-l="الكود"><input data-f="code" class="ro" readonly value="' + esc(t.code || '') + '"' + cls('الكود') + '></td>' +
          '<td data-l="الاسم"><input data-f="full_name" class="ro" readonly value="' + esc(t.full_name || '') + '"' + cls('الاسم') + '></td>' +
          '<td data-l="الهاتف"><input data-f="phone" class="ro" readonly value="' + esc(t.phone || '') + '"' + cls('الهاتف') + '></td>' +
          '<td data-l="البريد"><input data-f="email" readonly value="' + esc(t.email || '') + '"' + cls('البريد') + '></td>' +
          '<td data-l="المقررات">' +
            '<div class="chips" data-chosen="' + esc(t.id) + '"></div>' +
            '<div class="pick"><select data-add="' + esc(t.id) + '">' + (options || '<option value="">لا يوجد مقررات</option>') + '</select>' +
            '<button class="quiet" data-addbtn="' + esc(t.id) + '">إضافة</button></div></td>' +
          '<td data-l="جلسات" class="muted">' + esc(t.sessions_count || 0) + '</td>' +
          '<td data-l="الحالة">' + (Number(t.is_active) ? '<span class="tag">مفعل</span>' : '<span class="tag off">موقوف</span>') + warn + '</td>' +
          '<td data-l=""><div class="row" style="display:flex;gap:6px">' +
            '<button class="quiet" data-edit="' + esc(t.id) + '">تعديل</button>' +
            '<button class="quiet" data-save="' + esc(t.id) + '" hidden>حفظ</button>' +
            '<button class="quiet" data-cancel="' + esc(t.id) + '" hidden>إلغاء</button>' +
          '</div></td>' +
        '</tr>';
      }).join('');

      paintPicked();

      Array.prototype.forEach.call(document.querySelectorAll('[data-addbtn]'), function (b) {
        b.onclick = function () {
          var tid = b.getAttribute('data-addbtn');
          var sel = document.querySelector('select[data-add="' + tid + '"]');
          var v = sel ? sel.value : '';
          if (!v) return;
          if (state.picked[tid].indexOf(v) < 0) state.picked[tid].push(v);
          paintPicked();
        };
      });

      Array.prototype.forEach.call(document.querySelectorAll('[data-save]'), function (b) {
        b.onclick = function () {
          var tr = b.closest('tr');
          function get(f) { var i = tr.querySelector('[data-f="' + f + '"]'); return i ? i.value : ''; }
          var subs = (state.picked[b.getAttribute('data-save')] || []).join(',');
          var miss = [];
          if (String(get('full_name') || '').trim().length < 3) miss.push('الاسم');
          if (get('phone') && !validPhone(get('phone'))) miss.push('الهاتف');
          if (get('email') && !validEmail(get('email'))) miss.push('البريد');
          if (miss.length) { window.alert('ناقص أو غير صحيح: ' + miss.join(' · ')); return; }
          var id = b.getAttribute('data-save');
          api('trainer_save', {
            trainer_id: id, code: get('code'), full_name: get('full_name'),
            phone: get('phone'), email: get('email'), is_active: 1
          }).then(function (r2) {
            if (r2 && r2.error) { window.alert(r2.error + hint(r2.error)); return; }
            return api('trainer_subjects_save', { trainer_id: id, subjects: subs }).then(function (r3) {
              if (r3 && r3.error) window.alert(r3.error + hint(r3.error));
              loadTrainers();
            });
          });
        };
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-edit]'), function (b) {
        b.onclick = function () {
          var tr = b.closest('tr');
          var orig = {};
          Array.prototype.forEach.call(tr.querySelectorAll('[data-f]'), function (i) { orig[i.getAttribute('data-f')] = i.value; });
          tr.dataset.orig = JSON.stringify(orig);
          Array.prototype.forEach.call(tr.querySelectorAll('[data-f="code"],[data-f="full_name"],[data-f="phone"]'), function (i) { i.readOnly = false; i.classList.remove('ro'); });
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
            if (k !== 'email') { i.readOnly = true; i.classList.add('ro'); }
          });
          var sv = tr.querySelector('[data-save]'), ed = tr.querySelector('[data-edit]');
          if (sv) sv.hidden = true;
          b.hidden = true;
          if (ed) ed.hidden = false;
        };
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-toggle]'), function (b) {
        b.onclick = function () {
          var tr = b.closest('tr');
          var name = tr.querySelector('[data-f="full_name"]').value;
          api('trainer_save', {
            trainer_id: b.getAttribute('data-toggle'),
            full_name: name, is_active: b.getAttribute('data-active')
          }).then(function () { loadTrainers(); });
        };
      });
    });
  }

  el('addBtn').onclick = function () {
    el('addErr').textContent = '';
    var name = el('nName').value.trim();
    var mail = el('nEmail').value.trim();
    var phone = el('nPhone').value.trim();
    var code = el('nCode').value.trim();
    var miss = missingOf({ code: code, full_name: name, phone: phone, email: mail });
    if (!validPhone(phone)) miss.push('الهاتف');
    if (miss.length) { el('addErr').textContent = 'مطلوب استكمال: ' + miss.join(' · '); return; }
    api('trainer_save', {
      code: code, full_name: name,
      phone: phone, email: mail, is_active: 1
    }).then(function (r) {
      if (r && r.error) { el('addErr').textContent = r.error + hint(r.error); return; }
      el('nCode').value = ''; el('nName').value = ''; el('nPhone').value = ''; el('nEmail').value = '';
      loadTrainers();
    });
  };


  /* ---------------- الاستيراد من ملف إكسل ---------------- */
  function norm(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/[\u200e\u200f\u2066-\u2069]/g, '')
      .replace(/\s+/g, ' ')
      .trim().toLowerCase();
  }
  function headerMap(row, aliases) {
    var map = {};
    for (var i = 0; i < row.length; i++) {
      var h = norm(row[i]);
      for (var key in aliases) {
        if (aliases[key].indexOf(h) >= 0 && map[key] === undefined) map[key] = i;
      }
    }
    return map;
  }
  function pick(cells, map, key, fallback) {
    var i = map[key];
    if (i === undefined) i = fallback;
    return String((cells && cells[i]) || '').trim();
  }
  function download(name, text) {
    var blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
  var TR_ALIASES = {
    code: ['الكود', 'كود', 'كود الموظف', 'code', 'emp code'],
    full_name: ['الاسم', 'الاسم الكامل', 'name', 'full name', 'full_name'],
    phone: ['الهاتف', 'الموبايل', 'التليفون', 'phone', 'mobile'],
    email: ['البريد', 'البريد الإلكتروني', 'الايميل', 'email', 'e-mail', 'mail'],
    subjects: ['المقررات', 'المواد', 'subjects', 'courses']
  };
  var CO_ALIASES = {
    id: ['كود المقرر', 'الكود', 'كود', 'id', 'code'],
    name: ['اسم المقرر', 'الاسم', 'name'],
    short_name: ['المختصر', 'الاسم المختصر', 'short', 'short_name'],
    book_title: ['الكتاب', 'اسم الكتاب', 'book', 'book_title'],
    book_pages: ['الصفحات', 'صفحات الكتاب', 'pages', 'book_pages']
  };

  el('tTpl').onclick = function () {
    download('quizora-trainers-template.csv',
      'الكود,الاسم,الهاتف,البريد,المقررات\nT03,م. سمر بسيوني,01000000000,samar@quizora.local,"EXCEL,WINDOWS"\n');
  };
  el('cTpl').onclick = function () {
    download('quizora-courses-template.csv',
      'كود المقرر,الاسم,المختصر,الكتاب,الصفحات\nACCESS,الأكسس,أكسس,كتاب الأكسس,40\n');
  };

  el('tImport').onclick = function () {
    var f = el('tFile').files[0];
    var msg = el('tMsg');
    if (!f) { msg.textContent = 'اختر الملف أولا.'; return; }
    if (!window.QZ_XLSX) { msg.textContent = 'قارئ الشيتات غير محمّل.'; return; }
    msg.textContent = 'جار قراءة الملف…';
    window.QZ_XLSX.readFile(f).then(function (rows) {
      rows = window.QZ_XLSX.table(rows);
      if (rows.length < 2) { msg.textContent = 'الملف فارغ أو يحتوي على عنوان فقط.'; return; }
      var map = headerMap(rows[0], TR_ALIASES);
      var hasHeader = Object.keys(map).length >= 2;
      var start = hasHeader ? 1 : 0;
      var ok = 0, bad = [];
      var chain = Promise.resolve();
      for (var i = start; i < rows.length; i++) {
        (function (i) {
          var c = rows[i];
          var o = {
            code: pick(c, map, 'code', 0),
            full_name: pick(c, map, 'full_name', 1),
            phone: pick(c, map, 'phone', 2),
            email: pick(c, map, 'email', 3)
          };
          var subs = pick(c, map, 'subjects', 4).split(/[,;،]/).map(function (x) { return x.trim().toUpperCase(); })
            .filter(function (x) { return x; }).join(',');
          var miss = missingOf(o);
          if (miss.length) { bad.push('صف ' + (i + 1) + ': ' + miss.join(' · ')); return; }
          chain = chain.then(function () {
            return api('trainer_save', {
              code: o.code, full_name: o.full_name, phone: o.phone, email: o.email, is_active: 1
            }).then(function (r) {
              if (r && r.error) { bad.push('صف ' + (i + 1) + ': ' + r.error); return; }
              var id = r && (r.id || (r.trainer && r.trainer.id));
              if (!id || !subs) { ok++; return; }
              return api('trainer_subjects_save', { trainer_id: id, subjects: subs }).then(function () { ok++; });
            });
          });
        })(i);
      }
      return chain.then(function () {
        msg.textContent = 'تم حفظ ' + ok + ' صف' + (bad.length ? ' · ' + bad.length + ' صفوف لم تُحفظ: ' + bad.slice(0, 4).join(' | ') : '');
        loadTrainers();
      });
    }).catch(function (e) { msg.textContent = 'تعذر قراءة الملف: ' + e.message; });
  };

  el('cImport').onclick = function () {
    var f = el('cFile').files[0];
    var msg = el('cMsg');
    if (!f) { msg.textContent = 'اختر الملف أولا.'; return; }
    if (!window.QZ_XLSX) { msg.textContent = 'قارئ الشيتات غير محمّل.'; return; }
    msg.textContent = 'جار قراءة الملف…';
    window.QZ_XLSX.readFile(f).then(function (rows) {
      rows = window.QZ_XLSX.table(rows);
      if (rows.length < 2) { msg.textContent = 'الملف فارغ أو يحتوي على عنوان فقط.'; return; }
      var map = headerMap(rows[0], CO_ALIASES);
      var hasHeader = Object.keys(map).length >= 2;
      var start = hasHeader ? 1 : 0;
      var ok = 0, bad = [];
      var chain = Promise.resolve();
      for (var i = start; i < rows.length; i++) {
        (function (i) {
          var c = rows[i];
          var id = pick(c, map, 'id', 0).toUpperCase().replace(/\s+/g, '');
          var name = pick(c, map, 'name', 1);
          if (!id || name.length < 2) { bad.push('صف ' + (i + 1) + ': الكود والاسم مطلوبين'); return; }
          chain = chain.then(function () {
            return api('subject_save', {
              subject_id: id, subject_name: name,
              subject_short: pick(c, map, 'short_name', 2),
              book_title: pick(c, map, 'book_title', 3),
              book_pages: pick(c, map, 'book_pages', 4)
            }).then(function (r) {
              if (r && r.error) { bad.push('صف ' + (i + 1) + ': ' + r.error); return; }
              ok++;
            });
          });
        })(i);
      }
      return chain.then(function () {
        msg.textContent = 'تم حفظ ' + ok + ' صف' + (bad.length ? ' · ' + bad.length + ' صفوف لم تُحفظ: ' + bad.slice(0, 4).join(' | ') : '');
        loadCourses();
      });
    }).catch(function (e) { msg.textContent = 'تعذر قراءة الملف: ' + e.message; });
  };

  gate();
})();
