/* كويزورا — قائمة المجموعات على الموقع الحقيقي (إضافة فقط)
   القراءة من جدول groups، والإنشاء عبر دالة create_group، والحذف للمجموعة الفارغة فقط. */
(function () {
  'use strict';

  var S = window.QUIZORA_STORE;
  var cfg = window.QUIZORA_CONFIG || {};
  var base = String(cfg.supabaseUrl || '').replace(/\/+$/, '');
  var anon = String(cfg.supabaseAnonKey || '');
  var TOKEN_KEY = 'quizora-instructor-token';

  var LIST = [];

  function token() { try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch (e) { return ''; } }

  function headers(extra) {
    var h = {
      apikey: anon,
      Authorization: 'Bearer ' + (token() || anon),
      Accept: 'application/json'
    };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function get(path) { return S.jsonFetch(base + '/rest/v1/' + path, { headers: headers() }); }

  function rpc(name, body) {
    return S.jsonFetch(base + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body)
    });
  }

  function label(g) {
    if (!g) return '';
    return (g.name && g.name !== g.id) ? (g.id + ' · ' + g.name) : g.id;
  }

  function load() {
    return get('groups?select=id,name,sort_order,start_time,duration_minutes,start_date&archived_at=is.null&order=sort_order.asc')
      .then(function (rows) { LIST = rows || []; return LIST; });
  }

  function fill(sel, want) {
    if (!sel) return LIST;
    var prev = want || sel.value;
    sel.innerHTML = LIST.map(function (g) {
      return '<option value="' + esc(g.id) + '">' + esc(label(g)) + '</option>';
    }).join('');
    var has = LIST.some(function (g) { return g.id === prev; });
    if (has) sel.value = prev;
    return LIST;
  }

  function create(name, start, minutes, date) {
    return rpc('create_group_dated', {
      p_name: name,
      p_start: start || null,
      p_minutes: Number(minutes) || 45,
      p_date: date || null
    });
  }

  /* الأرشفة/الحذف: مجموعة عليها نتائج مسلَّمة تُؤرشف، والفارغة تُحذف بعد التأكيد. */
  function stats(id) { return rpc('qz_group_stats', { p_id: id }); }
  function remove(id) { return rpc('delete_group_guarded', { p_id: id }); }

  window.QZ_GROUPS = {
    load: load,
    fill: fill,
    list: function () { return LIST.slice(); },
    label: label,
    create: create,
    stats: stats,
    remove: remove
  };
})();
