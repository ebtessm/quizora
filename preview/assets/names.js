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
  window.QZ_NAMES = {
    norm: norm,
    same: function (a, b) { var n = norm(a); return !!n && n === norm(b); }
  };
})();
