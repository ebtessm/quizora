/* ============================================================================
   مواهب — محاكاة التمارين العملية (نسخة السحابة)
   محرك معادلات مصغّر يحاكي دوال إكسل المستخدمة في الجلسة، ويصحح إجابة
   المتدرب فورًا بمقارنة الناتج لا شكل الكتابة.
   ============================================================================ */
(function (root) {
  'use strict';

  /* ---------- بيانات الجلسة ---------- */
  var ROWS = [
    { r: 4,  no: 1,  name: 'أحمد محمد علي',        dept: 'المبيعات',       hire: 2019, salary: 8500, sales: 62000, comm: 0.02,  note: '   ممتاز   ' },
    { r: 5,  no: 2,  name: 'سمر إبراهيم حسن',       dept: 'المشتريات',      hire: 2021, salary: 7200, sales: 41000, comm: 0.015, note: 'جيد' },
    { r: 6,  no: 3,  name: 'محمود عبد الله',        dept: 'المبيعات',       hire: 2018, salary: 9100, sales: 78000, comm: 0.025, note: 'ممتاز' },
    { r: 7,  no: 4,  name: 'هدى سمير فؤاد',         dept: 'الموارد البشرية', hire: 2022, salary: 6800, sales: 15000, comm: 0.01,  note: 'مقبول' },
    { r: 8,  no: 5,  name: 'كريم أنور سعيد',        dept: 'المبيعات',       hire: 2020, salary: 7900, sales: 55000, comm: 0.02,  note: 'جيد' },
    { r: 9,  no: 6,  name: 'نهى مصطفى كامل',        dept: 'المشتريات',      hire: 2019, salary: 7600, sales: 38000, comm: 0.015, note: 'جيد' },
    { r: 10, no: 7,  name: 'طارق فتحي عبد الرحمن',  dept: 'المبيعات',       hire: 2023, salary: 6400, sales: 47000, comm: 0.02,  note: 'جيد' },
    { r: 11, no: 8,  name: 'دينا وليد شاكر',        dept: 'الموارد البشرية', hire: 2021, salary: 7000, sales: 12000, comm: 0.01,  note: 'مقبول' },
    { r: 12, no: 9,  name: 'عمر حسام الدين',        dept: 'المبيعات',       hire: 2017, salary: 9800, sales: 91000, comm: 0.03,  note: 'ممتاز' },
    { r: 13, no: 10, name: 'رنا أشرف محمود',        dept: 'المشتريات',      hire: 2022, salary: 6600, sales: 33000, comm: 0.015, note: 'جيد' },
    { r: 14, no: 11, name: 'يوسف علي زكي',          dept: 'المبيعات',       hire: 2020, salary: 8100, sales: 58000, comm: 0.02,  note: 'جيد' },
    { r: 15, no: 12, name: 'مريم صبحي عطية',        dept: 'الموارد البشرية', hire: 2023, salary: 6200, sales: 9000,  comm: 0.01,  note: 'مقبول' }
  ];

  var COLS = { A: 'no', B: 'name', C: 'dept', D: 'hire', E: 'salary', F: 'sales', G: 'comm', H: 'note' };

  var OVERRIDE = null;
  function cell(ref) {
    var m = /^([A-H])(\d{1,3})$/.exec(String(ref).toUpperCase());
    if (!m) return undefined;
    var key = COLS[m[1]], rr = Number(m[2]);
    if (OVERRIDE && OVERRIDE[rr] && Object.prototype.hasOwnProperty.call(OVERRIDE[rr], key)) return OVERRIDE[rr][key];
    var row = null;
    for (var i = 0; i < ROWS.length; i++) { if (ROWS[i].r === rr) { row = ROWS[i]; break; } }
    if (!row) return undefined;
    return row[key];
  }

  function rangeValues(a, b) {
    var m1 = /^([A-H])(\d{1,3})$/.exec(a), m2 = /^([A-H])(\d{1,3})$/.exec(b);
    if (!m1 || !m2) throw new Error('نطاق غير صحيح');
    var out = [];
    var c1 = m1[1], c2 = m2[1];
    var r1 = Number(m1[2]), r2 = Number(m2[2]);
    if (c1 !== c2) throw new Error('النطاق لازم يكون في عمود واحد');
    for (var r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
      var v = cell(c1 + r);
      if (v !== undefined && v !== null && v !== '') out.push(v);
    }
    return out;
  }

  /* ---------- محرك التقييم ---------- */
  function tokenize(src) {
    var s = String(src).replace(/^=/, '').trim();
    var out = [], i = 0;
    while (i < s.length) {
      var ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '"' || ch === '“' || ch === '”') {
        var q = s[i], j = i + 1, buf = '';
        while (j < s.length && s[j] !== q) { buf += s[j]; j++; }
        out.push({ t: 'str', v: buf }); i = j + 1; continue;
      }
      if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(s[i + 1] || ''))) {
        var num = '';
        while (i < s.length && /[0-9.]/.test(s[i])) { num += s[i]; i++; }
        out.push({ t: 'num', v: Number(num) }); continue;
      }
      var ref = /^\$?([A-Ha-h])\$?(\d{1,3})(?::\$?([A-Ha-h])\$?(\d{1,3}))?/.exec(s.slice(i));
      if (ref) {
        var a = ref[1].toUpperCase() + ref[2];
        if (ref[3]) out.push({ t: 'range', a: a, b: ref[3].toUpperCase() + ref[4] });
        else out.push({ t: 'ref', v: a });
        i += ref[0].length; continue;
      }
      var fn = /^([A-Za-z][A-Za-z0-9.]*)\s*\(/.exec(s.slice(i));
      if (fn) { out.push({ t: 'fn', v: fn[1].toUpperCase() }); i += fn[0].length; continue; }
      var op = /^(<=|>=|<>|[-+*/(),&<>=^%])/.exec(s.slice(i));
      if (op) { out.push({ t: 'op', v: op[1] }); i += op[0].length; continue; }
      throw new Error('رمز غير مفهوم: ' + ch);
    }
    return out;
  }

  function Parser(tokens) {
    this.t = tokens; this.i = 0;
  }
  Parser.prototype.peek = function () { return this.t[this.i]; };
  Parser.prototype.next = function () { return this.t[this.i++]; };
  Parser.prototype.expect = function (v) {
    var x = this.next();
    if (!x || x.v !== v) throw new Error('متوقع ' + v);
    return x;
  };
  Parser.prototype.parse = function () {
    var v = this.comparison();
    if (this.i < this.t.length) throw new Error('زيادة في نهاية المعادلة');
    return v;
  };
  Parser.prototype.comparison = function () {
    var left = this.concat();
    var p = this.peek();
    while (p && p.t === 'op' && /^(<=|>=|<>|<|>|=)$/.test(p.v)) {
      this.next();
      var right = this.concat();
      left = compare(left, right, p.v);
      p = this.peek();
    }
    return left;
  };
  Parser.prototype.concat = function () {
    var left = this.additive();
    var p = this.peek();
    while (p && p.t === 'op' && p.v === '&') {
      this.next();
      left = String(left) + String(this.additive());
      p = this.peek();
    }
    return left;
  };
  Parser.prototype.additive = function () {
    var left = this.multiplicative();
    var p = this.peek();
    while (p && p.t === 'op' && (p.v === '+' || p.v === '-')) {
      this.next();
      var right = this.multiplicative();
      left = p.v === '+' ? num(left) + num(right) : num(left) - num(right);
      p = this.peek();
    }
    return left;
  };
  Parser.prototype.multiplicative = function () {
    var left = this.unary();
    var p = this.peek();
    while (p && p.t === 'op' && (p.v === '*' || p.v === '/')) {
      this.next();
      var right = this.unary();
      if (p.v === '/') {
        if (num(right) === 0) throw new Error('#DIV/0!');
        left = num(left) / num(right);
      } else left = num(left) * num(right);
      p = this.peek();
    }
    return left;
  };
  Parser.prototype.unary = function () {
    var p = this.peek();
    if (p && p.t === 'op' && p.v === '-') { this.next(); return -num(this.unary()); }
    if (p && p.t === 'op' && p.v === '+') { this.next(); return num(this.unary()); }
    return this.primary();
  };
  Parser.prototype.primary = function () {
    var tok = this.next();
    if (!tok) throw new Error('معادلة غير مكتملة');
    if (tok.t === 'num') return tok.v;
    if (tok.t === 'str') return tok.v;
    if (tok.t === 'ref') { var v = cell(tok.v); return v === undefined ? '' : v; }
    if (tok.t === 'range') return rangeValues(tok.a, tok.b);
    if (tok.t === 'op' && tok.v === '(') {
      var inner = this.comparison();
      this.expect(')');
      return inner;
    }
    if (tok.t === 'fn') {
      var args = [];
      var lazyErr = null;
      if (this.peek() && this.peek().v !== ')') {
        if (tok.v === 'IFERROR') {
          try { args.push(this.comparison()); }
          catch (e) {
            lazyErr = e;
            /* تخطي بقية الوسيط الأول حتى الفاصلة أو القوس */
            var depth = 0;
            while (this.peek()) {
              var pk = this.peek();
              if (pk.t === 'op' && (pk.v === '(' || pk.v === '[')) depth++;
              if (pk.t === 'op' && pk.v === ')') { if (depth === 0) break; depth--; }
              if (pk.t === 'op' && pk.v === ',' && depth === 0) break;
              this.next();
            }
            args.push({ __err: true });
          }
        } else {
          args.push(this.comparison());
        }
        while (this.peek() && this.peek().v === ',') { this.next(); args.push(this.comparison()); }
      }
      this.expect(')');
      if (tok.v === 'IFERROR') {
        var first = args[0];
        if (lazyErr || (first && first.__err)) return args.length > 1 ? args[1] : '';
        if (Array.isArray(first)) first = first[0];
        if (typeof first === 'string' && /^#/.test(first)) return args.length > 1 ? args[1] : '';
        return first;
      }
      return callFn(tok.v, args);
    }
    throw new Error('جزء غير مفهوم في المعادلة');
  };

  function num(v) {
    if (Array.isArray(v)) v = v[0];
    if (v === '' || v === null || v === undefined) return 0;
    var n = Number(v);
    return isNaN(n) ? 0 : n;
  }
  function flat(args) {
    var out = [];
    args.forEach(function (a) {
      if (Array.isArray(a)) out = out.concat(a);
      else out.push(a);
    });
    return out;
  }
  function numbers(args) {
    return flat(args).filter(function (x) { return typeof x === 'number'; });
  }
  function compare(a, b, op) {
    if (Array.isArray(a)) a = a[0];
    if (Array.isArray(b)) b = b[0];
    var x = (typeof a === 'number' || typeof b === 'number') ? num(a) : String(a);
    var y = (typeof a === 'number' || typeof b === 'number') ? num(b) : String(b);
    switch (op) {
      case '=': return x === y;
      case '<>': return x !== y;
      case '>': return x > y;
      case '<': return x < y;
      case '>=': return x >= y;
      case '<=': return x <= y;
    }
    return false;
  }
  function norm(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function callFn(name, args) {
    switch (name) {
      case 'SUM': return numbers(args).reduce(function (a, b) { return a + b; }, 0);
      case 'AVERAGE': {
        var ns = numbers(args);
        if (!ns.length) throw new Error('#DIV/0!');
        return ns.reduce(function (a, b) { return a + b; }, 0) / ns.length;
      }
      case 'COUNT': return numbers(args).length;
      case 'COUNTA': return flat(args).filter(function (x) { return x !== '' && x !== null && x !== undefined; }).length;
      case 'MAX': { var mx = numbers(args); if (!mx.length) return 0; return Math.max.apply(null, mx); }
      case 'MIN': { var mn = numbers(args); if (!mn.length) return 0; return Math.min.apply(null, mn); }
      case 'COUNTIF': {
        var range = flat([args[0]]), crit = args[1];
        return range.filter(function (x) { return matchCriteria(x, crit); }).length;
      }
      case 'SUMIF': {
        var r1 = flat([args[0]]), c1 = args[1], r2 = flat([args[2]]);
        var total = 0;
        for (var i = 0; i < r1.length; i++) { if (matchCriteria(r1[i], c1)) total += num(r2[i]); }
        return total;
      }
      case 'IF': {
        var cond = args[0];
        if (Array.isArray(cond)) cond = cond[0];
        var truth = (typeof cond === 'boolean') ? cond : !!cond && cond !== 0 && cond !== '0';
        return truth ? args[1] : (args.length > 2 ? args[2] : false);
      }
      case 'IFERROR':
        try {
          var v = args[0];
          if (Array.isArray(v)) v = v[0];
          if (typeof v === 'string' && /^#/.test(v)) return args[1];
          return v;
        } catch (e) { return args[1]; }
      case 'AND': return flat(args).every(function (x) { return x === true || x === 1 || x === '1' || (typeof x === 'number' && x !== 0); });
      case 'OR': return flat(args).some(function (x) { return x === true || x === 1 || x === '1' || (typeof x === 'number' && x !== 0); });
      case 'LEN': { var t = String(flat([args[0]])[0] === undefined ? '' : flat([args[0]])[0]); return t.length; }
      case 'TRIM': return String(flat([args[0]])[0] || '').replace(/\s+/g, ' ').trim();
      case 'UPPER': return String(flat([args[0]])[0] || '').toUpperCase();
      case 'LOWER': return String(flat([args[0]])[0] || '').toLowerCase();
      case 'LEFT': { var s1 = String(flat([args[0]])[0] || ''); return s1.slice(0, num(args[1])); }
      case 'RIGHT': { var s2 = String(flat([args[0]])[0] || ''); return s2.slice(-num(args[1])); }
      case 'MID': { var s3 = String(flat([args[0]])[0] || ''); return s3.substr(num(args[1]) - 1, num(args[2])); }
      case 'CONCATENATE': return flat(args).join('');
      case 'YEAR': { var y = flat([args[0]])[0]; return typeof y === 'number' ? y : Number(String(y).slice(0, 4)); }
      case 'TODAY': return todayISO();
      case 'NOW': return todayISO();
    }
    throw new Error('دالة غير مدعومة: ' + name);
  }

  function matchCriteria(v, crit) {
    if (Array.isArray(crit)) crit = crit[0];
    if (typeof crit === 'string') {
      var m = /^(<=|>=|<>|<|>)(.*)$/.exec(crit.trim());
      if (m) return compare(v, isNaN(Number(m[2])) ? m[2] : Number(m[2]), m[1]);
    }
    if (typeof crit === 'number') return num(v) === crit;
    return norm(v) === norm(crit);
  }

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function evaluate(src, overrides) {
    OVERRIDE = overrides || null;
    try {
      var tokens = tokenize(src);
      if (!tokens.length) return { ok: false, error: 'اكتب المعادلة أولا' };
      var value = new Parser(tokens).parse();
      if (Array.isArray(value)) value = value[0];
      return { ok: true, value: value };
    } catch (e) {
      return { ok: false, error: e && e.message ? e.message : 'معادلة غير صحيحة' };
    } finally {
      OVERRIDE = null;
    }
  }

  /* ---------- تمارين الجلسة ---------- */
  var TASKS9 = [
    { id: 'sum',      prompt: 'اكتب معادلة تجمع كل قيم عمود المبيعات (F4:F15)', cell: 'F17', expect: 539000,  answer: '=SUM(F4:F15)' },
    { id: 'average',  prompt: 'اكتب معادلة تحسب متوسط المبيعات', cell: 'F18', expect: 44916.6667, answer: '=AVERAGE(F4:F15)', tol: 0.01 },
    { id: 'max',      prompt: 'اكتب معادلة ترجع أعلى قيمة في المبيعات', cell: 'F19', expect: 91000, answer: '=MAX(F4:F15)' },
    { id: 'min',      prompt: 'اكتب معادلة ترجع أقل قيمة في المبيعات', cell: 'F20', expect: 9000, answer: '=MIN(F4:F15)' },
    { id: 'count',    prompt: 'اكتب معادلة تعد الخلايا التي فيها مبيعات مسجلة', cell: 'F21', expect: 12, answer: '=COUNT(F4:F15)' },
    { id: 'countif',  prompt: 'اكتب معادلة تعد الموظفين في قسم «المبيعات»', cell: 'F22', expect: 6, answer: '=COUNTIF(C4:C15,"المبيعات")' },
    { id: 'sumif',    prompt: 'اكتب معادلة تجمع مبيعات قسم «المبيعات» فقط', cell: 'F23', expect: 391000, answer: '=SUMIF(C4:C15,"المبيعات",F4:F15)' },
    { id: 'if',       prompt: 'اكتب معادلة: إذا كانت مبيعات الموظف الأول (F4) 50000 أو أكثر اكتب «ممتاز» وإلا «مقبول»', cell: 'I4', expect: 'ممتاز', answer: '=IF(F4>=50000,"ممتاز","مقبول")',
      verify: [ { overrides: { 4: { sales: 50000 } }, expect: 'ممتاز' }, { overrides: { 4: { sales: 49999 } }, expect: 'مقبول' } ] },
    { id: 'iferror',  prompt: 'اكتب معادلة تقسم F4 على صفر وترجع نص «لا يجوز القسمة على صفر» بدل الخطأ', cell: 'I5', expect: 'لا يجوز القسمة على صفر', answer: '=IFERROR(F4/0,"لا يجوز القسمة على صفر")' },
    { id: 'len',      prompt: 'اكتب معادلة ترجع عدد حروف اسم الموظف الأول (B4)', cell: 'I6', expect: 13, answer: '=LEN(B4)' },
    { id: 'left',     prompt: 'اكتب معادلة ترجع أول ثلاثة حروف من اسم الموظف الأول', cell: 'I7', expect: 'أحم', answer: '=LEFT(B4,3)' },
    { id: 'trim',     prompt: 'اكتب معادلة تحذف المسافات الزائدة من ملاحظات الموظف الأول (H4)', cell: 'I8', expect: 'ممتاز', answer: '=TRIM(H4)', strict: true },
    { id: 'year',     prompt: 'اكتب معادلة ترجع سنة تعيين الموظف الأول (D4)', cell: 'I9', expect: 2019, answer: '=YEAR(D4)' },
    { id: 'today',    prompt: 'اكتب معادلة ترجع تاريخ اليوم بدون وقت', cell: 'I10', expect: todayISO(), answer: '=TODAY()' },
    { id: 'concat',   prompt: 'اكتب معادلة تدمج اسم الموظف الأول وقسمه وبينهما شرطة', cell: 'I11', expect: 'أحمد محمد علي - المبيعات', answer: '=B4&" - "&C4' },
    { id: 'and',      prompt: 'اكتب معادلة: إذا كانت مبيعات الموظف الأول أكبر من 40000 وراتبه أقل من 9000 اكتب «نعم» وإلا «لا»', cell: 'I12', expect: 'نعم', answer: '=IF(AND(F4>40000,E4<9000),"نعم","لا")',
      verify: [ { overrides: { 4: { sales: 40000 } }, expect: 'لا' }, { overrides: { 4: { salary: 9000 } }, expect: 'لا' } ] }
  ];

  function sameValue(a, b, tol, strict) {
    if (typeof b === 'number') return Math.abs(num(a) - b) <= (tol || 0.0001);
    return strict ? String(a) === String(b) : norm(a) === norm(b);
  }

  /* نطاقات المعادلة (مثل F4:F15) بعد تجاهل $ وترتيب الطرفين */
  function rangesOf(f) {
    var m = String(f || '').toUpperCase().replace(/\$/g, '').match(/[A-Z]{1,3}\d+:[A-Z]{1,3}\d+/g);
    if (!m) return null;
    return m.map(function (r) {
      var p = r.split(':');
      var k = function (x) { var mm = x.match(/^([A-Z]+)(\d+)$/); return [mm[1], parseInt(mm[2], 10)]; };
      var p1 = k(p[0]), p2 = k(p[1]);
      var first = (p1[1] < p2[1] || (p1[1] === p2[1] && p1[0] <= p2[0])) ? p1 : p2;
      var last = (first === p1) ? p2 : p1;
      return first[0] + first[1] + ':' + last[0] + last[1];
    }).sort().join('|');
  }

  function check(task, typed) {
    var res = evaluate(typed);
    if (!res.ok) return { ok: false, error: res.error };
    if (!sameValue(res.value, task.expect, task.tol, task.strict)) {
      return { ok: false, value: res.value, error: 'الناتج مختلف عن المطلوب' };
    }
    /* حالات إضافية تكشف المعادلة اللي بتطلع الناتج الصح بالغلط (حدود الشرط مثلًا) */
    var extra = task.verify || [];
    for (var i = 0; i < extra.length; i++) {
      var r2 = evaluate(typed, extra[i].overrides);
      if (!r2.ok || !sameValue(r2.value, extra[i].expect, extra[i].tol, extra[i].strict)) {
        return { ok: false, value: res.value, error: 'المعادلة مش مظبوطة في حالة تانية من نفس البيانات' };
      }
    }
    if (!task.strict) {
      var wantR = rangesOf(task.answer), gotR = rangesOf(typed);
      if (wantR && gotR && wantR !== gotR) return { ok: false, value: res.value, error: 'النطاق مختلف عن المطلوب' };
    }
    return { ok: true, value: res.value };
  }


  /* ---------- واجهة المحاكاة ---------- */
  var CSS_ID = 'qz-sim-css';
  function styles() {
    if (document.getElementById(CSS_ID)) return;
    var css = document.createElement('style');
    css.id = CSS_ID;
    css.textContent =
      '.sim-wrap{background:#fff;border:1px solid #e5e9ef;border-radius:16px;padding:18px;margin:0 0 14px}' +
      '.sim-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}' +
      '.sim-head h3{margin:0;font-size:16px;color:#13315c}' +
      '.sim-score{font-size:13px;font-weight:700;color:#13315c;background:#e8eef7;border-radius:999px;padding:5px 12px}' +
      '.sim-tbl{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:14px}' +
      '.sim-tbl th{background:#13315c;color:#fff;padding:5px 6px;font-weight:700}' +
      '.sim-tbl td{border:1px solid #e2e8f0;padding:4px 6px;text-align:center}' +
      '.sim-tbl td.nm{text-align:right}' +
      '.sim-tbl tr:nth-child(even) td{background:#f8fafc}' +
      '.sim-tbl .rn{color:#64748b;font-size:11px}' +
      '.sim-tasks{list-style:none;margin:0;padding:0;display:grid;gap:10px}' +
      '.sim-tasks li{border:1px solid #e5e9ef;border-radius:12px;padding:12px}' +
      '.sim-q{font-size:13.5px;color:#0f172a;margin-bottom:8px;line-height:1.8}' +
      '.sim-cell{display:inline-block;background:#fef3c7;color:#92400e;border-radius:6px;padding:1px 7px;font-size:12px;margin-inline-start:6px;direction:ltr}' +
      '.sim-row{display:flex;gap:8px;flex-wrap:wrap}' +
      '.sim-in{flex:1;min-width:220px;padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:14px;direction:ltr;text-align:left;font-family:ui-monospace,Menlo,Consolas,monospace}' +
      '.sim-in.ok{border-color:#16a34a;background:#f0fdf4}' +
      '.sim-in.bad{border-color:#dc2626;background:#fef2f2}' +
      '.sim-fb{font-size:12.5px;margin-top:6px;min-height:16px}' +
      '.sim-fb.ok{color:#15803d}.sim-fb.bad{color:#b91c1c}.sim-fb.hint{color:#64748b}';
    document.head.appendChild(css);
  }

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function dataTable() {
    var head = '<tr><th></th><th>F المبيعات</th><th>E الراتب</th><th>D سنة التعيين</th><th>C القسم</th><th>B الاسم</th><th>A م</th></tr>';
    var body = ROWS.map(function (x) {
      return '<tr>' +
        '<td class="rn">' + x.r + '</td>' +
        '<td dir="ltr">' + x.sales.toLocaleString('en-US') + '</td>' +
        '<td dir="ltr">' + x.salary.toLocaleString('en-US') + '</td>' +
        '<td dir="ltr">' + x.hire + '</td>' +
        '<td>' + esc(x.dept) + '</td>' +
        '<td class="nm">' + esc(x.name) + '</td>' +
        '<td>' + x.no + '</td>' +
        '</tr>';
    }).join('');
    return '<table class="sim-tbl"><thead>' + head + '</thead><tbody>' + body + '</tbody></table>';
  }

  function render(container, day) {
    var tasks = String(day) === '9' ? TASKS9 : null;
    if (!tasks || !container) return false;
    styles();
    var solved = {};
    var tries = {};

    var box = document.createElement('section');
    box.className = 'sim-wrap';
    box.innerHTML =
      '<div class="sim-head"><h3>محاكاة عملية — اكتب المعادلة بنفسك</h3>' +
      '<span class="sim-score" id="simScore">صحيح ٠ من ' + tasks.length + '</span></div>' +
      dataTable() +
      '<ol class="sim-tasks">' + tasks.map(function (t, i) {
        return '<li data-task="' + t.id + '">' +
          '<div class="sim-q">' + (i + 1) + '. ' + esc(t.prompt) +
          '<span class="sim-cell">' + esc(t.cell) + '</span></div>' +
          '<div class="sim-row">' +
          '<input class="sim-in" dir="ltr" autocomplete="off" spellcheck="false" placeholder="=...">' +
          '<button class="btn btn-primary btn-sm sim-go" type="button">تحقق</button>' +
          '</div><div class="sim-fb"></div></li>';
      }).join('') + '</ol>';
    container.appendChild(box);

    function refresh() {
      var n = Object.keys(solved).length;
      var el = box.querySelector('#simScore');
      if (el) el.textContent = 'صحيح ' + n + ' من ' + tasks.length;
    }

    box.querySelectorAll('li[data-task]').forEach(function (li) {
      var id = li.getAttribute('data-task');
      var task = tasks.filter(function (t) { return t.id === id; })[0];
      var input = li.querySelector('.sim-in');
      var fb = li.querySelector('.sim-fb');
      var btn = li.querySelector('.sim-go');

      function run() {
        var typed = input.value;
        if (!typed.trim()) { fb.className = 'sim-fb hint'; fb.textContent = 'اكتب المعادلة أولا.'; return; }
        var res = check(task, typed);
        tries[id] = (tries[id] || 0) + 1;
        input.classList.remove('ok', 'bad');
        if (res.ok) {
          input.classList.add('ok'); input.readOnly = true; btn.disabled = true;
          fb.className = 'sim-fb ok'; fb.textContent = 'صحيح ✓';
          solved[id] = true; refresh();
          return;
        }
        input.classList.add('bad');
        fb.className = 'sim-fb bad';
        var msg = res.error === 'الناتج مختلف عن المطلوب' ? 'الناتج مختلف عن المطلوب.' : res.error;
        if (tries[id] >= 2) msg += ' الإجابة الصحيحة: ' + task.answer;
        fb.textContent = msg;
      }
      btn.addEventListener('click', run);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    });
    return true;
  }

  root.QZ_SIM = {
    rows: ROWS, tasks: TASKS9, evaluate: evaluate, check: check, norm: norm,
    bySession: function (day) { return String(day) === '9' ? TASKS9 : null; },
    render: render
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.QZ_SIM;
})(typeof window !== 'undefined' ? window : globalThis);
