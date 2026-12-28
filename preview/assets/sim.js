/* ============================================================================
   مواهب — محاكاة التمارين العملية (نسخة السحابة)
   محرك معادلات مصغّر يحاكي دوال إكسل المستخدمة في الجلسة، ويصحح إجابة
   المتدرب فورًا بمقارنة الناتج لا شكل الكتابة.
   ============================================================================ */
(function (root) {
  'use strict';

  /* ---------- بيانات الجلسة ---------- */
  var ROWS = [
    { r: 4,  no: 1,  name: 'أحمد محمد علي',        dept: 'المبيعات',       hire: 2019, salary: 8500, sales: 62000, comm: 0.02,  note: '   ممتاز   ', balance: -1200, rating: 'ممتاز' },
    { r: 5,  no: 2,  name: 'سمر إبراهيم حسن',       dept: 'المشتريات',      hire: 2021, salary: 7200, sales: 41000, comm: 0.015, note: 'جيد', balance: -800, rating: 'جيد' },
    { r: 6,  no: 3,  name: 'محمود عبد الله',        dept: 'المبيعات',       hire: 2018, salary: 9100, sales: 78000, comm: 0.025, note: 'ممتاز', balance: 2400, rating: 'ممتاز' },
    { r: 7,  no: 4,  name: 'هدى سمير فؤاد',         dept: 'الموارد البشرية', hire: 2022, salary: 6800, sales: 15000, comm: 0.01,  note: 'مقبول', balance: -150, rating: 'مقبول' },
    { r: 8,  no: 5,  name: 'كريم أنور سعيد',        dept: 'المبيعات',       hire: 2020, salary: 7900, sales: 55000, comm: 0.02,  note: 'جيد', balance: 1800, rating: 'جيد' },
    { r: 9,  no: 6,  name: 'نهى مصطفى كامل',        dept: 'المشتريات',      hire: 2019, salary: 7600, sales: 38000, comm: 0.015, note: 'جيد', balance: -640, rating: 'جيد' },
    { r: 10, no: 7,  name: 'طارق فتحي عبد الرحمن',  dept: 'المبيعات',       hire: 2023, salary: 6400, sales: 47000, comm: 0.02,  note: 'جيد', balance: 3200, rating: 'جيد' },
    { r: 11, no: 8,  name: 'دينا وليد شاكر',        dept: 'الموارد البشرية', hire: 2021, salary: 7000, sales: 12000, comm: 0.01,  note: 'مقبول', balance: -90, rating: 'مقبول' },
    { r: 12, no: 9,  name: 'عمر حسام الدين',        dept: 'المبيعات',       hire: 2017, salary: 9800, sales: 91000, comm: 0.03,  note: 'ممتاز', balance: 5100, rating: 'ممتاز' },
    { r: 13, no: 10, name: 'رنا أشرف محمود',        dept: 'المشتريات',      hire: 2022, salary: 6600, sales: 33000, comm: 0.015, note: 'جيد', balance: -2100, rating: 'جيد' },
    { r: 14, no: 11, name: 'يوسف علي زكي',          dept: 'المبيعات',       hire: 2020, salary: 8100, sales: 58000, comm: 0.02,  note: 'جيد', balance: 900, rating: 'جيد' },
    { r: 15, no: 12, name: 'مريم صبحي عطية',        dept: 'الموارد البشرية', hire: 2023, salary: 6200, sales: 9000,  comm: 0.01,  note: 'مقبول', balance: -330, rating: 'مقبول' }
  ];

  var COLS = { A: 'no', B: 'name', C: 'dept', D: 'hire', E: 'salary', F: 'sales', G: 'comm', H: 'note', I: 'balance', J: 'rating' };

  /* جداول مساعدة للدوال البحثية والمالية (أعمدة K:L و K:N و خلايا القرض) */
  var TABLE_V = { 4: ['المشتريات', 0.02], 5: ['المبيعات', 0.03], 6: ['الموارد البشرية', 0.015], 7: ['الإدارة', 0.025] };
  var TABLE_H = { months: [1, 2, 3, 4], factors: [1, 1.05, 1.1, 1.2] };
  var LOAN = { amount: 100000, rate: 0.12, years: 5, cost: 50000, salvage: 5000, life: 5 };

  var OVERRIDE = null;
  function cell(ref) {
    var m = /^([A-N])(\d{1,3})$/.exec(String(ref).toUpperCase());
    if (!m) return undefined;
    var key = COLS[m[1]], rr = Number(m[2]);
    if (!key) return tableCell(m[1], rr);
    if (OVERRIDE && OVERRIDE[rr] && Object.prototype.hasOwnProperty.call(OVERRIDE[rr], key)) return OVERRIDE[rr][key];
    var row = null;
    for (var i = 0; i < ROWS.length; i++) { if (ROWS[i].r === rr) { row = ROWS[i]; break; } }
    if (!row) return undefined;
    return row[key];
  }

  function tableCell(col, row) {
    if (col === 'K' && TABLE_V[row]) return TABLE_V[row][0];
    if (col === 'L' && TABLE_V[row]) return TABLE_V[row][1];
    if (row === 10 && col >= 'K' && col <= 'N') return TABLE_H.months[col.charCodeAt(0) - 75];
    if (row === 11 && col >= 'K' && col <= 'N') return TABLE_H.factors[col.charCodeAt(0) - 75];
    if (row === 14) { if (col === 'K') return LOAN.amount; if (col === 'L') return LOAN.rate; if (col === 'M') return LOAN.years; }
    if (row === 15) { if (col === 'K') return LOAN.cost; if (col === 'L') return LOAN.salvage; if (col === 'M') return LOAN.life; }
    return undefined;
  }

  function rangeValues(a, b) {
    var m1 = /^([A-N])(\d{1,3})$/.exec(a), m2 = /^([A-N])(\d{1,3})$/.exec(b);
    if (!m1 || !m2) throw new Error('نطاق غير صحيح');
    var out = [];
    var c1 = m1[1].charCodeAt(0), c2 = m2[1].charCodeAt(0);
    var r1 = Number(m1[2]), r2 = Number(m2[2]);
    var ca = Math.min(c1, c2), cb = Math.max(c1, c2);
    for (var r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
      for (var c = ca; c <= cb; c++) {
        var v = cell(String.fromCharCode(c) + r);
        if (v !== undefined && v !== null && v !== '') out.push(v);
      }
    }
    out.__box = { c1: ca, r1: Math.min(r1, r2), c2: cb, r2: Math.max(r1, r2) };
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
      var bool = /^(TRUE|FALSE)(?![A-Za-z0-9])/i.exec(s.slice(i));
      if (bool) { out.push({ t: 'bool', v: /^TRUE$/i.test(bool[1]) }); i += bool[0].length; continue; }
      var ref = /^\$?([A-Na-n])\$?(\d{1,3})(?::\$?([A-Na-n])\$?(\d{1,3}))?/.exec(s.slice(i));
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
    if (tok.t === 'bool') return tok.v;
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
      case 'NOW': return todayISO() + ' ' + String(new Date().getHours()).padStart(2, '0') + ':' + String(new Date().getMinutes()).padStart(2, '0');
      case 'ABS': return Math.abs(num(flat([args[0]])[0]));
      case 'ROUND': { var d1 = args.length > 1 ? num(args[1]) : 0; var f1 = Math.pow(10, d1); var v1 = num(flat([args[0]])[0]); return Math.round((v1 + (v1 >= 0 ? 1e-9 : -1e-9)) * f1) / f1; }
      case 'ROUNDUP': { var d2 = args.length > 1 ? num(args[1]) : 0; var f2 = Math.pow(10, d2); var v2 = num(flat([args[0]])[0]); return (v2 >= 0 ? Math.ceil(v2 * f2 - 1e-9) : Math.floor(v2 * f2 + 1e-9)) / f2; }
      case 'ROUNDDOWN': { var d3 = args.length > 1 ? num(args[1]) : 0; var f3 = Math.pow(10, d3); var v3 = num(flat([args[0]])[0]); return (v3 >= 0 ? Math.floor(v3 * f3 + 1e-9) : Math.ceil(v3 * f3 - 1e-9)) / f3; }
      case 'INT': return Math.floor(num(flat([args[0]])[0]));
      case 'TRUNC': { var d4 = args.length > 1 ? num(args[1]) : 0; var f4 = Math.pow(10, d4); var v4 = num(flat([args[0]])[0]); return (v4 >= 0 ? Math.floor(v4 * f4) : Math.ceil(v4 * f4)) / f4; }
      case 'MOD': { var a1 = num(flat([args[0]])[0]), b1 = num(flat([args[1]])[0]); if (!b1) throw new Error('#DIV/0!'); return a1 - b1 * Math.floor(a1 / b1); }
      case 'POWER': return Math.pow(num(flat([args[0]])[0]), num(flat([args[1]])[0]));
      case 'SQRT': { var q1 = num(flat([args[0]])[0]); if (q1 < 0) throw new Error('#NUM!'); return Math.sqrt(q1); }
      case 'PRODUCT': return numbers(args).reduce(function (a, b) { return a * b; }, 1);
      case 'MEDIAN': { var md = numbers(args).slice().sort(function (a, b) { return a - b; }); if (!md.length) return 0; var mh = Math.floor(md.length / 2); return md.length % 2 ? md[mh] : (md[mh - 1] + md[mh]) / 2; }
      case 'LARGE': { var lg = numbers([args[0]]).slice().sort(function (a, b) { return b - a; }); return lg[num(args[1]) - 1]; }
      case 'SMALL': { var sm = numbers([args[0]]).slice().sort(function (a, b) { return a - b; }); return sm[num(args[1]) - 1]; }
      case 'SUMPRODUCT': { var p1 = flat([args[0]]), p2 = flat([args[1]]); var t1 = 0; for (var k1 = 0; k1 < p1.length; k1++) t1 += num(p1[k1]) * num(p2[k1]); return t1; }
      case 'SUBTOTAL': { var code = num(flat([args[0]])[0]) % 100; var vals = numbers([args[1]]); if (code === 1) return vals.reduce(function (a, b) { return a + b; }, 0) / vals.length; if (code === 2) return vals.length; if (code === 4) return Math.max.apply(null, vals); if (code === 5) return Math.min.apply(null, vals); return vals.reduce(function (a, b) { return a + b; }, 0); }
      case 'VLOOKUP': {
        var key = norm(flat([args[0]])[0]);
        var box = args[1] && args[1].__box;
        if (!box) throw new Error('نطاق الجدول غير صحيح');
        var colIdx = num(args[2]);
        for (var rr1 = box.r1; rr1 <= box.r2; rr1++) {
          var first = cell(String.fromCharCode(box.c1) + rr1);
          if (norm(first) === key) return cell(String.fromCharCode(box.c1 + colIdx - 1) + rr1);
        }
        throw new Error('#N/A');
      }
      case 'HLOOKUP': {
        var key2 = norm(flat([args[0]])[0]);
        var box2 = args[1] && args[1].__box;
        if (!box2) throw new Error('نطاق الجدول غير صحيح');
        var rowIdx = num(args[2]);
        for (var cc1 = box2.c1; cc1 <= box2.c2; cc1++) {
          var head = cell(String.fromCharCode(cc1) + box2.r1);
          if (norm(head) === key2) return cell(String.fromCharCode(cc1) + (box2.r1 + rowIdx - 1));
        }
        throw new Error('#N/A');
      }
      case 'MATCH': {
        var key3 = norm(flat([args[0]])[0]);
        var vals3 = flat([args[1]]);
        for (var i3 = 0; i3 < vals3.length; i3++) if (norm(vals3[i3]) === key3) return i3 + 1;
        throw new Error('#N/A');
      }
      case 'INDEX': {
        var vals4 = flat([args[0]]);
        var idx = num(args[1]);
        if (idx < 1 || idx > vals4.length) throw new Error('#REF!');
        return vals4[idx - 1];
      }
      case 'PMT': {
        var rate = num(flat([args[0]])[0]), nper = num(flat([args[1]])[0]), pv = num(flat([args[2]])[0]);
        if (!rate) return -(pv / nper);
        return -(pv * rate) / (1 - Math.pow(1 + rate, -nper));
      }
      case 'SLN': {
        var cost = num(flat([args[0]])[0]), salv = num(flat([args[1]])[0]), life = num(flat([args[2]])[0]);
        return (cost - salv) / life;
      }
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
    { id: 'sum',      prompt: 'اكتب معادلة تجمع كل قيم عمود المبيعات (F4:F15)', cell: 'F17', expect: 539000,  answer: '=SUM(F4:F15)', hint: "SUM بتجمع كل قيم النطاق F4:F15 مرة واحدة." },
    { id: 'average',  prompt: 'اكتب معادلة تحسب متوسط المبيعات', cell: 'F18', expect: 44916.6667, answer: '=AVERAGE(F4:F15)', tol: 0.01, hint: "AVERAGE بتجمع القيم وتقسم على عددها." },
    { id: 'max',      prompt: 'اكتب معادلة ترجع أعلى قيمة في المبيعات', cell: 'F19', expect: 91000, answer: '=MAX(F4:F15)', hint: "MAX بترجع أكبر رقم في النطاق." },
    { id: 'min',      prompt: 'اكتب معادلة ترجع أقل قيمة في المبيعات', cell: 'F20', expect: 9000, answer: '=MIN(F4:F15)', hint: "MIN بترجع أصغر رقم في النطاق." },
    { id: 'count',    prompt: 'اكتب معادلة تعد الخلايا التي فيها مبيعات مسجلة', cell: 'F21', expect: 12, answer: '=COUNT(F4:F15)', hint: "COUNT بتعد الخلايا الرقمية فقط." },
    { id: 'countif',  prompt: 'اكتب معادلة تعد الموظفين في قسم «المبيعات»', cell: 'F22', expect: 6, answer: '=COUNTIF(C4:C15,"المبيعات")', hint: "COUNTIF بتعد الصفوف اللي قسمها «المبيعات»." },
    { id: 'sumif',    prompt: 'اكتب معادلة تجمع مبيعات قسم «المبيعات» فقط', cell: 'F23', expect: 391000, answer: '=SUMIF(C4:C15,"المبيعات",F4:F15)', hint: "SUMIF بتجمع مبيعات الصفوف اللي قسمها «المبيعات» فقط." },
    { id: 'if',       prompt: 'اكتب معادلة: إذا كانت مبيعات الموظف الأول (F4) 50000 أو أكثر اكتب «ممتاز» وإلا «مقبول»', cell: 'I4', expect: 'ممتاز', answer: '=IF(F4>=50000,"ممتاز","مقبول")', hint: 'IF بترجع «ممتاز» لو المبيعات 50000 أو أكثر، و«مقبول» غير كده.',
      verify: [ { overrides: { 4: { sales: 50000 } }, expect: 'ممتاز' }, { overrides: { 4: { sales: 49999 } }, expect: 'مقبول' } ] },
    { id: 'iferror',  prompt: 'اكتب معادلة تقسم F4 على صفر وترجع نص «لا يجوز القسمة على صفر» بدل الخطأ', cell: 'I5', expect: 'لا يجوز القسمة على صفر', answer: '=IFERROR(F4/0,"لا يجوز القسمة على صفر")', hint: "IFERROR بتستبدل رسالة الخطأ بنص واضح." },
    { id: 'len',      prompt: 'اكتب معادلة ترجع عدد حروف اسم الموظف الأول (B4)', cell: 'I6', expect: 13, answer: '=LEN(B4)', hint: "LEN بتعد حروف النص." },
    { id: 'left',     prompt: 'اكتب معادلة ترجع أول ثلاثة حروف من اسم الموظف الأول', cell: 'I7', expect: 'أحم', answer: '=LEFT(B4,3)', hint: "LEFT بتأخذ أول عدد محدد من الحروف." },
    { id: 'trim',     prompt: 'اكتب معادلة تحذف المسافات الزائدة من ملاحظات الموظف الأول (H4)', cell: 'I8', expect: 'ممتاز', answer: '=TRIM(H4)', strict: true, hint: "TRIM بتحذف المسافات الزائدة من الطرفين وبين الكلمات." },
    { id: 'year',     prompt: 'اكتب معادلة ترجع سنة تعيين الموظف الأول (D4)', cell: 'I9', expect: 2019, answer: '=YEAR(D4)', hint: "YEAR بتستخرج السنة من التاريخ." },
    { id: 'today',    prompt: 'اكتب معادلة ترجع تاريخ اليوم بدون وقت', cell: 'I10', expect: todayISO(), answer: '=TODAY()', hint: "TODAY بترجع تاريخ اليوم بدون وقت." },
    { id: 'concat',   prompt: 'اكتب معادلة تدمج اسم الموظف الأول وقسمه وبينهما شرطة', cell: 'I11', expect: 'أحمد محمد علي - المبيعات', answer: '=B4&" - "&C4', hint: "علامة & بتدمج النصوص مع فاصل بينهم." },
    { id: 'and',      prompt: 'اكتب معادلة: إذا كانت مبيعات الموظف الأول أكبر من 40000 وراتبه أقل من 9000 اكتب «نعم» وإلا «لا»', cell: 'I12', expect: 'نعم', answer: '=IF(AND(F4>40000,E4<9000),"نعم","لا")', hint: 'AND بتتحقق من الشرطين مع بعض جوه IF.',
      verify: [ { overrides: { 4: { sales: 40000 } }, expect: 'لا' }, { overrides: { 4: { salary: 9000 } }, expect: 'لا' } ] }
  ];

  var TASKS10 = [
    { id: 'abs', prompt: "اكتب معادلة ترجع القيمة المطلقة لرصيد الموظف الأول (I4)", cell: 'L17', expect: 1200, answer: "=ABS(I4)", hint: "ABS بتحول القيمة السالبة لموجبة." },
    { id: 'round', prompt: "اكتب معادلة تحسب مكافأة الموظف الأول (الراتب E4 × النسبة G4) مقربة لرقم عشري واحد", cell: 'L18', expect: 170, answer: "=ROUND(E4*G4,1)", hint: "ROUND بتقرّب الناتج لعدد عشري محدد." },
    { id: 'roundup', prompt: "اكتب معادلة تقسم راتب الموظف الأول على 3 وتقرّب الناتج لأعلى لعدد صحيح", cell: 'L19', expect: 2834, answer: "=ROUNDUP(E4/3,0)", hint: "ROUNDUP بتقرّب لأعلى دائمًا." },
    { id: 'int', prompt: "اكتب معادلة ترجع الجزء الصحيح من راتب الموظف الأول بعد القسمة على 1000", cell: 'L20', expect: 8, answer: "=INT(E4/1000)", hint: "INT بترجع الجزء الصحيح من الرقم." },
    { id: 'mod', prompt: "اكتب معادلة ترجع باقي قسمة مبيعات الموظف الأول (F4) على 7", cell: 'L21', expect: 1, answer: "=MOD(F4,7)", hint: "MOD بترجع باقي القسمة." },
    { id: 'power', prompt: "اكتب معادلة ترفع راتب الموظف الأول (E4) للأس 2", cell: 'L22', expect: 72250000, answer: "=POWER(E4,2)", hint: "POWER بترفع الرقم لأس معين." },
    { id: 'sqrt', prompt: "اكتب معادلة ترجع الجذر التربيعي لمبيعات الموظف الأول (F4)", cell: 'L23', expect: 248.99799195977465, tol: 0.01, answer: "=SQRT(F4)", hint: "SQRT بترجع الجذر التربيعي." },
    { id: 'median', prompt: "اكتب معادلة ترجع الوسيط لمبيعات كل الموظفين (F4:F15)", cell: 'L24', expect: 44000, answer: "=MEDIAN(F4:F15)", hint: "MEDIAN بترجع القيمة الوسطى بعد الترتيب." },
    { id: 'large', prompt: "اكتب معادلة ترجع ثاني أعلى قيمة في المبيعات", cell: 'L25', expect: 78000, answer: "=LARGE(F4:F15,2)", hint: "LARGE بترجع الرقم بالترتيب من الأكبر." },
    { id: 'small', prompt: "اكتب معادلة ترجع ثالث أقل قيمة في المبيعات", cell: 'L26', expect: 15000, answer: "=SMALL(F4:F15,3)", hint: "SMALL بترجع الرقم بالترتيب من الأصغر." },
    { id: 'subtotal', prompt: "اكتب معادلة تجمع المبيعات باستخدام SUBTOTAL بدالة الجمع (رقم الدالة 9)", cell: 'L27', expect: 539000, answer: "=SUBTOTAL(9,F4:F15)", hint: "SUBTOTAL بالرقم 9 بتجمع زي SUM لكن تتجاهل الصفوف المخفية." },
    { id: 'sumproduct', prompt: "اكتب معادلة تحسب إجمالي حاصل ضرب الرواتب في نسب المكافأة (E4:E15 × G4:G15)", cell: 'L28', expect: 1660.5, answer: "=SUMPRODUCT(E4:E15,G4:G15)", hint: "SUMPRODUCT بتضرب الصفوف في بعضها وتجمع النواتج." },
    { id: 'vlookup', prompt: "اكتب معادلة ترجع نسبة مكافأة قسم الموظف الأول (C4) من جدول الأقسام K4:L7 (العمود الثاني، مطابقة تامة)", cell: 'M17', expect: 0.03, answer: "=VLOOKUP(C4,K4:L7,2,FALSE)", hint: "VLOOKUP بتدور في العمود الأول من الجدول وترجع العمود الثاني." },
    { id: 'hlookup', prompt: "اكتب معادلة ترجع معامل الشهر 3 من الجدول الأفقي K10:N11 (الصف الثاني، مطابقة تامة)", cell: 'M18', expect: 1.1, answer: "=HLOOKUP(3,K10:N11,2,FALSE)", hint: "HLOOKUP بتدور أفقيًا في الصف الأول وترجع الصف الثاني." },
    { id: 'indexmatch', prompt: "اكتب معادلة ترجع نسبة مكافأة قسم «المبيعات» باستخدام INDEX وMATCH على الجدول K4:L7", cell: 'M19', expect: 0.03, answer: "=INDEX(L4:L7,MATCH(\"المبيعات\",K4:K7,0))", hint: "MATCH بتجيب موقع القسم، وINDEX بتجيب القيمة المقابلة ليه." },
    { id: 'pmt', prompt: "اكتب معادلة تحسب القسط الشهري لقرض قيمته K14 بفائدة L14 سنويًا (على 12 شهر) ومدة M14 بالسنوات", cell: 'M20', expect: 2224.444768490176, tol: 0.01, answer: "=PMT(L14/12,M14*12,-K14)", hint: "PMT بتحسب القسط: الفائدة مقسومة على 12 وعدد الشهور × 12." },
    { id: 'sln', prompt: "اكتب معادلة تحسب قسط الإهلاك الثابت السنوي لأصل تكلفته K15 وقيمته المتبقية L15 وعمره M15", cell: 'M21', expect: 9000, answer: "=SLN(K15,L15,M15)", hint: "SLN بتقسم (التكلفة − القيمة المتبقية) على عدد السنوات." }
  ];

  var TASKS7 = [
    { id: 'add', prompt: "اكتب معادلة تجمع راتب الموظف الأول ومبيعاته (E4 + F4)", cell: 'H18', expect: 70500, answer: "=E4+F4", hint: "علامة + بتجمع قيمتين من خليتين." },
    { id: 'sub', prompt: "اكتب معادلة تطرح راتب الموظف الأول من مبيعاته (F4 - E4)", cell: 'H19', expect: 53500, answer: "=F4-E4", hint: "علامة - بتطرح قيمة من قيمة." },
    { id: 'mul', prompt: "اكتب معادلة تحسب راتب الموظف الأول لمدة سنة كاملة (12 شهر)", cell: 'H20', expect: 102000, answer: "=E4*12", hint: "علامة * بتضرب الراتب في عدد الشهور." },
    { id: 'div', prompt: "اكتب معادلة تحسب متوسط مبيعات الموظف الأول الشهري (على 12 شهر)", cell: 'H21', expect: 5166.666666666667, tol: 0.01, answer: "=F4/12", hint: "علامة / بتقسم المبيعات على 12 شهر." },
    { id: 'order', prompt: "اكتب معادلة تحسب متوسط الراتب والمبيعات معًا للموظف الأول (المجموع ÷ 2)", cell: 'H22', expect: 35250, answer: "=(E4+F4)/2", hint: "الأقواس بتخلي الجمع يحصل الأول، وبعدين القسمة." },
    { id: 'cell2', prompt: "اكتب معادلة تجمع راتب الموظف الأول وراتب الموظف الثاني (E4 + E5)", cell: 'H23', expect: 15700, answer: "=E4+E5", hint: "كل خلية ليها مرجع، فبتجمع E4 وE5." },
    { id: 'sumsal', prompt: "اكتب معادلة تجمع رواتب كل الموظفين من E4 إلى E15", cell: 'H24', expect: 91200, answer: "=SUM(E4:E15)", hint: "SUM بتجمع مدى الرواتب كله مرة واحدة." },
    { id: 'sumsales', prompt: "اكتب معادلة تجمع مبيعات كل الموظفين من F4 إلى F15", cell: 'H25', expect: 539000, answer: "=SUM(F4:F15)", hint: "SUM على عمود المبيعات من F4 لـ F15." },
    { id: 'bonus', prompt: "اكتب معادلة تحسب مكافأة الموظف الأول (الراتب × نسبة المكافأة G4)", cell: 'H26', expect: 170, tol: 0.01, answer: "=E4*G4", hint: "الراتب × نسبة المكافأة الموجودة في G4." },
    { id: 'mixed', prompt: "اكتب معادلة تحسب ضعف مبيعات الموظف الأول مضافًا إليه راتبه (F4 × 2 + E4)", cell: 'H27', expect: 132500, answer: "=F4*2+E4", hint: "الضرب بيتنفذ قبل الجمع، فبنضرب F4 في 2 الأول." }
  ];

  var TASKS8 = [
    { id: 'avgsal', prompt: "اكتب معادلة تحسب متوسط رواتب الموظفين", cell: 'J18', expect: 7600, tol: 0.01, answer: "=AVERAGE(E4:E15)", hint: "AVERAGE بتحسب متوسط الرواتب." },
    { id: 'ratio', prompt: "اكتب معادلة تحسب نسبة إجمالي الرواتب إلى إجمالي المبيعات (قسمة مجموعين)", cell: 'J19', expect: 0.1692022263450835, tol: 0.0001, answer: "=SUM(E4:E15)/SUM(F4:F15)", hint: "قسمة مجموعين: مجموع الرواتب ÷ مجموع المبيعات." },
    { id: 'absref', requireRe: '\\$G\\$4', prompt: "اكتب معادلة تحسب مكافأة الموظف الأول بضرب راتبه في نسبة المكافأة الموجودة في G4 مع تثبيت الخلية G4 بمرجع مطلق", cell: 'J20', expect: 170, tol: 0.01, answer: "=E4*$G$4", hint: "علامة $ بتثبت الخلية G4 عند نسخ المعادلة." },
    { id: 'roundpct', prompt: "اكتب معادلة تحسب 5% من مبيعات الموظف الأول مقربة لعدد صحيح", cell: 'J21', expect: 3100, answer: "=ROUND(F4*0.05,0)", hint: "5% من المبيعات، وROUND بتقرّب الناتج لعدد صحيح." },
    { id: 'countsal', prompt: "اكتب معادلة تعد خلايا الرواتب المسجلة", cell: 'J22', expect: 12, answer: "=COUNT(E4:E15)", hint: "COUNT بتعد خلايا الرواتب الرقمية." },
    { id: 'maxsal', prompt: "اكتب معادلة ترجع أعلى راتب", cell: 'J23', expect: 9800, answer: "=MAX(E4:E15)", hint: "MAX بترجع أعلى راتب." },
    { id: 'minsales', prompt: "اكتب معادلة ترجع أقل مبيعات", cell: 'J24', expect: 9000, answer: "=MIN(F4:F15)", hint: "MIN بترجع أقل مبيعات." },
    { id: 'twosum', prompt: "اكتب معادلة تجمع رواتب أول ثلاثة موظفين ومبيعات الموظفين من السابع للتاسع (مجموعين)", cell: 'J25', expect: 132800, answer: "=SUM(E4:E6)+SUM(F7:F9)", hint: "مجموعين في معادلة واحدة بعلامة +." },
    { id: 'diffavg', prompt: "اكتب معادلة تحسب الفرق بين متوسط المبيعات ومتوسط الرواتب", cell: 'J26', expect: 37316.666666666664, tol: 0.01, answer: "=AVERAGE(F4:F15)-AVERAGE(E4:E15)", hint: "الفرق بين متوسط المبيعات ومتوسط الرواتب." },
    { id: 'bonustotal', prompt: "اكتب معادلة تحسب إجمالي المكافآت (مجموع حاصل ضرب كل راتب في نسبته)", cell: 'J27', expect: 1660.5, tol: 0.01, answer: "=SUMPRODUCT(E4:E15,G4:G15)", hint: "SUMPRODUCT بتضرب كل راتب في نسبته وتجمع النواتج." }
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
    }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort().join('|');
  }

  /* تطبيع إجابة نصية: همزات وألف مقصورة وتاء مربوطة وأرقام عربية وعلامات */
  function normText(v) {
    var t = String(v === null || v === undefined ? '' : v).trim().toLowerCase();
    t = t.replace(/[\u064B-\u0652\u0640]/g, '');
    t = t.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
    t = t.replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); });
    t = t.replace(/[()\[\]«»"'`]/g, ' ');
    t = t.replace(/[.,،؛:!?؟]/g, ' ');
    t = t.replace(/\s+/g, ' ').trim();
    return t;
  }

  function check(task, typed) {
    if (task.kind === 'text') {
      var got = normText(typed);
      if (!got) return { ok: false, error: 'اكتب الإجابة أولا' };
      var acc = (task.accept || [task.expect]).map(normText);
      if (acc.indexOf(got) >= 0) return { ok: true, value: String(typed).trim() };
      if (task.acceptContains && acc.some(function (a) { return got.indexOf(a) >= 0; })) {
        return { ok: true, value: String(typed).trim() };
      }
      return { ok: false, error: 'الإجابة مختلفة عن المطلوب' };
    }
    if (task.requireRe) {
      var re = new RegExp(task.requireRe, 'i');
      if (!re.test(String(typed || ''))) return { ok: false, error: 'المطلوب استخدام المرجع المطلق $G$4 في المعادلة' };
    }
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
      '.sim-helper{display:flex;gap:12px;flex-wrap:wrap;margin:0 0 14px;font-size:11.5px}' +
      '.sim-helper>div{flex:1;min-width:170px}' +
      '.sim-helper b{display:block;color:#13315c;margin-bottom:4px;font-size:12px}' +
      '.sim-mini{margin:0}' +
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

  function dataTable(day) {
    var extra = String(day) === '10';
    var cols = [['A', 'م'], ['B', 'الاسم'], ['C', 'القسم'], ['D', 'سنة التعيين'], ['E', 'الراتب'], ['F', 'المبيعات'], ['G', 'النسبة'], ['H', 'ملاحظات']];
    if (extra) cols.push(['I', 'الرصيد'], ['J', 'الفئة']);
    var head = '<tr><th></th>' + cols.slice().reverse().map(function (c) {
      return '<th dir="ltr">' + c[0] + ' ' + c[1] + '</th>';
    }).join('') + '</tr>';
    var body = ROWS.map(function (x) {
      return '<tr><td class="rn">' + x.r + '</td>' + cols.slice().reverse().map(function (c) {
        var v = cell(c[0] + x.r);
        var txt = (typeof v === 'number') ? v.toLocaleString('en-US') : esc(v === undefined ? '' : v);
        var cls = (c[0] === 'B') ? ' class="nm"' : '';
        return '<td' + cls + ' dir="auto">' + txt + '</td>';
      }).join('') + '</tr>';
    }).join('');
    var html = '<table class="sim-tbl"><thead>' + head + '</thead><tbody>' + body + '</tbody></table>';
    if (extra) html += helperTables();
    return html;
  }

  function helperTables() {
    var v = '<table class="sim-tbl sim-mini"><thead><tr><th>K</th><th>L</th></tr></thead><tbody>' +
      [4, 5, 6, 7].map(function (r) {
        return '<tr><td>' + esc(cell('K' + r)) + '</td><td dir="ltr">' + cell('L' + r) + '</td></tr>';
      }).join('') + '</tbody></table>';
    var h = '<table class="sim-tbl sim-mini"><thead><tr><th>K</th><th>L</th><th>M</th><th>N</th></tr></thead><tbody>' +
      '<tr>' + ['K', 'L', 'M', 'N'].map(function (c) { return '<td dir="ltr">' + cell(c + 10) + '</td>'; }).join('') + '</tr>' +
      '<tr>' + ['K', 'L', 'M', 'N'].map(function (c) { return '<td dir="ltr">' + cell(c + 11) + '</td>'; }).join('') + '</tr>' +
      '</tbody></table>';
    var loan = '<table class="sim-tbl sim-mini"><thead><tr><th>K</th><th>L</th><th>M</th></tr></thead><tbody>' +
      '<tr>' + ['K', 'L', 'M'].map(function (c) { return '<td dir="ltr">' + cell(c + 14) + '</td>'; }).join('') + '</tr>' +
      '<tr>' + ['K', 'L', 'M'].map(function (c) { return '<td dir="ltr">' + cell(c + 15) + '</td>'; }).join('') + '</tr>' +
      '</tbody></table>';
    return '<div class="sim-helper"><div><b>جدول الأقسام K4:L7</b>' + v + '</div>' +
      '<div><b>معاملات الشهور K10:N11</b>' + h + '</div>' +
      '<div><b>بيانات القرض K14:M15</b>' + loan + '</div></div>';
  }

  function render(container, day) {
    var tasks = SESSIONS[String(day)] || null;
    if (!tasks || !container) return false;
    styles();
    var solved = {};
    var tries = {};
    var shown = {};

    var box = document.createElement('section');
    box.className = 'sim-wrap';
    box.innerHTML =
      '<div class="sim-head"><h3>محاكاة عملية — اكتب المعادلة بنفسك</h3>' +
      '<span class="sim-score" id="simScore">صحيح ٠ من ' + tasks.length + '</span></div>' +
      dataTable(day) +
      '<ol class="sim-tasks">' + tasks.map(function (t, i) {
        return '<li data-task="' + t.id + '">' +
          '<div class="sim-q">' + (i + 1) + '. ' + esc(t.prompt) +
          '<span class="sim-cell">' + esc(t.cell) + '</span></div>' +
          '<div class="sim-row">' +
          '<input class="sim-in" dir="' + (t.kind === 'text' ? 'auto' : 'ltr') + '" autocomplete="off" spellcheck="false" placeholder="' + (t.kind === 'text' ? 'اكتب الإجابة…' : '=...') + '">' +
          '<button class="btn btn-primary btn-sm sim-go" type="button">تحقق</button>' +
          '</div><div class="sim-fb"></div></li>';
      }).join('') + '</ol>';
    container.appendChild(box);

    function refresh() {
      var n = Object.keys(solved).length;
      var sh = Object.keys(shown).length;
      var el = box.querySelector('#simScore');
      if (el) el.textContent = 'صحيح ' + n + ' من ' + tasks.length + (sh ? ' · حلول ظاهرة: ' + sh : '');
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
        if (tries[id] >= 2) {
          /* بعد محاولتين: الحل الكامل يتكتب في خانة الإجابة نفسها مع سبب مختصر */
          input.classList.remove('bad');
          input.classList.add('ok');
          input.value = task.answer || (task.accept && task.accept[0]) || '';
          input.readOnly = true;
          btn.disabled = true;
          fb.className = 'sim-fb hint';
          fb.textContent = 'الحل: ' + (task.hint || '');
          shown[id] = true;
          refresh();
          return;
        }
        input.classList.add('bad');
        fb.className = 'sim-fb bad';
        fb.textContent = (res.error === 'الناتج مختلف عن المطلوب' ? 'الناتج مختلف عن المطلوب.' : res.error) + ' عندك محاولة تانية.';
      }
      btn.addEventListener('click', run);
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    });
    return true;
  }

  var TASKS15 = [
    { id: 'addr', kind: 'text', cell: 'م1', prompt: 'اكتب العنوان البريدي كامل: اسم المستخدم ahmed.ali والنطاق company.com.eg',
      accept: ['ahmed.ali@company.com.eg'], hint: 'العنوان = اسم المستخدم + @ + النطاق، بدون مسافات.' },
    { id: 'at', kind: 'text', cell: 'م2', prompt: 'اكتب الرمز الذي يفصل اسم المستخدم عن النطاق في العنوان البريدي',
      accept: ['@'], hint: 'الرمز @ هو الفاصل بين اسم المستخدم واسم النطاق.' },
    { id: 'domain', kind: 'text', cell: 'م3', prompt: 'ما اسم الجزء الذي يحدد الجهة التي تستضيف البريد في العنوان؟',
      accept: ['النطاق', 'domain', 'اسم النطاق'], hint: 'الجزء الأخير بعد @ هو النطاق، ومثال المادة company.com.eg.' },
    { id: 'pwd', kind: 'text', cell: 'م4', prompt: 'كلمة المرور القوية يجب أن تكون كم حرفًا على الأقل؟',
      accept: ['12', '12 حرف', 'اثنا عشر'], hint: 'المادة تقول 12 حرفًا أو أكثر بحروف كبيرة وصغيرة وأرقام ورموز.' },
    { id: 'sent', kind: 'text', cell: 'م5', prompt: 'اكتب اسم المجلد الذي تُحفظ فيه الرسائل التي أرسلتها',
      accept: ['المرسل', 'Sent', 'المرسل Sent'], hint: 'المرسل (Sent) فيه الرسائل التي أرسلتها.' },
    { id: 'drafts', kind: 'text', cell: 'م6', prompt: 'اكتب اسم المجلد الذي تُحفظ فيه الرسائل التي لم تُرسل بعد',
      accept: ['المسودات', 'Drafts', 'مسودات'], hint: 'المسودات (Drafts) للرسائل غير المرسلة.' },
    { id: 'bcc', kind: 'text', cell: 'م7', prompt: 'اكتب اسم الخانة التي تضيف مستلمين لا تظهر عناوينهم لبقية المستلمين',
      accept: ['نسخة مخفية', 'Bcc', 'نسخة مخفية Bcc'], hint: 'النسخة المخفية (Bcc) تخفي العناوين عن بقية المستلمين.' },
    { id: 'cc', kind: 'text', cell: 'م8', prompt: 'اكتب اسم الخانة التي تضيف من يحتاج العلم بالمحتوى دون أن يكون هو المستلم الأساسي',
      accept: ['نسخة', 'Cc', 'نسخة Cc'], hint: 'نسخة (Cc) لمن يحتاج العلم بالمحتوى.' },
    { id: 'zip', kind: 'text', cell: 'م9', prompt: 'لو هتبعت عدة ملفات في رسالة واحدة، المادة تقول تجمعهم في إيه؟',
      accept: ['مجلد مضغوط', 'مجلد مضغوط واحد', 'zip'], hint: 'المادة تنصح بجمع الملفات المتعددة في مجلد مضغوط واحد.' },
    { id: 'unknown', kind: 'text', cell: 'م10', prompt: 'وصلتك رسالة من مرسل غير معروف فيها مرفق، ما الإجراء الصحيح؟',
      accept: ['لا أفتح المرفق', 'لا تفتح المرفق', 'لا أفتح المرفقات', 'أحذف الرسالة'],
      acceptContains: true, hint: 'المادة: لا تُفتح مرفقات أو روابط من مرسل غير معروف.' },
    { id: 'replyall', kind: 'text', cell: 'م11', prompt: 'أمر «الرد على الكل» يبعث الرسالة إلى مَن؟',
      accept: ['المرسل وكل المستقبلين', 'المرسل وجميع المستلمين', 'المرسل وكل من في نسخة'],
      hint: 'الرد على الكل يذهب للمرسل وكل من كان في نسخة والمستلمين.' }
  ];

  var TASKS1 = [
    { id: 'ms', kind: 'text', cell: 'م1', prompt: 'ما الشركة التي أنتجت نظام ويندوز؟',
      accept: ['مايكروسوفت', 'Microsoft', 'شركة مايكروسوفت'], hint: 'المادة: ويندوز من إنتاج شركة مايكروسوفت.' },
    { id: 'y1985', kind: 'text', cell: 'م2', prompt: 'في أي عام بدأت مايكروسوفت إنتاج ويندوز؟',
      accept: ['1985', '١٩٨٥'], hint: 'المادة: بدأ الإنتاج عام 1985.' },
    { id: 'last', kind: 'text', cell: 'م3', prompt: 'ما آخر نسخة من ويندوز حسب المادة، وفي أي عام صدرت؟ (اكتب اسم النسخة)',
      accept: ['Windows 10', 'ويندوز 10'], hint: 'المادة: آخر نسخة هي Windows 10 وصدرت عام 2014.' },
    { id: 'gui', kind: 'text', cell: 'م4', prompt: 'ما اختصار واجهة المستخدم الرسومية التي يعتمد عليها ويندوز؟',
      accept: ['GUI', 'Graphical User Interface'], hint: 'واجهة المستخدم الرسومية = GUI.' },
    { id: 'linux', kind: 'text', cell: 'م5', prompt: 'ما نظام التشغيل مفتوح المصدر الذي صدرت أول نسخة منه عام 1991؟',
      accept: ['لينكس', 'Linux'], hint: 'لينكس أول نسخة 1991 ومفتوح المصدر.' },
    { id: 'mac', kind: 'text', cell: 'م6', prompt: 'ما نظام تشغيل شركة أبل الذي صدرت أول نسخة منه عام 1984؟',
      accept: ['ماك', 'Mac OS', 'MacOS'], hint: 'ماك أو إس من إنتاج أبل، أول نسخة 1984.' },
    { id: 'android', kind: 'text', cell: 'م7', prompt: 'ما نظام التشغيل الذي صممته جوجل للشاشات اللمسية وصدر عام 2007؟',
      accept: ['أندرويد', 'اندرويد', 'Android'], hint: 'أندرويد من جوجل، أول نسخة 2007.' },
    { id: 'osjob', kind: 'text', cell: 'م8', prompt: 'ما الوظيفة الرئيسة لنظام التشغيل كما وردت في المادة؟',
      accept: ['تنسيق العمل بين مكونات الحاسوب', 'تنسيق العمل'], acceptContains: true,
      hint: 'المادة: الوظيفة الرئيسة هي تنسيق العمل بين مكونات الحاسوب.' },
    { id: 'desktop', kind: 'text', cell: 'م9', prompt: 'بعد تحميل تطبيق على الجهاز، أين يظهر اختصار أيقونته؟',
      accept: ['سطح المكتب', 'Desktop'], hint: 'اختصار الأيقونة يظهر على سطح المكتب.' },
    { id: 'props', kind: 'text', cell: 'م10', prompt: 'ما الأمر الذي يعرض اسم الملف وامتداده وحجمه وخصائصه الأخرى؟',
      accept: ['خصائص', 'Properties', 'خصائص الملف'], hint: 'أمر «خصائص» يعرض الاسم والامتداد والحجم وغيرها.' }
  ];

  var TASKS2 = [
    { id: 'titlebar', kind: 'text', cell: 'م1', prompt: 'ما اسم الشريط الذي يحتوي على اسم النافذة المفتوحة وأزرار التحكم؟',
      accept: ['شريط العنوان', 'Address bar'], hint: 'المادة: شريط العنوان (Address bar) فيه اسم النافذة وأزرار التحكم.' },
    { id: 'btns', kind: 'text', cell: 'م2', prompt: 'كم عدد أزرار التحكم الرئيسة في النافذة؟',
      accept: ['3', 'ثلاثة', 'ثلاث'], hint: 'المادة: ثلاثة أزرار رئيسة في الجهة اليمنى من شريط العنوان.' },
    { id: 'min', kind: 'text', cell: 'م3', prompt: 'أي زر يستخدم لإخفاء النافذة وإنزالها أيقونة في شريط المهام؟',
      accept: ['إخفاء', 'زر إخفاء النافذة', 'إخفاء النافذة', 'تصغير'], hint: 'زر الإخفاء ينزل النافذة أيقونة في شريط المهام.' },
    { id: 'max', kind: 'text', cell: 'م4', prompt: 'أي زر يستخدم لتكبير أو تصغير النافذة إلى أقصى حد؟',
      accept: ['تكبير', 'تكبير/تصغير', 'تكبير تصغير', 'زر تكبير'], hint: 'زر التكبير/التصغير يوسّع النافذة لأقصى حد أو يرجّعها.' },
    { id: 'close', kind: 'text', cell: 'م5', prompt: 'أي زر يستخدم لإغلاق النافذة؟',
      accept: ['إغلاق', 'زر إغلاق', 'close'], hint: 'زر الإغلاق ينهي النافذة.' },
    { id: 'newwin', kind: 'text', cell: 'م6', prompt: 'ما الأمر الذي يفتح نافذة جديدة لنفس المسار؟',
      accept: ['Open New Window'], hint: 'المادة: الأمر Open New Window يفتح نافذة جديدة لنفس المسار.' },
    { id: 'ps', kind: 'text', cell: 'م7', prompt: 'ما الأمر الذي يفتح نافذة برنامج Windows PowerShell؟',
      accept: ['Open Windows PowerShell', 'PowerShell'], hint: 'الأمر Open Windows PowerShell يفتح نافذة PowerShell.' },
    { id: 'tabs', kind: 'text', cell: 'م8', prompt: 'نافذة خيارات المجلدات تحتوي على كم تبويب رئيسي؟',
      accept: ['3', 'ثلاثة', 'ثلاث'], hint: 'المادة: نافذة الخصائص فيها ثلاثة تبويبات رئيسة.' },
    { id: 'qa', kind: 'text', cell: 'م9', prompt: 'ما اسم قائمة الوصول السريع في ويندوز 10؟',
      accept: ['Quick Access', 'الوصول السريع'], hint: 'الوصول السريع = Quick Access.' },
    { id: 'thispc', kind: 'text', cell: 'م10', prompt: 'ما اسم نافذة الحاسوب في ويندوز 10؟',
      accept: ['This PC', 'هذا الكمبيوتر'], hint: 'نافذة الحاسوب اسمها This PC.' }
  ];

  var TASKS3 = [
    { id: 'first', kind: 'text', cell: 'م1', prompt: 'في أي عام صدرت أول نسخة من برنامج Word؟',
      accept: ['1983', '١٩٨٣'], hint: 'المادة: أول نسخة 1983 ولم تكن رائجة.' },
    { id: 'famous', kind: 'text', cell: 'م2', prompt: 'في أي عام اشتهر برنامج Word؟',
      accept: ['1987', '١٩٨٧'], hint: 'المادة: اشتهر في 1987.' },
    { id: 'last', kind: 'text', cell: 'م3', prompt: 'في أي عام صدرت آخر نسخة من Word حسب المادة؟',
      accept: ['2019', '٢٠١٩'], hint: 'المادة: آخر نسخة 2019.' },
    { id: 'suite', kind: 'text', cell: 'م4', prompt: 'ما اسم بيئة البرامج المكتبية التي يُسوَّق فيها Word؟',
      accept: ['Microsoft Office', 'أوفيس', 'مايكروسوفت أوفيس'], hint: 'وورد جزء من بيئة Microsoft Office.' },
    { id: 'cloud', kind: 'text', cell: 'م5', prompt: 'ما اسم خدمة التخزين السحابي التي يمكن حفظ الملفات الكبيرة عليها؟',
      accept: ['OneDrive', 'ون درايف'], hint: 'المادة: OneDrive للتخزين السحابي.' },
    { id: 'bing', kind: 'text', cell: 'م6', prompt: 'ميزة البحث الذكي في Word تعتمد على محرك بحث أي شركة؟',
      accept: ['Bing', 'بينج'], hint: 'البحث الذكي يعتمد على محرك Bing.' },
    { id: 'pdf', kind: 'text', cell: 'م7', prompt: 'ما صيغة الملفات للقراءة فقط التي يمكن نشر المستند بها؟',
      accept: ['PDF', 'بي دي إف'], hint: 'المادة: النشر كـ PDF أو SPS.' },
    { id: 'allprog', kind: 'text', cell: 'م8', prompt: 'من زر ابدأ، أي قائمة تفتحها للوصول إلى Word؟',
      accept: ['All Programs', 'كل البرامج', 'جميع البرامج'], hint: 'ابدأ ← All Programs ثم تبويب W.' },
    { id: 'search', kind: 'text', cell: 'م9', prompt: 'من شريط المهام، أين تكتب كلمة Word لتشغيل البرنامج؟',
      accept: ['أيقونة البحث', 'البحث', 'مربع البحث', 'شريط البحث'], hint: 'من أيقونة البحث في شريط المهام اكتب Word.' },
    { id: 'dbl', kind: 'text', cell: 'م10', prompt: 'لتشغيل Word من أيقونته على سطح المكتب، بكم نقرة بالزر الأيسر؟',
      accept: ['مرتين', 'نقرتين', '2', 'نقرتين متتاليتين', 'نقرة مزدوجة'], hint: 'المادة: نقرتان متتاليتان بالزر الأيسر.' }
  ];

  var TASKS4 = [
    { id: 'w-tab', kind: 'text', cell: 'م1', prompt: 'ما اسم التبويب في Word الذي يضم أوامر تنسيق النصوص الأساسية؟',
      accept: ['الصفحة الرئيسة', 'الصفحة الرئيسية', 'Home'], hint: 'المادة: تبويب الصفحة الرئيسة Home يضم أوامر التنسيق الأساسية.' },
    { id: 'w-groups', kind: 'text', cell: 'م2', prompt: 'كم مجموعة رئيسة يحتوي عليها تبويب الصفحة الرئيسة في Word؟',
      accept: ['5', 'خمسة', 'خمس'], hint: 'المادة: يحتوي على خمس مجموعات رئيسة.' },
    { id: 'w-painter', kind: 'text', cell: 'م3', prompt: 'أي أمر ينسخ تنسيق نص وينقله إلى نص آخر؟',
      accept: ['Format Painter', 'ناسخ التنسيق', 'نسخ التنسيق'], hint: 'Format Painter ينسخ التنسيق وينقله إلى نص آخر.' },
    { id: 'w-cut', kind: 'text', cell: 'م4', prompt: 'ما الأمر الذي يقص النص أو الكائن المحدد؟',
      accept: ['Cut', 'قص'], hint: 'Cut يقص المحدد، وCopy ينسخه.' },
    { id: 'w-paste', kind: 'text', cell: 'م5', prompt: 'ما الأمر الذي يلصق ما تم قصه أو نسخه سابقًا؟',
      accept: ['Paste', 'لصق'], hint: 'Paste يلصق ما تم قصه أو نسخه.' },
    { id: 'w-font', kind: 'text', cell: 'م6', prompt: 'ما اسم المجموعة التي تتحكم بنوع الخط وحجمه ولونه؟',
      accept: ['خط', 'Font', 'مجموعة خط'], hint: 'مجموعة خط Font.' },
    { id: 'w-case', kind: 'text', cell: 'م7', prompt: 'ما الأمر الذي يحدد حالة الأحرف الإنجليزية كبيرة أو صغيرة؟',
      accept: ['Change Case', 'حالة الأحرف', 'تغيير حالة الأحرف'], hint: 'المادة: تحديد حالة الأحرف Capital أو Small.' },
    { id: 'w-clear', kind: 'text', cell: 'م8', prompt: 'ما الأمر الذي يمسح تنسيق النص المحدد؟',
      accept: ['Clear Formatting', 'مسح التنسيق'], hint: 'مسح التنسيق Clear Formatting.' },
    { id: 'w-para', kind: 'text', cell: 'م9', prompt: 'ما اسم المجموعة التي تنسق الفقرات من محاذاة ومسافات؟',
      accept: ['فقرة', 'Paragraph', 'مجموعة فقرة'], hint: 'مجموعة فقرة Paragraph.' },
    { id: 'w-size', kind: 'text', cell: 'م10', prompt: 'أي أمر يتحكم بتصغير وتكبير النص المحدد في كل ضغطة؟',
      accept: ['تكبير الخط', 'تصغير الخط', 'زيادة حجم الخط', 'إنقاص حجم الخط', 'Increase Font Size', 'Decrease Font Size'],
      acceptContains: true, hint: 'أمرا تكبير وتصغير الخط يغيران الحجم في كل ضغطة.' }
  ];

  var TASKS5 = [
    { id: 'd-tab', kind: 'text', cell: 'م1', prompt: 'ما اسم التبويب في Word الذي يتحكم في خصائص المستند كاملًا؟',
      accept: ['تصميم', 'Design', 'تبويب تصميم'], hint: 'تبويب تصميم Design.' },
    { id: 'd-groups', kind: 'text', cell: 'م2', prompt: 'كم مجموعة رئيسة يحتوي عليها تبويب تصميم؟',
      accept: ['2', 'اثنتان', 'مجموعتين'], hint: 'المادة: مجموعتان رئيسيتان.' },
    { id: 'd-themes', kind: 'text', cell: 'م3', prompt: 'ما الأمر الذي يدرج قالبًا جاهزًا يغير نوع الخط وحجمه ولونه ولون الكائنات؟',
      accept: ['Themes', 'القوالب', 'الثيمات'], hint: 'Themes يدرج قالبًا جاهزًا يغير الخط والألوان.' },
    { id: 'd-title', kind: 'text', cell: 'م4', prompt: 'ما الأمر الذي يحتوي قوالب جاهزة تتحكم بخصائص العناوين الرئيسة والفرعية والمتن؟',
      accept: ['Title', 'عنوان'], hint: 'أمر عنوان Title.' },
    { id: 'd-colors', kind: 'text', cell: 'م5', prompt: 'ما الأمر الذي يتحكم بألوان النصوص والكائنات في المستند؟',
      accept: ['Colors', 'ألوان'], hint: 'أمر ألوان Colors.' },
    { id: 'd-fonts', kind: 'text', cell: 'م6', prompt: 'ما الأمر الذي يتحكم بخطوط المستند؟',
      accept: ['Fonts', 'خطوط'], hint: 'أمر خطوط Fonts.' },
    { id: 'd-group', kind: 'text', cell: 'م7', prompt: 'ما اسم المجموعة التي تتحكم بخصائص المستند بصفحاته كافة؟',
      accept: ['تنسيق مستند', 'Document Format'], hint: 'مجموعة تنسيق المستند Document Format.' }
  ];

  var TASKS6 = [
    { id: 'k-fn', kind: 'text', cell: 'م1', prompt: 'كم عدد مفاتيح الوظائف في لوحة المفاتيح؟',
      accept: ['12', 'اثنا عشر', 'إثنا عشر'], hint: 'اثنا عشر مفتاحًا من F1 إلى F12.' },
    { id: 'k-range', kind: 'text', cell: 'م2', prompt: 'من أي مفتاح إلى أي مفتاح تمتد مفاتيح الوظائف؟',
      accept: ['F1 إلى F12', 'F1-F12', 'من F1 إلى F12'], hint: 'من F1 إلى F12.' },
    { id: 'k-num', kind: 'text', cell: 'م3', prompt: 'ما المفتاح الذي يشغل أو يقفل لوحة الأرقام الجانبية؟',
      accept: ['Num Lock', 'NumLock', 'نم لوك'], hint: 'Num Lock يشغل اللوحة الرقمية ويقفلها.' },
    { id: 'k-cursor', kind: 'text', cell: 'م4', prompt: 'كم عدد مفاتيح تحريك المؤشر؟',
      accept: ['4', 'أربعة'], hint: 'أربعة مفاتيح في الاتجاهات الأربعة.' },
    { id: 'k-home', kind: 'text', cell: 'م5', prompt: 'ما المفتاح الذي ينقل المؤشر إلى بداية السطر؟',
      accept: ['Home', 'هوم'], hint: 'Home بداية السطر، وEnd نهايته.' },
    { id: 'k-end', kind: 'text', cell: 'م6', prompt: 'ما المفتاح الذي ينقل المؤشر إلى نهاية السطر؟',
      accept: ['End', 'إند'], hint: 'End نهاية السطر.' },
    { id: 'k-pu', kind: 'text', cell: 'م7', prompt: 'ما المفتاح الذي ينقل إلى بداية الصفحة؟',
      accept: ['Page Up', 'PageUp', 'بيدج أب'], hint: 'Page Up لبداية الصفحة.' },
    { id: 'k-pd', kind: 'text', cell: 'م8', prompt: 'ما المفتاح الذي ينقل إلى نهاية الصفحة؟',
      accept: ['Page Down', 'PageDown', 'بيدج داون'], hint: 'Page Down لنهاية الصفحة.' },
    { id: 'k-ops', kind: 'text', cell: 'م9', prompt: 'ما العمليات الحسابية الأساسية الموجودة في اللوحة الرقمية؟',
      accept: ['+ - * /', 'الجمع والطرح والضرب والقسمة', 'جمع وطرح وضرب وقسمة'],
      acceptContains: true, hint: 'الجمع والطرح والضرب والقسمة.' },
    { id: 'k-digits', kind: 'text', cell: 'م10', prompt: 'ما الأرقام التي يحتوي عليها صف الأرقام في لوحة المفاتيح؟',
      accept: ['0-9', 'من 0 إلى 9', '0 إلى 9'], hint: 'الأرقام من 0 إلى 9.' }
  ];

  var TASKS11 = [
    { id: 'p-what', kind: 'text', cell: 'م1', prompt: 'برنامج PowerPoint مخصص لإنشاء وعرض ماذا؟',
      accept: ['شرائح', 'الشرائح', 'Slides'], hint: 'PowerPoint لإنشاء وعرض الشرائح Slides.' },
    { id: 'p-mix', kind: 'text', cell: 'م2', prompt: 'ما العناصر التي يمكن الجمع بينها في عرض PowerPoint؟',
      accept: ['النصوص والصور والصوت والفيديو', 'نصوص وصور وصوت وفيديو'],
      acceptContains: true, hint: 'نصوص وصور وصوت وفيديو.' },
    { id: 'p-show', kind: 'text', cell: 'م3', prompt: 'عرض الشرائح يكون متعاقبًا حركيًا أو ماذا؟',
      accept: ['تلقائي', 'تلقائيا', 'Automatic'], hint: 'حركي Animation أو تلقائي Automatic.' },
    { id: 'p-web', kind: 'text', cell: 'م4', prompt: 'من مميزات البرنامج إمكانية نشر العرض التقديمي على شكل ماذا؟',
      accept: ['صفحة ويب', 'صفحه ويب'], hint: 'يمكن نشره على شكل صفحة ويب.' },
    { id: 'p-start', kind: 'text', cell: 'م5', prompt: 'ما أول خطوة لتشغيل PowerPoint؟',
      accept: ['انقر فوق الزر ابدأ', 'الزر ابدأ', 'Start', 'ابدأ'],
      acceptContains: true, hint: 'الطريقة الأولى تبدأ بالنقر على زر ابدأ Start.' },
    { id: 'p-prog', kind: 'text', cell: 'م6', prompt: 'بعد قائمة All Programs نختار أي أمر لتشغيل البرنامج؟',
      accept: ['MS PowerPoint', 'PowerPoint', 'بوربوينت'], hint: 'All Programs ثم MS PowerPoint.' },
    { id: 'p-draw', kind: 'text', cell: 'م7', prompt: 'هل يمكن رسم خطوط ومربعات وأشكال أخرى على الشرائح؟',
      accept: ['نعم', 'Yes'], hint: 'من مميزات البرنامج رسم الخطوط والمربعات والأشكال.' },
    { id: 'p-word', kind: 'text', cell: 'م8', prompt: 'هل يمكن إضافة نصوص من برنامج Word إلى الشرائح؟',
      accept: ['نعم', 'Yes'], hint: 'يمكن إضافة نصوص من برامج أخرى مثل Word.' }
  ];

  var TASKS12 = [
    { id: 'h-groups', kind: 'text', cell: 'م1', prompt: 'كم مجموعة رئيسة يحتوي عليها تبويب الصفحة الرئيسة في PowerPoint؟',
      accept: ['6', 'ستة', 'ست'], hint: 'المادة: ست مجاميع رئيسة.' },
    { id: 'h-new', kind: 'text', cell: 'م2', prompt: 'ما الأمر الذي يضيف شريحة جديدة إلى العرض؟',
      accept: ['New Slide', 'شريحة جديدة'], hint: 'New Slide يضيف شريحة جديدة.' },
    { id: 'h-layout', kind: 'text', cell: 'م3', prompt: 'ما الأمر الذي يغير تخطيط شريحة معينة؟',
      accept: ['Layout', 'التخطيط'], hint: 'Layout يغير تخطيط الشريحة.' },
    { id: 'h-clip', kind: 'text', cell: 'م4', prompt: 'ما أوامر الحافظة في تبويب الصفحة الرئيسة؟',
      accept: ['قص ونسخ ولصق', 'Cut Copy Paste', 'قص، نسخ، لصق'],
      acceptContains: true, hint: 'قص Cut ونسخ Copy ولصق Paste.' },
    { id: 'h-painter', kind: 'text', cell: 'م5', prompt: 'ما وظيفة Format Painter في PowerPoint؟',
      accept: ['نسخ التنسيق', 'نسخ تنسيق نص محدد ونقله إلى نص آخر'],
      acceptContains: true, hint: 'ينسخ تنسيق نص وينقله إلى نص آخر.' },
    { id: 'h-insert', kind: 'text', cell: 'م6', prompt: 'يضم تبويب الصفحة الرئيسة أوامر تنسيق النصوص وإدراج ماذا؟',
      accept: ['الشرائح والأشكال التلقائية', 'الشرائح والأشكال', 'شرائح وأشكال'],
      acceptContains: true, hint: 'تنسيق النصوص وإدراج الشرائح والأشكال التلقائية.' }
  ];

  var TASKS13 = [
    { id: 'i-tab', kind: 'text', cell: 'م1', prompt: 'ما اسم التبويب الذي يستخدم لإدراج الكائنات في العرض؟',
      accept: ['إدراج', 'Insert', 'تبويب إدراج'], hint: 'تبويب إدراج Insert.' },
    { id: 'i-table', kind: 'text', cell: 'م2', prompt: 'لإضافة جدول نبدأ من تبويب إدراج ثم نختار الأمر ماذا؟',
      accept: ['جدول', 'Table'], hint: 'إدراج ثم جدول Table.' },
    { id: 'i-fields', kind: 'text', cell: 'م3', prompt: 'في نافذة إدراج جدول، ما الحقلان المطلوب تحديدهما؟',
      accept: ['عدد الأعمدة وعدد الأسطر', 'عدد الأعمدة والأسطر', 'الأعمدة والأسطر'],
      acceptContains: true, hint: 'عدد الأعمدة Number of Columns وعدد الأسطر Number of Rows.' },
    { id: 'i-ok', kind: 'text', cell: 'م4', prompt: 'بعد تحديد الأعمدة والأسطر نضغط أي زر؟',
      accept: ['موافق', 'OK'], hint: 'زر موافق OK.' },
    { id: 'i-pic', kind: 'text', cell: 'م5', prompt: 'لإدراج صورة نختار من قائمة إدراج الأمر ماذا؟',
      accept: ['صورة', 'Picture'], hint: 'إدراج ثم صورة Picture.' },
    { id: 'i-open', kind: 'text', cell: 'م6', prompt: 'بعد تحديد مكان الصورة واسمها نضغط أي زر؟',
      accept: ['فتح', 'Open'], hint: 'زر فتح Open.' }
  ];

  var TASKS14 = [
    { id: 't-what', kind: 'text', cell: 'م1', prompt: 'ما المقصود بالانتقال بين الشرائح؟',
      accept: ['الحركة البصرية عند الانتقال من شريحة إلى أخرى', 'الحركة البصرية'],
      acceptContains: true, hint: 'الحركة البصرية عند الانتقال من شريحة إلى أخرى.' },
    { id: 't-preview', kind: 'text', cell: 'م2', prompt: 'ما وظيفة مجموعة Preview؟',
      accept: ['استعراض حركة انتقال الشريحة', 'استعراض الانتقال', 'معاينة'],
      acceptContains: true, hint: 'استعراض حركة الانتقال قبل الانتقال إلى شريحة أخرى.' },
    { id: 't-group', kind: 'text', cell: 'م3', prompt: 'ما اسم المجموعة التي نختار منها أحد الانتقالات لتطبيقها على الشريحة المحددة؟',
      accept: ['Transition to This Slide', 'الانتقال إلى هذه الشريحة'], hint: 'Transition to This Slide.' },
    { id: 't-effect', kind: 'text', cell: 'م4', prompt: 'ما وظيفة Effect Options؟',
      accept: ['اختيار تأثير للانتقالة المختارة', 'خيارات التأثير', 'تأثيرات الانتقال'],
      acceptContains: true, hint: 'اختيار أحد التأثيرات للانتقالة المختارة.' },
    { id: 't-sound', kind: 'text', cell: 'م5', prompt: 'أي أمر يضيف صوتًا عند الانتقال من شريحة إلى أخرى؟',
      accept: ['صوت', 'Sound'], hint: 'قائمة صوت Sound.' },
    { id: 't-duration', kind: 'text', cell: 'م6', prompt: 'أي أمر يتحكم بزمن عرض الشريحة؟',
      accept: ['Duration', 'المدة', 'زمن العرض'], hint: 'Duration يحدد زمن العرض.' },
    { id: 't-all', kind: 'text', cell: 'م7', prompt: 'أي أمر يطبق تأثير الانتقال الحالي على كافة الشرائح؟',
      accept: ['Apply To All', 'تطبيق على الكل'], hint: 'Apply To All.' },
    { id: 't-click', kind: 'text', cell: 'م8', prompt: 'أي خيار يجعل الانتقال يدويًا بالضغط على الفأرة؟',
      accept: ['On Mouse Click', 'النقر بالفأرة', 'نقرة الفأرة'], hint: 'On Mouse Click للانتقال اليدوي.' },
    { id: 't-after', kind: 'text', cell: 'م9', prompt: 'أي خيار يجعل الانتقال تلقائيًا بعد وقت محدد؟',
      accept: ['After', 'بعد'], hint: 'خيار After يحدد الوقت للانتقال التلقائي.' }
  ];

  var SESSIONS = { '1': TASKS1, '2': TASKS2, '3': TASKS3, '4': TASKS4, '5': TASKS5, '6': TASKS6, '7': TASKS7, '8': TASKS8, '9': TASKS9, '10': TASKS10, '11': TASKS11, '12': TASKS12, '13': TASKS13, '14': TASKS14, '15': TASKS15 };

  root.QZ_SIM = {
    rows: ROWS, tasks: TASKS9, evaluate: evaluate, check: check, norm: norm,
    bySession: function (day) { return SESSIONS[String(day)] || null; },
    getCell: function (ref) { return cell(ref); },
    render: render
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.QZ_SIM;
})(typeof window !== 'undefined' ? window : globalThis);
