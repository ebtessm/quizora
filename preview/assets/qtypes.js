/* ============================================================================
   مواهب — صفحة أنواع الأسئلة: مثال حقيقي لكل نوع مدعوم في البوابة.
   التصحيح هنا يستخدم نفس دوال محرك الاختبار (QUIZORA_LOGIC) المستخدمة
   في اختبارات المتدربين، حتى يكون المعروض هو السلوك الفعلي لا شكلاً مشابهًا.
   ============================================================================ */
(function (root) {
  'use strict';
  var L = root.QUIZORA_LOGIC;

  /* ------------------------------ الأمثلة ------------------------------ */
  var EXAMPLES = [
    {
      type: 'single',
      title: 'اختيار من متعدد',
      hint: 'اختيار واحد صحيح من عدة خيارات. هو النوع الأكثر استخدامًا في البنك.',
      q: {
        type: 'single',
        body: 'أي مجموعة مفاتيح تُستخدم لنسخ الملف المحدد في ويندوز؟',
        options: ['Ctrl + X', 'Ctrl + C', 'Ctrl + V', 'Ctrl + Z'],
        answer: 1,
        note: 'Ctrl+C للنسخ، وCtrl+X للقص، وCtrl+V للصق.',
        page: 'ص 12'
      }
    },
    {
      type: 'tf',
      title: 'صح أو خطأ',
      hint: 'خياران فقط، والإجابة تُخزَّن كرقم الخيار (صح = 0، خطأ = 1).',
      q: {
        type: 'tf',
        body: 'دالة SUM في إكسل تجمع الأرقام في النطاق المحدد.',
        options: ['صح', 'خطأ'],
        answer: 0,
        note: 'SUM هي دالة الجمع، وتُكتب =SUM(A1:A10) لجمع النطاق.',
        page: 'ص 44'
      }
    },
    {
      type: 'fill',
      title: 'أكمل الفراغ',
      hint: 'إجابة نصية يكتبها المتدرب. المقارنة تتجاهل التشكيل والهمزات والمسافات وحالة الحروف، وتقبل أكثر من صيغة مفصولة بعلامة |.',
      q: {
        type: 'fill',
        body: 'الدالة التي تُرجع أكبر قيمة في نطاق في إكسل هي ______ .',
        options: [],
        answer: 'MAX|ماكس',
        note: 'MAX تُرجع أكبر رقم، وMIN أصغر رقم.',
        page: 'ص 51'
      }
    },
    {
      type: 'multi',
      title: 'اختيار متعدد الإجابات',
      hint: 'أكثر من إجابة صحيحة في السؤال الواحد، ولا تُحتسب صحيحة إلا باختيار كل الصحيح وترك الخطأ.',
      q: {
        type: 'multi',
        body: 'أي من التالي من تبويبات الشريط الرئيسي في Word؟ (اختر كل ما ينطبق)',
        options: ['الصفحة الرئيسية', 'إدراج', 'دوال', 'مراجع'],
        answer: [0, 1, 3],
        note: '«دوال» ليست تبويبًا في Word؛ تبويبات Word تبدأ بالصفحة الرئيسية وإدراج وتصميم وتخطيط ومراجع ومراسلات ومراجعة وعرض.',
        page: 'ص 8'
      }
    },
    {
      type: 'order',
      title: 'ترتيب الخطوات',
      hint: 'قائمة يعيد المتدرب ترتيبها بالأسهم، والتصحيح يقارن التسلسل كاملًا.',
      q: {
        type: 'order',
        body: 'رتّب خطوات إنشاء جدول محوري (PivotTable) في إكسل ترتيبًا صحيحًا.',
        options: [
          'اختيار إدراج ثم PivotTable',
          'تحديد نطاق البيانات',
          'سحب الحقول إلى الصفوف والقيم',
          'تحديد مكان الجدول الجديد'
        ],
        answer: [1, 0, 3, 2],
        note: 'الترتيب الصحيح: تحديد البيانات، ثم إدراج PivotTable، ثم مكان الجدول، ثم ترتيب الحقول.',
        page: 'ص 63'
      }
    },
    {
      type: 'drag',
      title: 'السحب والإفلات',
      en: 'Drag - Drop',
      hint: 'عناصر تُسحب إلى مجموعاتها. في الشيت يُكتب عمود الإجابة بصيغة JSON تحدد مجموعة كل عنصر.',
      q: {
        type: 'drag',
        body: 'صنّف كل أداة: إلى أي برنامج تنتمي؟',
        groups: ['Word', 'Excel'],
        items: [
          { t: 'أنماط الفقرات', g: 0 },
          { t: 'الصيغ والدوال', g: 1 },
          { t: 'الجداول المحورية', g: 1 },
          { t: 'ترقيم الصفحات', g: 0 }
        ],
        answer: null,
        note: 'أنماط الفقرات وترقيم الصفحات من Word، والصيغ والجداول المحورية من Excel.',
        page: 'ص 30'
      }
    }
  ];

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function escAttr(s) { return esc(s).replace(/'/g, '&#39;'); }

  /* ------------------------------ العرض ------------------------------ */
  function optionsHtml(q, v, rev) {
    var t = L.qType(q);
    var letters = ['أ', 'ب', 'ج', 'د', 'ه', 'و', 'ز', 'ح'];

    function mark(k) {
      if (!rev) return '';
      var right = L.correctSet(q).indexOf(Number(k)) >= 0;
      var chosen = Array.isArray(v) ? v.map(Number).indexOf(Number(k)) >= 0 : (v !== null && v !== undefined && Number(v) === Number(k));
      if (chosen) return right ? ' correct picked' : ' wrong picked';
      return right ? ' correct' : '';
    }

    if (t === 'tf') {
      var labels = (q.options && q.options.length === 2) ? q.options : ['صح', 'خطأ'];
      return '<div class="options tf-options">' + labels.map(function (o, k) {
        return '<button type="button" class="option' + (v === k ? ' selected' : '') + mark(k) + '" data-opt="' + k + '"' + (rev ? ' disabled' : '') + '>' +
          '<span class="letter">' + (k === 0 ? '✓' : '✗') + '</span><span>' + esc(o) + '</span></button>';
      }).join('') + '</div>';
    }

    if (t === 'fill') {
      return '<div class="fill-box"><input type="text" class="qt-fill" autocomplete="off" spellcheck="false"' +
        ' dir="auto" placeholder="اكتب إجابتك"' + (rev ? ' readonly' : '') +
        ' value="' + escAttr(typeof v === 'string' ? v : '') + '"></div>';
    }

    if (t === 'multi') {
      var chosen = Array.isArray(v) ? v : [];
      return '<div class="options multi-options">' + (q.options || []).map(function (o, k) {
        var sel = chosen.indexOf(k) >= 0;
        return '<button type="button" class="option' + (sel ? ' selected' : '') + mark(k) + '" data-multi="' + k + '"' + (rev ? ' disabled' : '') + '>' +
          '<span class="letter">' + (sel ? '✓' : '') + '</span><span>' + esc(o) + '</span></button>';
      }).join('') + '</div>';
    }

    if (t === 'order') {
      var seq = L.orderSeq(q, v);
      return '<ol class="order-list' + (rev ? (L.isCorrect(q, v) ? ' right' : ' wrong') : '') + '">' + seq.map(function (idx, pos) {
        return '<li class="order-item">' +
          '<span class="order-no">' + (pos + 1) + '</span>' +
          '<span class="order-text">' + esc(q.options[idx]) + '</span>' +
          '<span class="order-btns">' +
            '<button type="button" class="order-btn" data-move="up" data-pos="' + pos + '"' + (rev || pos === 0 ? ' disabled' : '') + ' aria-label="أعلى">▲</button>' +
            '<button type="button" class="order-btn" data-move="down" data-pos="' + pos + '"' + (rev || pos === seq.length - 1 ? ' disabled' : '') + ' aria-label="أسفل">▼</button>' +
          '</span></li>';
      }).join('') + '</ol>';
    }

    if (t === 'drag') return dragBoard(q, v, rev);

    return '<div class="options">' + (q.options || []).map(function (o, k) {
      return '<button type="button" class="option' + (v === k ? ' selected' : '') + mark(k) + '" data-opt="' + k + '"' + (rev ? ' disabled' : '') + '>' +
        '<span class="letter">' + (letters[k] || (k + 1)) + '</span><span>' + esc(o) + '</span></button>';
    }).join('') + '</div>';
  }

  function dragBoard(q, v, rev) {
    var items = q.items || [];
    var placed = Array.isArray(v) ? v : [];
    var pool = [];
    for (var i = 0; i < items.length; i++) {
      if (placed[i] === null || placed[i] === undefined) pool.push(i);
    }
    function inZone(idx, gi) { var g = placed[idx]; return g !== null && g !== undefined && Number(g) === Number(gi); }
    function chip(idx) {
      var it = items[idx];
      var cls = 'drag-item';
      if (rev) cls += inZone(idx, it.g) ? ' ok' : ' no';
      return '<button type="button" class="' + cls + '" data-item="' + idx + '"' + (rev ? ' disabled' : '') + '>' + esc(it.t) + '</button>';
    }
    var poolHtml = pool.length ? pool.map(chip).join('') : '<span class="dz-empty">لا عناصر متبقية</span>';
    var zones = (q.groups || []).map(function (g, gi) {
      var inside = [];
      for (var k = 0; k < items.length; k++) if (inZone(k, gi)) inside.push(k);
      return '<div class="dz" data-zone="' + gi + '">' +
        '<div class="dz-head">' + esc(g) + '</div>' +
        '<div class="dz-body">' + (inside.length ? inside.map(chip).join('') : '<span class="dz-empty">—</span>') + '</div>' +
      '</div>';
    }).join('');
    return '<div class="drag-wrap" id="dragBoard">' +
      '<div class="drag-pool">' + poolHtml + '</div>' +
      '<div class="drag-zones">' + zones + '</div>' +
      (!rev ? '<div class="drag-hint">اسحب العنصر إلى مجموعته، أو اختر العنصر ثم اضغط المجموعة.</div>' : '') +
    '</div>';
  }

  function feedbackHtml(q, v) {
    var ok = L.isCorrect(q, v);
    var right = ok ? '' : L.correctText(q);
    var partial = '';
    if (q.type === 'drag') {
      var r = L.dragResult(q, v);
      partial = '<div class="q-feedback-answer">العناصر في مجموعتها: ' + r.right + ' من ' + r.total + '</div>';
    }
    return '<div class="q-feedback ' + (ok ? 'ok' : 'bad') + '">' +
      '<div class="q-feedback-head">' + (ok ? '✓ إجابة صحيحة' : '! إجابة غير صحيحة') + '</div>' +
      partial +
      (right ? '<div class="q-feedback-answer">الإجابة الصحيحة: ' + esc(right) + '</div>' : '') +
      (q.note ? '<div class="q-feedback-note">السبب: ' + esc(q.note) + '</div>' : '') +
      (q.page ? '<div class="q-feedback-page">الموضع في الكتاب: ' + esc(q.page) + '</div>' : '') +
    '</div>';
  }

  /* ------------------------------ الحالة ------------------------------ */
  var cards = [];   /* {ex, value, checked} */

  function cardHtml(card, i) {
    var ex = card.ex, q = ex.q, rev = card.checked;
    return '<article class="qt-card" data-i="' + i + '">' +
      '<div class="qt-head">' +
        '<span class="qt-badge">' + (i + 1) + '</span>' +
        '<h2>' + esc(ex.title) + (ex.en ? ' <span class="qt-en" dir="ltr">' + esc(ex.en) + '</span>' : '') + '</h2>' +
        '<span class="qt-type" dir="ltr">' + esc(q.type) + '</span>' +
      '</div>' +
      '<p class="qt-hint">' + esc(ex.hint) + '</p>' +
      '<div class="qt-body">' +
        '<p class="qt-q">' + esc(q.body) + '</p>' +
        optionsHtml(q, card.value, rev) +
        (card.checked ? feedbackHtml(q, card.value) : '') +
      '</div>' +
      '<div class="qt-actions">' +
        (card.checked
          ? '<button type="button" class="btn btn-quiet" data-reset="' + i + '">إعادة المحاولة</button>'
          : '<button type="button" class="btn btn-primary" data-check="' + i + '">تحقق من الإجابة</button>') +
      '</div>' +
    '</article>';
  }

  function renderCard(i) {
    var el = document.querySelector('.qt-card[data-i="' + i + '"]');
    if (!el) return;
    var card = cards[i];
    var tmp = document.createElement('div');
    tmp.innerHTML = cardHtml(card, i);
    el.parentNode.replaceChild(tmp.firstChild, el);
    bindCard(i);
  }

  function bindCard(i) {
    var el = document.querySelector('.qt-card[data-i="' + i + '"]');
    if (!el) return;
    var card = cards[i], q = card.ex.q;

    el.querySelectorAll('button[data-opt]').forEach(function (b) {
      b.addEventListener('click', function () {
        card.value = Number(b.getAttribute('data-opt'));
        renderCard(i);
      });
    });
    el.querySelectorAll('button[data-multi]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = Number(b.getAttribute('data-multi'));
        var arr = Array.isArray(card.value) ? card.value.slice() : [];
        var at = arr.indexOf(k);
        if (at >= 0) arr.splice(at, 1); else arr.push(k);
        card.value = arr;
        renderCard(i);
      });
    });
    var fill = el.querySelector('.qt-fill');
    if (fill) {
      fill.addEventListener('input', function () { card.value = fill.value; });
    }
    el.querySelectorAll('button[data-move]').forEach(function (b) {
      b.addEventListener('click', function () {
        var pos = Number(b.getAttribute('data-pos'));
        var dir = b.getAttribute('data-move');
        var seq = L.orderSeq(q, card.value).slice();
        var to = dir === 'up' ? pos - 1 : pos + 1;
        if (to < 0 || to >= seq.length) return;
        var t = seq[pos]; seq[pos] = seq[to]; seq[to] = t;
        card.value = seq;
        renderCard(i);
      });
    });
    el.querySelectorAll('button[data-item]').forEach(function (b) {
      b.addEventListener('click', function () {
        var idx = Number(b.getAttribute('data-item'));
        var placed = Array.isArray(card.value) ? card.value.slice() : new Array(q.items.length).fill(null);
        card.selectedItem = (card.selectedItem === idx) ? null : idx;
        card.value = placed;
        renderCard(i);
      });
    });
    el.querySelectorAll('.dz').forEach(function (z) {
      z.addEventListener('click', function (e) {
        if (e.target.closest('button[data-item]')) return;
        var gi = Number(z.getAttribute('data-zone'));
        var placed = Array.isArray(card.value) ? card.value.slice() : new Array(q.items.length).fill(null);
        if (card.selectedItem === null || card.selectedItem === undefined) return;
        placed[card.selectedItem] = gi;
        card.selectedItem = null;
        card.value = placed;
        renderCard(i);
      });
    });
    el.querySelectorAll('.drag-item').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var idx = Number(b.getAttribute('data-item'));
        var placed = Array.isArray(card.value) ? card.value.slice() : [];
        if (placed[idx] === null || placed[idx] === undefined) { card.selectedItem = idx; renderCard(i); return; }
        placed[idx] = null;
        card.value = placed;
        renderCard(i);
      });
    });
    var chk = el.querySelector('button[data-check]');
    if (chk) chk.addEventListener('click', function () {
      if (!L.isAnswered(q, card.value)) { card.warn = true; renderCard(i); return; }
      card.checked = true;
      renderCard(i);
    });
    var rst = el.querySelector('button[data-reset]');
    if (rst) rst.addEventListener('click', function () {
      card.value = q.type === 'order' ? null : (q.type === 'multi' || q.type === 'drag' ? [] : null);
      card.checked = false;
      renderCard(i);
    });
  }

  function build() {
    var host = document.getElementById('qtApp');
    cards = EXAMPLES.map(function (ex) {
      return { ex: ex, value: ex.q.type === 'multi' || ex.q.type === 'drag' ? [] : null, checked: false };
    });
    host.innerHTML = cards.map(cardHtml).join('');
    cards.forEach(function (_, i) { bindCard(i); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})(typeof window !== 'undefined' ? window : globalThis);
