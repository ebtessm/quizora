/* كويزورا — بوابات المجموعات: القائمة من قاعدة البيانات
   تقرأ المجموعات وجلساتها وتعيد رسم البطاقات. البطاقات الثابتة في الصفحة تبقى
   ظاهرة لو تعذر الاتصال. المجموعات التي لها مجلد بوابة ثابت (g1..g5) تفتح
   مجلدها كما هو، وأي مجموعة جديدة تفتح portal.html?g=<الكود>. */
(function () {
  'use strict';

  var cfg = window.QUIZORA_CONFIG || {};
  var base = String(cfg.supabaseUrl || '').replace(/\/+$/, '');
  var anon = String(cfg.supabaseAnonKey || '');

  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
                'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  var FOLDERS = { G1: 'g1/', G2: 'g2/', G3: 'g3/', G4: 'g4/', G5: 'g5/' };

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function get(path) {
    return fetch(base + '/rest/v1/' + path, {
      headers: { apikey: anon, Accept: 'application/json' }
    }).then(function (r) { return r.ok ? r.json() : []; });
  }

  function arDate(iso) {
    var p = String(iso || '').split('-');
    if (p.length !== 3) return '';
    return parseInt(p[2], 10) + ' ' + MONTHS[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }

  function timeLabel(t) {
    var hh = String(t || '').slice(0, 5);
    if (!hh) return '';
    var h = parseInt(hh.split(':')[0], 10);
    return hh + ' ' + (h < 12 ? 'صباحا' : 'ظهرا');
  }

  function href(group) {
    return FOLDERS[group] || ('portal.html?g=' + encodeURIComponent(group));
  }

  function render(groups, sessions) {
    var box = document.getElementById('groupLinks');
    if (!box || !groups.length) return;

    var first = {};
    (sessions || []).forEach(function (s) {
      var cur = first[s.group_id];
      if (!cur || s.day_no < cur.day_no) first[s.group_id] = s;
    });

    box.innerHTML = groups.map(function (g) {
      var f = first[g.id] || {};
      var bits = [g.id];
      if (f.session_date) bits.push('من ' + arDate(f.session_date));
      var start = f.start_time || g.start_time;
      if (start) bits.push(timeLabel(start));
      return '<a class="link-card" href="' + esc(href(g.id)) + '">' +
        '<b>' + esc(g.name || g.id) + '</b>' +
        '<span>' + esc(bits.join(' · ')) + '</span>' +
        '</a>';
    }).join('');
  }

  function load() {
    if (!base) return;
    Promise.all([
      get('groups?select=id,name,sort_order,start_time&order=sort_order.asc'),
      get('sessions?select=group_id,day_no,session_date,start_time&order=group_id.asc,day_no.asc')
    ]).then(function (res) {
      render(res[0] || [], res[1] || []);
    }).catch(function () {});
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load);
  else load();
})();
