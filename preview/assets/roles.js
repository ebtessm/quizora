/* مواهب — سياسة الأدوار في مكان واحد.
   كل صفحة تعرف مين مسموح له يدخلها، وكل زر كتابة يعرف مين يشوفه. */
(function () {
  'use strict';

  /* الصفحات المسموحة لكل دور */
  var POLICY = {
    'dashboard.html': ['admin', 'supervisor', 'trainer', 'viewer'],
    'report.html': ['admin', 'supervisor', 'trainer', 'viewer'],
    'manage.html': ['admin', 'supervisor', 'data_entry', 'viewer'],
    'import.html': ['admin', 'supervisor', 'data_entry', 'viewer'],
    'questions.html': ['admin', 'supervisor', 'data_entry', 'viewer'],
    'trainers.html': ['admin', 'supervisor', 'viewer'],
    'admin.html': ['admin']
  };

  /* كلمات الأزرار اللي بتعدّل بيانات — تختفي عن الأدوار دي */
  var WRITE_WORDS = {
    viewer: ['حذف', 'تعديل', 'حفظ', 'توليد', 'رفع', 'إضافة', 'إنشاء', 'أكواد', 'فتح', 'قفل', 'تشغيل', 'إيقاف',
             'تلقائي', 'تصدير', 'تنزيل', 'تقرير PDF', 'إكسل منسّق', 'CSV', 'إعادة', 'تفعيل', 'تعطيل', 'إرسال'],
    supervisor: ['حذف'],
    data_entry: ['حذف', 'توليد', 'فتح', 'قفل', 'تشغيل', 'إيقاف'],
    trainer: ['حذف', 'تعديل', 'حفظ', 'توليد', 'رفع', 'إضافة', 'إنشاء', 'أكواد', 'فتح', 'قفل', 'تشغيل', 'إيقاف'],
    admin: []
  };

  function pageOf(pathname) {
    var p = String(pathname || '').split('?')[0].split('#')[0];
    var parts = p.split('/');
    return parts[parts.length - 1] || 'index.html';
  }

  function allowedPages(role) {
    var out = [];
    Object.keys(POLICY).forEach(function (p) {
      if (POLICY[p].indexOf(role) >= 0) out.push(p);
    });
    return out;
  }

  function canOpen(role, page) {
    if (!role) return false;
    if (!POLICY[page]) return true; /* صفحات عامة: البوابة، الفهرس */
    return POLICY[page].indexOf(role) >= 0;
  }

  function canSeeButton(role, text) {
    var words = WRITE_WORDS[role] || [];
    if (!text) return true;
    var t = String(text).trim();
    for (var i = 0; i < words.length; i++) if (t.indexOf(words[i]) > -1) return false;
    return true;
  }

  window.QZ_ROLES = {
    POLICY: POLICY,
    pageOf: pageOf,
    allowedPages: allowedPages,
    canOpen: canOpen,
    canSeeButton: canSeeButton,
    isReadOnly: function (role) { return role === 'viewer'; }
  };
})();
