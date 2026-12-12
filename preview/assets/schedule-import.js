/* كويزورا — استيراد جدول الجلسات من ملف إكسل أو CSV
   قراءة الملف داخل المتصفح بلا مكتبات خارجية، بلا إنترنت، وبلا أي خدمة مدفوعة.
   لا يُعدّل هذا الملف أي جلسة موجودة ولا يحذف شيئا: الإضافة فقط. */
(function () {
  'use strict';

  var HEAD = ['اليوم', 'التاريخ', 'المادة', 'المدرب', 'المدة'];
  var MATERIALS = ['Windows', 'Word', 'Excel', 'PowerPoint', 'E-Mail'];
  var WD = ['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'];
  var CODE_ALPHABET = 'ACDEFGHJKLMNPQRSTUVWXYZ23456789';
  var CODE_LEN = 6;

  /* ---------- أدوات نص ---------- */
  function norm(s) {
    if (s === null || s === undefined) return '';
    s = String(s);
    s = s.replace(/[\u0640\u064B-\u0652\u0670\u200e\u200f\u202a-\u202c]/g, '');
    s = s.replace(/\u0623|\u0625|\u0622/g, '\u0627');
    s = s.replace(/\u0649/g, '\u064a');
    s = s.replace(/\u0629/g, '\u0647');
    return s.replace(/\s+/g, ' ').trim();
  }
  function key(s) { return norm(s).toLowerCase(); }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- ZIP + XLSX ---------- */
  function u16(dv, o) { return dv.getUint16(o, true); }
  function u32(dv, o) { return dv.getUint32(o, true); }

  function zipEntries(buf) {
    var dv = new DataView(buf);
    var eocd = -1;
    for (var i = buf.byteLength - 22; i >= 0 && i > buf.byteLength - 65558; i--) {
      if (u32(dv, i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('الملف ليس ملف إكسل صالحا (ZIP)');
    var count = u16(dv, eocd + 10);
    var off = u32(dv, eocd + 16);
    var out = {};
    for (var n = 0; n < count; n++) {
      if (u32(dv, off) !== 0x02014b50) break;
      var method = u16(dv, off + 10);
      var csize = u32(dv, off + 20);
      var nameLen = u16(dv, off + 28);
      var extraLen = u16(dv, off + 30);
      var commentLen = u16(dv, off + 32);
      var local = u32(dv, off + 42);
      var name = new TextDecoder('utf-8').decode(new Uint8Array(buf, off + 46, nameLen));
      out[name] = { method: method, csize: csize, local: local };
      off += 46 + nameLen + extraLen + commentLen;
    }
    return out;
  }

  function entryBytes(buf, e) {
    var dv = new DataView(buf);
    if (u32(dv, e.local) !== 0x04034b50) throw new Error('ملف إكسل غير صالح');
    var nameLen = u16(dv, e.local + 26);
    var extraLen = u16(dv, e.local + 28);
    var start = e.local + 30 + nameLen + extraLen;
    return new Uint8Array(buf, start, e.csize);
  }

  function inflateRaw(bytes) {
    if (typeof DecompressionStream === 'undefined') {
      return Promise.reject(new Error('المتصفح لا يدعم فك ضغط ملفات إكسل. افتح الصفحة في كروم أو سفاري حديث، أو صدّر الملف CSV.'));
    }
    var ds = new DecompressionStream('deflate-raw');
    var stream = new Blob([bytes]).stream().pipeThrough(ds);
    return new Response(stream).arrayBuffer().then(function (ab) { return new Uint8Array(ab); });
  }

  function readEntry(buf, entries, name) {
    var e = entries[name];
    if (!e) return Promise.resolve(null);
    var raw = entryBytes(buf, e);
    if (e.method === 0) return Promise.resolve(raw);
    if (e.method === 8) return inflateRaw(raw);
    return Promise.reject(new Error('ضغط غير مدعوم داخل الملف'));
  }

  function decode(u8) { return new TextDecoder('utf-8').decode(u8); }

  function sharedStrings(xml) {
    var out = [];
    if (!xml) return out;
    var siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/g, m;
    while ((m = siRe.exec(xml))) {
      var t = '', tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g, tm;
      while ((tm = tRe.exec(m[1]))) t += unescapeXml(tm[1]);
      out.push(t);
    }
    return out;
  }

  function unescapeXml(s) {
    return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (_, d) { return String.fromCharCode(+d); })
      .replace(/&amp;/g, '&');
  }

  function colIndex(ref) {
    var letters = (ref || '').replace(/[^A-Z]/g, '');
    var n = 0;
    for (var i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
    return n - 1;
  }

  function sheetRows(xml, shared) {
    var rows = [];
    var rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/g, rm;
    while ((rm = rowRe.exec(xml))) {
      var cells = [];
      var cRe = /<c\b([^>]*)\/>|<c\b([^>]*)>([\s\S]*?)<\/c>/g, cm;
      while ((cm = cRe.exec(rm[1]))) {
        var attrs = cm[1] || cm[2] || '';
        var body = cm[3] || '';
        var refM = /r="([A-Z]+)\d+"/.exec(attrs);
        var idx = refM ? colIndex(refM[1]) : cells.length;
        var typeM = /\bt="([^"]+)"/.exec(attrs);
        var type = typeM ? typeM[1] : 'n';
        var val = '';
        if (type === 'inlineStr') {
          var tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g, tm2;
          while ((tm2 = tRe.exec(body))) val += unescapeXml(tm2[1]);
        } else {
          var vM = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(body);
          var raw = vM ? unescapeXml(vM[1]) : '';
          if (type === 's') val = shared[+raw] !== undefined ? shared[+raw] : '';
          else if (type === 'str') val = raw;
          else if (type === 'b') val = raw === '1' ? 'TRUE' : 'FALSE';
          else val = raw;
        }
        cells[idx] = val;
      }
      for (var i = 0; i < cells.length; i++) if (cells[i] === undefined) cells[i] = '';
      rows.push(cells);
    }
    return rows;
  }

  function parseXlsx(buf) {
    var entries = zipEntries(buf);
    var sheetName = null, i;
    for (i = 1; i <= 9; i++) {
      if (entries['xl/worksheets/sheet' + i + '.xml']) { sheetName = 'xl/worksheets/sheet' + i + '.xml'; break; }
    }
    if (!sheetName) {
      for (var k in entries) {
        if (/^xl\/worksheets\/sheet\d+\.xml$/.test(k)) { sheetName = k; break; }
      }
    }
    if (!sheetName) return Promise.reject(new Error('لا توجد ورقة عمل داخل الملف'));
    return Promise.all([
      readEntry(buf, entries, sheetName),
      readEntry(buf, entries, 'xl/sharedStrings.xml')
    ]).then(function (res) {
      var shared = sharedStrings(res[1] ? decode(res[1]) : '');
      return sheetRows(decode(res[0]), shared);
    });
  }

  /* ---------- CSV ---------- */
  function parseCsv(text) {
    text = text.replace(/^\ufeff/, '');
    var firstLine = text.split(/\r?\n/)[0] || '';
    var delim = ',';
    if (firstLine.indexOf(';') > -1 && firstLine.indexOf(',') === -1) delim = ';';
    else if (firstLine.indexOf('\t') > -1 && firstLine.indexOf(',') === -1) delim = '\t';
    var rows = [], row = [], field = '', inQ = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inQ) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else inQ = false;
        } else field += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === delim) { row.push(field); field = ''; }
      else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
      else if (ch === '\r') { /* skip */ }
      else field += ch;
    }
    if (field.length || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  /* ---------- التاريخ والمدة ---------- */
  function excelSerialToISO(n) {
    var ms = Math.round((n - 25569) * 86400 * 1000);
    var d = new Date(ms);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }

  function strictISO(y, m, d) {
    var date = new Date(Date.UTC(+y, +m - 1, +d));
    if (date.getUTCFullYear() !== +y || date.getUTCMonth() + 1 !== +m || date.getUTCDate() !== +d) return null;
    return y + '-' + pad2(+m) + '-' + pad2(+d);
  }

  function toISO(v) {
    if (v === null || v === undefined) return null;
    var s = String(v).trim();
    if (!s) return null;
    if (/^\d+(\.\d+)?$/.test(s)) {
      var n = parseFloat(s);
      if (n > 20000 && n < 80000) return excelSerialToISO(n);
      return null;
    }
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
    if (m) return strictISO(m[1], m[2], m[3]);
    m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(s);
    if (m) return strictISO(m[3], m[2], m[1]);
    m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2})$/.exec(s);
    if (m) return strictISO('20' + m[3], m[2], m[1]);
    var d = new Date(s);
    if (!isNaN(d.getTime())) return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    return null;
  }

  function weekdayOf(iso) {
    var p = iso.split('-');
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    var wd = d.getUTCDay(); // 0 = الأحد
    return WD[(wd + 6) % 7]; // WD[0] = الاثنين
  }

  function toMinutes(v) {
    var s = String(v === null || v === undefined ? '' : v).trim();
    if (!s) return null;
    var range = /(\d{1,2}):(\d{2})\s*(?:-|–|—|to|الى|إلى)\s*(\d{1,2}):(\d{2})/.exec(s);
    if (range) {
      if (+range[1] > 23 || +range[3] > 23 || +range[2] > 59 || +range[4] > 59) return null;
      var a = (+range[1]) * 60 + (+range[2]);
      var b = (+range[3]) * 60 + (+range[4]);
      var start = pad2(+range[1]) + ':' + pad2(+range[2]);
      var end = pad2(+range[3]) + ':' + pad2(+range[4]);
      return { minutes: (b - a + 1440) % 1440, start: start, end: end };
    }
    var hhmm = /^(\d{1,2}):(\d{2})$/.exec(s);
    if (hhmm) {
      if (+hhmm[2] > 59) return null;
      var mins = (+hhmm[1]) * 60 + (+hhmm[2]);
      if (mins > 0 && mins <= 600) return { minutes: mins, start: null, end: null };
      return null;
    }
    var num = /^(\d{1,3})\s*(?:دقيقة|دقائق|د|min|m)?$/.exec(s);
    if (num) {
      var n = +num[1];
      if (n > 0 && n <= 600) return { minutes: n, start: null, end: null };
    }
    return null;
  }

  /* ---------- التحقق ---------- */
  function headerMap(headerRow) {
    var map = {};
    for (var i = 0; i < headerRow.length; i++) {
      var h = key(headerRow[i]);
      if (!h) continue;
      if (h === key('اليوم')) map.day = i;
      else if (h === key('التاريخ')) map.date = i;
      else if (h === key('المادة')) map.material = i;
      else if (h === key('المدرب') || h === key('المحاضر')) map.instructor = i;
      else if (h === key('المدة')) map.duration = i;
    }
    return map;
  }

  function validate(rows, opts) {
    opts = opts || {};
    var existing = opts.existing || [];
    var group = opts.group || '';
    var out = { items: [], missing: [], counts: { new: 0, exists: 0, dup: 0, error: 0 } };
    if (!rows || !rows.length) { out.missing = HEAD.slice(); return out; }

    var hi = -1, map = null;
    for (var r = 0; r < Math.min(rows.length, 10); r++) {
      var m = headerMap(rows[r]);
      if (m.day !== undefined && m.date !== undefined && m.material !== undefined) { hi = r; map = m; break; }
    }
    if (!map) { out.missing = HEAD.slice(); return out; }
    ['day', 'date', 'material', 'instructor', 'duration'].forEach(function (k) {
      if (map[k] === undefined) out.missing.push(HEAD[['day', 'date', 'material', 'instructor', 'duration'].indexOf(k)]);
    });
    if (out.missing.length) return out;

    var seen = {};
    existing.forEach(function (e) {
      var k = (e.date || '') + '|' + key(e.material || '');
      seen[k] = true;
    });
    var fileSeen = {};

    for (var i = hi + 1; i < rows.length; i++) {
      var row = rows[i] || [];
      var rawDay = row[map.day], rawDate = row[map.date], rawMat = row[map.material];
      var rawInstr = row[map.instructor], rawDur = row[map.duration];
      var empty = [rawDay, rawDate, rawMat, rawInstr, rawDur].every(function (v) { return !String(v === undefined || v === null ? '' : v).trim(); });
      if (empty) continue;

      var item = {
        line: i + 1, day: norm(rawDay), date: toISO(rawDate), material: norm(rawMat),
        instructor: norm(rawInstr), duration: toMinutes(rawDur), status: 'new', reason: ''
      };
      if (!item.date) { item.status = 'error'; item.reason = 'التاريخ غير صالح'; }
      else if (!item.material) { item.status = 'error'; item.reason = 'المادة فارغة'; }
      else {
        var matHit = MATERIALS.filter(function (x) { return key(x) === key(item.material); })[0];
        if (!matHit) { item.status = 'error'; item.reason = 'المادة غير معروفة'; }
        else item.material = matHit;
      }
      if (item.status !== 'error') {
        if (!item.instructor) { item.status = 'error'; item.reason = 'المدرب فارغ'; }
        else if (!item.duration || !item.duration.minutes) { item.status = 'error'; item.reason = 'المدة غير صالحة'; }
        else if (!item.day) { item.status = 'error'; item.reason = 'اليوم مطلوب'; }
        else if (key(item.day) !== key(weekdayOf(item.date))) {
          item.status = 'error';
          item.reason = 'اليوم لا يطابق التاريخ (' + weekdayOf(item.date) + ')';
        }
      }
      if (item.date) item.day = weekdayOf(item.date);
      if (item.status === 'new') {
        var k = item.date + '|' + key(item.material);
        if (seen[k]) { item.status = 'exists'; item.reason = 'موجودة بالفعل — لن تُمس'; }
        else if (fileSeen[k]) { item.status = 'dup'; item.reason = 'مكررة داخل الملف'; }
        else { fileSeen[k] = true; }
      }
      out.items.push(item);
      out.counts[item.status]++;
    }
    return out;
  }

  /* ---------- الأكواد ---------- */
  function makeCode(taken) {
    taken = taken || {};
    for (var tries = 0; tries < 500; tries++) {
      var s = '';
      for (var i = 0; i < CODE_LEN; i++) {
        s += CODE_ALPHABET.charAt(Math.floor(Math.random() * CODE_ALPHABET.length));
      }
      if (!taken[s]) return s;
    }
    throw new Error('تعذر توليد كود فريد');
  }

  /* ---------- التخزين المحلي (نسخة المعاينة) ---------- */
  var LS_KEY = 'quizora-import-v1';

  function localAdapter(group) {
    function load() {
      try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch (e) { return {}; }
    }
    function save(o) { try { localStorage.setItem(LS_KEY, JSON.stringify(o)); } catch (e) {} }
    return {
      list: function () {
        var all = load();
        return Promise.resolve((all[group] || []).slice());
      },
      insert: function (items) {
        var all = load();
        var list = all[group] || [];
        var taken = {};
        list.forEach(function (s) { if (s.code) taken[s.code] = true; });
        var added = items.map(function (it, i) {
          var code = makeCode(taken);
          taken[code] = true;
          return {
            id: group + '-imp-' + Date.now() + '-' + i,
            group: group,
            date: it.date, day: it.day, material: it.material, instructor: it.instructor,
            minutes: it.duration.minutes,
            start: it.duration.start || null, end: it.duration.end || null,
            code: code, created_at: new Date().toISOString()
          };
        });
        all[group] = list.concat(added);
        save(all);
        return Promise.resolve(added);
      }
    };
  }

  /* ---------- كتابة ملف إكسل (xlsx) بلا مكتبات ---------- */
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function xmlEsc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function colName(i) {
    var s = '';
    i = i + 1;
    while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }

  function sheetXml(rows, sheetName) {
    var body = rows.map(function (row, r) {
      var cells = row.map(function (v, c) {
        return '<c r="' + colName(c) + (r + 1) + '" t="inlineStr"><is><t xml:space="preserve">' + xmlEsc(v) + '</t></is></c>';
      }).join('');
      return '<row r="' + (r + 1) + '">' + cells + '</row>';
    }).join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews>' +
      '<sheetData>' + body + '</sheetData></worksheet>';
  }

  function zipStore(files) {
    var chunks = [], central = [], offset = 0;
    files.forEach(function (f) {
      var nameBytes = new TextEncoder().encode(f.name);
      var data = new TextEncoder().encode(f.text);
      var crc = crc32(data);
      var local = new Uint8Array(30 + nameBytes.length);
      var dv = new DataView(local.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(6, 0x0800, true);
      dv.setUint16(8, 0, true);
      dv.setUint16(10, 0, true);
      dv.setUint16(12, 0, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, data.length, true);
      dv.setUint32(22, data.length, true);
      dv.setUint16(26, nameBytes.length, true);
      dv.setUint16(28, 0, true);
      local.set(nameBytes, 30);
      chunks.push(local, data);
      var cen = new Uint8Array(46 + nameBytes.length);
      var cv = new DataView(cen.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cen.set(nameBytes, 46);
      central.push(cen);
      offset += local.length + data.length;
    });
    var cenSize = central.reduce(function (a, c) { return a + c.length; }, 0);
    var end = new Uint8Array(22);
    var ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cenSize, true);
    ev.setUint32(16, offset, true);
    return new Blob(chunks.concat(central, [end]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  function writeXlsx(rows, opts) {
    opts = opts || {};
    var sheetName = opts.sheetName || 'Sheet1';
    var files = [
      { name: '[Content_Types].xml', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>' },
      { name: '_rels/.rels', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { name: 'xl/workbook.xml', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + xmlEsc(sheetName) + '" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>' },
      { name: 'xl/worksheets/sheet1.xml', text: sheetXml(rows, sheetName) }
    ];
    return zipStore(files);
  }

  /* ---------- واجهة Supabase (للمدرب الذي سيوصلها بالموقع الحقيقي) ---------- */
  function supabaseAdapter(client, opts) {
    opts = opts || {};
    var table = opts.table || 'sessions';
    var group = opts.group || '';
    return {
      list: function () {
        return client.from(table).select('id,date,material,instructor,code').eq('group_id', group)
          .then(function (r) {
            if (r.error) throw new Error(r.error.message);
            return r.data || [];
          });
      },
      insert: function (items) {
        var rows = items.map(function (it) {
          return {
            group_id: group, date: it.date, day: it.day, material: it.material,
            instructor: it.instructor, minutes: it.duration.minutes,
            start_time: it.duration.start || null, end_time: it.duration.end || null
          };
        });
        if (!rows.length) return Promise.resolve([]);
        return client.from(table).insert(rows).select()
          .then(function (r) {
            if (r.error) throw new Error(r.error.message);
            return r.data || [];
          });
      }
    };
  }

  window.QUIZORA_IMPORT = {
    HEAD: HEAD, MATERIALS: MATERIALS, WD: WD,
    parseXlsx: parseXlsx, parseCsv: parseCsv, parseFile: function (file) {
      var name = (file.name || '').toLowerCase();
      if (/\.csv$/.test(name)) {
        return file.text().then(function (t) { return parseCsv(t); });
      }
      return file.arrayBuffer().then(function (b) { return parseXlsx(b); });
    },
    validate: validate, makeCode: makeCode, toISO: toISO, toMinutes: toMinutes,
    weekdayOf: weekdayOf, norm: norm, localAdapter: localAdapter, supabaseAdapter: supabaseAdapter,
    writeXlsx: writeXlsx
  };
})();
