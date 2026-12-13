/* كويزورا — توحيد أسماء المدربين للمطابقة
   يشيل المسافات الزائدة والألقاب (م. / أ. / د.) ويوحّد الحروف العربية. */
(function () {
  'use strict';
  var TITLE = /^(?:أ\s*\.?\s*د|م|أ|ا|د)\s*\.\s*/;
  function norm(v) {
    var s = String(v === null || v === undefined ? '' : v)
      .replace(/[\u200e\u200f\u2066-\u2069\u0640]/g, '')
      .replace(/[\u064b-\u0652]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    for (var i = 0; i < 3; i++) {
      var t = s.replace(TITLE, '');
      if (t === s) break;
      s = t.replace(/\s+/g, ' ').trim();
    }
    return s
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .toLowerCase();
  }
  var MAP = {};
  function mapOf(rows) {
    var m = {};
    (rows || []).forEach(function (r) {
      var k = norm(r && (r.alias || r.full_name));
      if (k && !m[k]) m[k] = String(r.full_name || r.alias || '').trim();
    });
    return m;
  }
  /* الاسم الرسمي من دليل المدربين، وأي اسم غير موجود يفضل كما هو */
  function pick(map, raw) {
    var k = norm(raw);
    var v = (map || MAP)[k];
    return v || String(raw === null || raw === undefined ? '' : raw);
  }
  function load() {
    var cfg = window.QUIZORA_CONFIG || {};
    var base = String(cfg.supabaseUrl || '').replace(/\/+$/, '');
    var anon = String(cfg.supabaseAnonKey || '');
    if (!base || !anon) return Promise.resolve(MAP);
    return fetch(base + '/rest/v1/rpc/qz_trainer_names', {
      method: 'POST',
      headers: { apikey: anon, Authorization: 'Bearer ' + anon, 'Content-Type': 'application/json' },
      body: '{}'
    }).then(function (r) { return r.json(); }).then(function (rows) {
      if (Array.isArray(rows)) MAP = mapOf(rows);
      return MAP;
    }).catch(function () { return MAP; });
  }
  window.QZ_NAMES = {
    norm: norm,
    same: function (a, b) { var n = norm(a); return !!n && n === norm(b); },
    mapOf: mapOf,
    pick: pick,
    load: load,
    map: function () { return MAP; }
  };
})();
