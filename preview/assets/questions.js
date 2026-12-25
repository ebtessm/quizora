/* ============================================================================
   مواهب — شيت الأسئلة: تنزيل، رفع، معاينة، حفظ
   ============================================================================ */
(function () {
  'use strict';

  var CFG = window.QUIZORA_CONFIG || {};
  var BASE = String(CFG.supabaseUrl || '').replace(/\/+$/, '');
  var ANON = String(CFG.supabaseAnonKey || '');
  var TOKEN_KEY = 'quizora-instructor-token';
  var EMAIL_KEY = 'quizora-instructor-email';

  var TYPES = { single: 'اختيار من متعدد', tf: 'صح أو خطأ', fill: 'أكمل الفراغ', multi: 'متعدد الإجابات', order: 'ترتيب', drag: 'سحب وإفلات' };
  var HEAD = ['position', 'type', 'body', 'choices', 'answer', 'page_label', 'note'];
  var HEAD_AR = ['الترتيب', 'النوع', 'نص السؤال', 'الخيارات', 'الإجابة', 'الصفحة', 'ملاحظة'];

  var groups = [], sessions = [], questions = [], parsed = [], curSession = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function toast(msg) {
    var t = $('dashToast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(function () { t.classList.remove('show'); }, 2800);
  }
  function token() { try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }

  function headers(extra) {
    var h = { 'apikey': ANON, 'Authorization': 'Bearer ' + (token() || ANON) };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }
  function api(path, opts) {
    opts = opts || {};
    opts.headers = headers(opts.headers);
    return fetch(BASE + '/rest/v1/' + path, opts).then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error('تعذر تنفيذ الطلب: ' + t.slice(0, 120)); });
      return r.text().then(function (t) { return t ? JSON.parse(t) : null; });
    });
  }

  /* ------------------------------- الدخول ---------------------------------- */
  function showLogin(msg) {
    $('app').hidden = true;
    $('loginCard').hidden = false;
    $('lgErr').textContent = msg || '';
  }

  function signIn(email, pass) {
    email = /@/.test(String(email)) ? String(email).trim() : String(email).trim() + '@talents.app';
    return fetch(BASE + '/auth/v1/token?grant_type=password', {
      method: 'POST',
      headers: { 'apikey': ANON, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email, password: pass })
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok || !res.j.access_token) {
          throw new Error('بيانات الدخول غير صحيحة.');
        }
        sessionStorage.setItem(TOKEN_KEY, res.j.access_token);
        sessionStorage.setItem(EMAIL_KEY, email);
      });
  }

  /* ------------------------------ البيانات --------------------------------- */
  function loadCatalogue() {
    return Promise.all([
      api('groups?select=id,name&archived_at=is.null&order=id'),
      api('sessions?select=id,group_id,day_no,phase,title,session_date&order=group_id.asc,day_no.asc')
    ]).then(function (res) {
      groups = res[0] || [];
      sessions = res[1] || [];
      var g = $('fGroup');
      g.innerHTML = groups.map(function (x) {
        return '<option value="' + esc(x.id) + '">' + esc(x.name) + ' (' + esc(x.id) + ')</option>';
      }).join('');
      fillSessions();
    });
  }

  function fillSessions() {
    var gid = $('fGroup').value;
    var sel = $('fSession');
    var list = sessions.filter(function (s) { return s.group_id === gid; });
    sel.innerHTML = list.map(function (s) {
      var label = 'اليوم ' + esc(s.day_no) + ' · ' + esc(s.title || '');
      if (s.phase === 'pre') label = 'اختبار قبل التدريب · ' + esc(s.title || '');
      if (s.phase === 'post') label = 'اختبار بعد التدريب · ' + esc(s.title || '');
      return '<option value="' + esc(s.id) + '">' + label + '</option>';
    }).join('');
    if (list.length) loadQuestions(list[0].id);
  }

  function loadQuestions(sessionId) {
    curSession = sessionId;
    return api('questions?select=id,position,body,choices_json,answer_index,answer_json,qtype,page_label,note,active&session_id=eq.' + encodeURIComponent(sessionId) + '&order=position')
      .then(function (rows) {
        questions = rows || [];
        renderTable();
        loadExamState();
      });
  }

  /* الإجابة كما يقرأها المدرب: نص الخيار لا رقمه. */
  function answerLabel(q, plain) {
    var opts = Array.isArray(q.choices_json) ? q.choices_json : [];
    var idx = q.answer_index;
    if (q.qtype === 'single') {
      return (idx === null || idx === undefined) ? '' : String(opts[idx] !== undefined ? opts[idx] : idx);
    }
    if (q.qtype === 'tf') {
      if (idx === null || idx === undefined) return '';
      if (opts[idx] !== undefined) return String(opts[idx]);
      return Number(idx) === 0 ? 'صح' : 'خطأ';
    }
    if (q.qtype === 'fill') return typeof q.answer_json === 'string' ? q.answer_json : '';
    if (q.qtype === 'multi') {
      var arr = Array.isArray(q.answer_json) ? q.answer_json : [];
      return arr.map(function (i) { return opts[i] !== undefined ? String(opts[i]) : String(i); }).join(' · ');
    }
    if (q.qtype === 'order') {
      var ord = Array.isArray(q.answer_json) ? q.answer_json : [];
      return ord.map(function (i, k) {
        var t = opts[i] !== undefined ? String(opts[i]) : String(i);
        return plain ? t : ((k + 1) + ') ' + t);
      }).join(plain ? ' · ' : ' ');
    }
    if (q.qtype === 'drag') {
      var d = q.answer_json || {};
      var groups = Array.isArray(d.groups) ? d.groups : [];
      var items = Array.isArray(d.items) ? d.items : [];
      return items.map(function (it) {
        var g = groups[it.group !== undefined ? it.group : it.g];
        return String(it.text || it.label || '') + ' → ' + String(g && (g.name || g.title) ? (g.name || g.title) : '');
      }).join(' · ');
    }
    return answerText(q);
  }

  function answerText(q) {
    if (q.qtype === 'fill') return typeof q.answer_json === 'string' ? q.answer_json : '';
    if (q.qtype === 'single' || q.qtype === 'tf') return q.answer_index === null || q.answer_index === undefined ? '' : String(q.answer_index);
    if (q.qtype === 'multi' || q.qtype === 'order') return Array.isArray(q.answer_json) ? q.answer_json.join('|') : '';
    return q.answer_json === null || q.answer_json === undefined ? '' : JSON.stringify(q.answer_json);
  }

  /* نص توزيع السحب والإفلات كما يظهر للمدرب */
  function dragAnswerText(q) {
    var aj = q.answer_json;
    if (!aj || typeof aj !== 'object' || !Array.isArray(aj.items)) return '';
    var groups = Array.isArray(q.choices_json) ? q.choices_json : [];
    var buckets = {};
    aj.items.forEach(function (it) {
      var g = it && it.g !== null && it.g !== undefined ? Number(it.g) : -1;
      (buckets[g] = buckets[g] || []).push(String(it && it.t !== undefined ? it.t : ''));
    });
    return Object.keys(buckets).map(function (g) {
      return (groups[g] !== undefined ? groups[g] : 'بدون مجموعة') + ': ' + buckets[g].join('، ');
    }).join(' · ');
  }

  function renderTable() {
    var box = $('tblQuestions');
    $('countHint').textContent = questions.length + ' سؤال';
    if (!questions.length) { box.innerHTML = '<p class="dash-empty">لا توجد أسئلة في هذه الجلسة.</p>'; return; }
    var html = '<table class="dash-table"><thead><tr><th>#</th><th>النوع</th><th>نص السؤال</th><th>الخيارات</th><th>الإجابة</th><th>الصفحة</th><th>الاختبار</th></tr></thead><tbody>';
    questions.forEach(function (q) {
      var ch = Array.isArray(q.choices_json) ? q.choices_json.join(' · ') : '';
      var on = (q.active === false) ? false : true;
      var btnStyle = 'style="padding:4px 10px;font-size:12px"';
      html += '<tr' + (on ? '' : ' style="opacity:.55"') + '><td data-l="#">' + esc(q.position) + '</td>' +
        '<td data-l="النوع">' + esc(TYPES[q.qtype] || q.qtype) + '</td>' +
        '<td data-l="نص السؤال">' + esc(q.body) + '</td>' +
        '<td data-l="الخيارات">' + esc(ch) + '</td>' +
        '<td data-l="الإجابة">' + esc(q.qtype === 'drag' ? dragAnswerText(q) : answerLabel(q)) + '</td>' +
        '<td data-l="الصفحة">' + esc(q.page_label || '') + '</td>' +
        '<td data-l="الاختبار">' + (on
          ? '<button class="btn btn-quiet" ' + btnStyle + ' data-swap="' + esc(q.id) + '" data-on="1">تبديل هذا السؤال</button>'
          : '<b>مستبعد</b> <button class="btn btn-quiet" ' + btnStyle + ' data-swap="' + esc(q.id) + '" data-on="0">إرجاع</button>') +
        '</td></tr>';
    });
    html += '</tbody></table>';
    box.innerHTML = html;
  }

  /* ---------------------------- تبديل الأسئلة ---------------------------- */
  var examState = null;

  function rpc(name, body) {
    return fetch(BASE + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body || {})
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
        if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status));
        return j;
      });
    });
  }

  /* بطاقة «مجموعة الاختبار»: المفعّل/المستبعد، والمجموعة المسحوبة الآن */
  function renderSwapCard(st) {
    examState = st || null;
    var card = $('swapCard');
    if (!card) return;
    card.hidden = false;
    var total = (st && st.total !== undefined) ? st.total : questions.length;
    var act = (st && st.active_count !== undefined) ? st.active_count : questions.filter(function (q) { return q.active !== false; }).length;
    var drawn = (st && Array.isArray(st.drawn)) ? st.drawn : [];
    var pinned = !!(st && st.pinned);
    $('swapHint').innerHTML = 'أسئلة الجلسة: <b>' + total + '</b> · المفعّلة: <b>' + act + '</b> · ' +
      (pinned
        ? 'الاختبار مثبّت على المجموعة المعروضة تحت (كل المحاولات الجاية تاخدها) — «سحب عشوائي لكل محاولة» يلغي التثبيت.'
        : 'كل محاولة تُسحب لها مجموعة عشوائية جديدة (١٠ أسئلة) من المفعّلة.');
    var rnd = $('btnRandomEach');
    rnd.disabled = !pinned;
    rnd.textContent = pinned ? 'سحب عشوائي لكل محاولة (إلغاء التثبيت)' : 'السحب العشوائي لكل محاولة مفعّل';
    var box = $('tblDrawn');
    if (!drawn.length) { box.innerHTML = '<p class="dash-empty">لا توجد أسئلة مفعّلة في هذه الجلسة.</p>'; return; }
    var html = '<table class="dash-table"><thead><tr><th>#</th><th>نص السؤال</th><th>النوع</th><th>الصفحة</th></tr></thead><tbody>';
    drawn.forEach(function (q, i) {
      html += '<tr><td data-l="#">' + (i + 1) + '</td>' +
        '<td data-l="نص السؤال">' + esc(q.body) + '</td>' +
        '<td data-l="النوع">' + esc(TYPES[q.qtype] || q.qtype || '') + '</td>' +
        '<td data-l="الصفحة">' + esc(q.page_label || '') + '</td></tr>';
    });
    box.innerHTML = html + '</tbody></table>';
  }

  function loadExamState() {
    if (!curSession) return;
    rpc('qz_exam_state', { p_session: Number(curSession), p_count: 10 })
      .then(renderSwapCard)
      .catch(function (e) {
        var card = $('swapCard');
        if (card) { card.hidden = false; }
        $('swapHint').textContent = 'تعذر قراءة مجموعة الاختبار: ' + (e.message || '') + ' — تأكدي أن سكربت قاعدة البيانات نُفِّذ.';
        $('tblDrawn').innerHTML = '';
      });
  }

  function swapQuestion(id, activate) {
    rpc('qz_swap_question', { p_question_id: Number(id), p_active: !!activate })
      .then(function (st) {
        renderSwapCard(st);
        return loadQuestions(curSession);
      })
      .then(function () { toast(activate ? 'تم إرجاع السؤال للاختبار' : 'تم استبعاد السؤال — السحب هيختار غيره'); })
      .catch(function (e) { toast(e.message || 'تعذر التبديل'); });
  }

  function swapExam() {
    if (!curSession) return;
    var ok = window.confirm('هنعمل مجموعة جديدة من ١٠ أسئلة ونثبّتها لكل المحاولات الجاية في هذه الجلسة. نكمل؟');
    if (!ok) return;
    $('btnSwapExam').disabled = true;
    rpc('qz_swap_exam', { p_session: Number(curSession), p_count: 10 })
      .then(function (st) { renderSwapCard(st); toast('تم تجهيز مجموعة جديدة وتثبيتها'); })
      .catch(function (e) { toast(e.message || 'تعذر تبديل الاختبار'); })
      .then(function () { $('btnSwapExam').disabled = false; });
  }

  function unpinExam() {
    if (!curSession) return;
    rpc('qz_unpin_exam', { p_session: Number(curSession), p_count: 10 })
      .then(function (st) { renderSwapCard(st); toast('رجعنا للسحب العشوائي لكل محاولة'); })
      .catch(function (e) { toast(e.message || 'تعذر إلغاء التثبيت'); });
  }

  /* --------------------------------- CSV ----------------------------------- */
  function csvCell(v) {
    var s = String(v === undefined || v === null ? '' : v);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function exportCsv() {
    if (!questions.length) { toast('لا توجد أسئلة لتصديرها'); return; }
    var lines = [HEAD_AR.join(',')];
    questions.forEach(function (q) {
      lines.push([q.position, TYPES[q.qtype] || q.qtype, q.body,
        Array.isArray(q.choices_json) ? q.choices_json.join('|') : '',
        answerLabel(q, true), q.page_label || '', q.note || ''].map(csvCell).join(','));
    });
    var blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'quizora-questions-' + curSession + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 1200);
    toast('تم تنزيل الشيت');
  }

  function parseCsv(text) {
    var rows = [], row = [], cur = '', q = false;
    text = String(text).replace(/^\ufeff/, '');
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') {
          if (text[i + 1] === '"') { cur += '"'; i++; } else { q = false; }
        } else cur += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else if (c === '\r') { }
      else cur += c;
    }
    if (cur.length || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); });
  }

  function typeKey(label) {
    var s = String(label || '').trim();
    if (TYPES[s]) return s;
    for (var k in TYPES) if (TYPES[k] === s) return k;
    return '';
  }

  /* يقبل رقم الخيار أو نصه، حتى يعمل الشيت المنزّل بعد تعديله. */
  function toIndex(tok, choices, type) {
    var t = String(tok).trim();
    if (t === '') return null;
    if (/^[+-]?\d+(?:\.\d+)?$/.test(t)) {
      var n = Number(t);
      return Number.isInteger(n) && n >= 0 && n < (type === 'tf' ? 2 : choices.length) ? n : null;
    }
    if (type === 'tf') {
      if (t === 'صح' || t === 'صحيح') return 0;
      if (t === 'خطأ' || t === 'خطا') return 1;
    }
    for (var i = 0; i < choices.length; i++) {
      if (String(choices[i]).trim() === t) return i;
    }
    return null;
  }

  function buildRow(r) {
    var pos = Number(r[0]) || 0;
    var type = typeKey(r[1]);
    var body = String(r[2] || '').trim();
    var choices = String(r[3] || '').split('|').map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; });
    var ans = String(r[4] || '').trim();
    var page = String(r[5] || '').trim();
    var note = String(r[6] || '').trim();
    var err = '';
    if (!type) err = 'نوع غير معروف';
    else if (!body) err = 'نص السؤال مطلوب';
    else if (['single', 'multi', 'order'].indexOf(type) >= 0 && choices.length < 2) err = 'يلزم خياران على الأقل.';
    else if (type === 'tf' && choices.length && choices.length !== 2) err = 'يلزم خياران لسؤال الصح أو الخطأ.';
    else if (['fill', 'single', 'tf', 'multi', 'order', 'drag'].indexOf(type) >= 0 && !ans) err = 'الإجابة مطلوبة';
    else if ((type === 'single' || type === 'tf') && toIndex(ans, choices, type) === null) err = 'الإجابة لا تطابق أي خيار';
    else if (type === 'multi' || type === 'order') {
      if (!ans) err = 'الإجابة مطلوبة';
      else if (ans.split(/[|·]/).some(function (x) { return toIndex(x, choices, type) === null; })) err = 'الإجابة لا تطابق أي خيار';
    }
    var row = { position: pos, qtype: type, body: body, page_label: page, note: note, _err: err };
    if (type === 'fill') row.answer_json = ans;
    else if (type === 'single' || type === 'tf') row.answer_index = toIndex(ans, choices, type);
    else if (type === 'multi' || type === 'order') row.answer_json = ans.split(/[|·]/).map(function (x) { return toIndex(x, choices, type); });
    else if (type === 'drag') {
      if (!row._err) {
        try { row.answer_json = JSON.parse(ans); if (!row.answer_json || typeof row.answer_json !== 'object') throw new Error(); }
        catch (e) { row._err = 'إجابة السحب غير صالحة'; }
      }
    }
    row.choices_json = choices;
    return row;
  }

  /* الإجابة كما تظهر في معاينة الحفظ (للسحب: توزيع العناصر على المجموعات) */
  function previewAnswer(r) {
    if (r.qtype === 'drag' && r.answer_json && Array.isArray(r.answer_json.items)) {
      var groups = Array.isArray(r.choices_json) ? r.choices_json : [];
      var buckets = {};
      r.answer_json.items.forEach(function (it) {
        var g = it && it.g !== null && it.g !== undefined ? Number(it.g) : -1;
        (buckets[g] = buckets[g] || []).push(String(it && it.t !== undefined ? it.t : ''));
      });
      return Object.keys(buckets).map(function (g) {
        return (groups[g] !== undefined ? groups[g] : 'بدون مجموعة') + ': ' + buckets[g].join('، ');
      }).join(' · ');
    }
    if (Array.isArray(r.answer_json)) return r.answer_json.join('|');
    if (r.answer_index !== undefined && r.answer_index !== null) return String(r.answer_index);
    return r.answer_json === undefined || r.answer_json === null ? '' : String(r.answer_json);
  }

  /* عرض صفوف المعاينة (من ملف أو من التوليد) */
  function renderUpload(body, hint) {
    parsed = body;
    var bad = body.filter(function (r) { return r._err; }).length;
    $('uploadCard').hidden = false;
    $('uploadHint').textContent = hint || (body.length + ' صف · ' + (body.length - bad) + ' صالح · ' + bad + ' به خطأ');
    var html = '<table class="dash-table"><thead><tr><th>#</th><th>النوع</th><th>نص السؤال</th><th>الإجابة</th><th>الحالة</th></tr></thead><tbody>';
    body.forEach(function (r) {
      html += '<tr><td data-l="#">' + esc(r.position) + '</td>' +
        '<td data-l="النوع">' + esc(TYPES[r.qtype] || r.qtype) + '</td>' +
        '<td data-l="نص السؤال">' + esc(r.body) + '</td>' +
        '<td data-l="الإجابة">' + esc(previewAnswer(r)) + '</td>' +
        '<td data-l="الحالة">' + (r._err ? '<b>' + esc(r._err) + '</b>' : 'صالح') + '</td></tr>';
    });
    html += '</tbody></table>';
    $('tblUpload').innerHTML = html;
    return { total: body.length, bad: bad };
  }

  function previewUpload(text) {
    var rows = parseCsv(text);
    if (rows.length < 2) { toast('الشيت فارغ'); return; }
    renderUpload(rows.slice(1).map(buildRow));
  }

  function saveUpload() {
    var good = parsed.filter(function (r) { return !r._err; });
    if (!good.length) { toast('لا يوجد صف صالح للحفظ'); return; }
    var start = questions.reduce(function (m, q) { return Math.max(m, Number(q.position) || 0); }, 0);
    var payload = good.map(function (r, i) {
      return {
        session_id: Number(curSession),
        position: start + i + 1,
        body: r.body,
        choices_json: r.choices_json,
        answer_index: r.answer_index === undefined ? null : r.answer_index,
        answer_json: r.answer_json === undefined ? null : r.answer_json,
        accepted: true,
        qtype: r.qtype,
        page_label: r.page_label || null,
        note: r.note || null,
        /* السحب والإفلات: بنبعث العناصر بدون توزيعها الصح، والتوزيع يفضل في
           answer_json المحجوب عن المتصفح — نفس أسلوب أسئلة البنك الأصلية. */
        items_json: (r.qtype === 'drag' && r.answer_json && Array.isArray(r.answer_json.items))
          ? r.answer_json.items.map(function (it) { return { t: String(it && it.t !== undefined ? it.t : ''), g: null }; })
          : null
      };
    });
    $('btnSave').disabled = true;
    api('questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
      body: JSON.stringify(payload)
    }).then(function () {
      toast('تم حفظ ' + payload.length + ' سؤالًا');
      $('uploadCard').hidden = true;
      parsed = [];
      return loadQuestions(curSession);
    }).catch(function (e) {
      toast(e.message || 'تعذر الحفظ');
    }).then(function () { $('btnSave').disabled = false; });
  }

  /* ------------------------- التوليد بالطلب (موديل محلي) ------------------------- */
  /* سؤال جاي من الموديل: {type, body, choices[], answer, page_label, note} */
  function fromModelRow(m) {
    var type = typeKey(m && m.type) || 'single';
    var choices = (m && Array.isArray(m.choices)) ? m.choices.map(function (x) { return String(x).trim(); }).filter(function (x) { return x !== ''; }) : [];
    var ansRaw = (m && m.answer !== undefined && m.answer !== null) ? String(m.answer).trim() : '';
    var row = { position: 0, qtype: type, body: String((m && m.body) || '').trim(),
                page_label: String((m && m.page_label) || '').trim(), note: String((m && m.note) || '').trim(),
                choices_json: choices, _err: '' };
    if (type === 'tf') {
      if (choices.length !== 2) { choices = ['صح', 'خطأ']; row.choices_json = choices; }
      row.answer_index = (ansRaw === 'صح' || ansRaw === 'صحيح' || ansRaw === '0' || ansRaw === 'true') ? 0 : 1;
    } else if (type === 'fill') {
      row.answer_json = ansRaw;
      if (!ansRaw) row._err = 'الإجابة مطلوبة';
    } else {
      if (choices.length < 2) row._err = 'يلزم خياران على الأقل';
      row.answer_index = toIndex(ansRaw, choices, 'single');
      if (row.answer_index === null) row._err = row._err || 'الإجابة لا تطابق أي خيار';
    }
    if (!row.body) row._err = row._err || 'نص السؤال مطلوب';
    return row;
  }

  /* يستقبل أسئلة الموديل ويعرضها في نفس معاينة الحفظ الموجودة */
  function useGenerated(list, meta) {
    var mapped = (list || []).map(fromModelRow);
    mapped.forEach(function (r, i) { r.position = i + 1; });
    if (!mapped.length) { toast('الموديل ما رجعش أسئلة'); return; }
    var info = renderUpload(mapped, 'مولّدة بالطلب' + (meta && meta.model ? ' (' + meta.model + ')' : '') +
      ' — ' + mapped.length + ' صف · ' + (mapped.length - mapped.filter(function (r) { return r._err; }).length) + ' صالح · ' +
      mapped.filter(function (r) { return r._err; }).length + ' به خطأ');
    if ($('uploadCard') && $('uploadCard').scrollIntoView) $('uploadCard').scrollIntoView({ block: 'start' });
    toast('راجعي ' + mapped.length + ' سؤالًا مولّدًا ثم اضغطي حفظ');
    if (info.bad) toast('فيه ' + info.bad + ' صف محتاج تعديل قبل الحفظ');
  }

  /* -------------------------------- التشغيل -------------------------------- */
  function boot() {
    if (!BASE || !ANON) { showLogin('إعداد قاعدة البيانات غير مكتمل.'); return; }
    if (!token()) { showLogin(''); return; }
    $('loginCard').hidden = true;
    $('app').hidden = false;
    loadCatalogue().catch(function (e) {
      if (String(e.message).indexOf('401') >= 0 || String(e.message).indexOf('JWT') >= 0) { showLogin('انتهت الجلسة. سجّل الدخول من جديد.'); }
      else toast(e.message || 'تعذر تحميل البيانات');
    });
  }

  $('lgBtn').addEventListener('click', function () {
    var e = $('lgEmail').value.trim(), p = $('lgPass').value;
    if (!e || !p) { $('lgErr').textContent = 'أدخل البريد وكلمة المرور.'; return; }
    signIn(e, p).then(function () { $('lgErr').textContent = ''; boot(); })
      .catch(function (err) { $('lgErr').textContent = err.message || 'تعذر الدخول.'; });
  });
  $('fGroup').addEventListener('change', fillSessions);
  $('fSession').addEventListener('change', function () { loadQuestions(this.value); });
  $('btnLoad').addEventListener('click', function () { loadQuestions($('fSession').value); });
  $('btnCsv').addEventListener('click', exportCsv);
  $('fileInput').addEventListener('change', function () {
    var f = this.files && this.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () { previewUpload(String(rd.result || '')); };
    rd.readAsText(f, 'utf-8');
    this.value = '';
  });
  $('tblQuestions').addEventListener('click', function (ev) {
    var el = ev.target;
    while (el && el !== this && !(el.getAttribute && el.getAttribute('data-swap'))) el = el.parentNode;
    if (!el || el === this) return;
    var id = el.getAttribute('data-swap');
    var on = el.getAttribute('data-on') === '1';
    swapQuestion(id, !on);
  });
  $('btnSwapExam').addEventListener('click', swapExam);
  $('btnRandomEach').addEventListener('click', unpinExam);
  $('btnSave').addEventListener('click', saveUpload);
  $('btnCancel').addEventListener('click', function () { $('uploadCard').hidden = true; parsed = []; });

  boot();

  /* واجهة صغيرة لموديل التوليد (assets/gen-questions.js) */
  window.QZ_BANK = {
    sessionId: function () { return curSession; },
    useGenerated: useGenerated,
    reload: function () { return loadQuestions(curSession); }
  };
})();
