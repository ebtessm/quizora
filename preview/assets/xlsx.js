/* كويزورا — قارئ شيتات داخل المتصفح (xlsx و csv)
   بيستخدم نفس طريقة قراءة ملف الأسئلة (فك الضغط في المتصفح)، وبيضيف دعم
   sharedStrings اللي إكسل نفسه بيكتبه، وكل الشيتات مش الشيت الأول بس. */
(function (root) {
  'use strict';

  function unzip(buf) {
    var dv = new DataView(buf);
    var eocd = -1, i;
    for (i = buf.byteLength - 22; i >= 0 && i > buf.byteLength - 66000; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('الملف ليس ملف xlsx');
    var count = dv.getUint16(eocd + 10, true);
    var off = dv.getUint32(eocd + 16, true);
    var files = {};
    for (i = 0; i < count; i++) {
      if (dv.getUint32(off, true) !== 0x02014b50) break;
      var method = dv.getUint16(off + 10, true);
      var csize = dv.getUint32(off + 20, true);
      var nlen = dv.getUint16(off + 28, true);
      var elen = dv.getUint16(off + 30, true);
      var clen = dv.getUint16(off + 32, true);
      var lho = dv.getUint32(off + 42, true);
      var name = new TextDecoder().decode(new Uint8Array(buf, off + 46, nlen));
      files[name] = { method: method, csize: csize, lho: lho };
      off += 46 + nlen + elen + clen;
    }
    return function read(name) {
      var f = files[name];
      if (!f) return Promise.resolve(null);
      var lnameLen = dv.getUint16(f.lho + 26, true);
      var lextra = dv.getUint16(f.lho + 28, true);
      var start = f.lho + 30 + lnameLen + lextra;
      var data = new Uint8Array(buf, start, f.csize);
      if (f.method === 0) return Promise.resolve(new TextDecoder().decode(data));
      var ds = new DecompressionStream('deflate-raw');
      var stream = new Blob([data]).stream().pipeThrough(ds);
      return new Response(stream).text();
    };
  }

  function xmlText(s) {
    return String(s || '')
      .replace(/<[^>]+>/g, '')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'").replace(/&#(\d+);/g, function (m, d) { return String.fromCharCode(Number(d)); })
      .replace(/&amp;/g, '&');
  }

  function colIndex(ref) {
    var letters = String(ref || '').replace(/[0-9]/g, '');
    var n = 0;
    for (var i = 0; i < letters.length; i++) n = n * 26 + (letters.charCodeAt(i) - 64);
    return n - 1;
  }

  function parseShared(xml) {
    var out = [];
    if (!xml) return out;
    var re = /<si\b[^>]*>([\s\S]*?)<\/si>/g, m;
    while ((m = re.exec(xml))) {
      var parts = [], t;
      var tre = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
      while ((t = tre.exec(m[1]))) parts.push(xmlText(t[1]));
      out.push(parts.join(''));
    }
    return out;
  }

  function parseSheetXml(xml, shared) {
    var rows = [];
    var rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/g, m;
    while ((m = rowRe.exec(xml))) {
      var cells = [], c;
      var cellRe = /<c\b([^>]*)(?:\/>|>([\s\S]*?)<\/c>)/g;
      while ((c = cellRe.exec(m[1]))) {
        var attrs = c[1] || '', inner = c[2] || '';
        var refM = /r="([A-Z]+\d+)"/.exec(attrs);
        var idx = refM ? colIndex(refM[1]) : cells.length;
        var typeM = /t="([^"]+)"/.exec(attrs);
        var type = typeM ? typeM[1] : '';
        var val = '';
        var isM = /<is>([\s\S]*?)<\/is>/.exec(inner);
        var vM = /<v>([\s\S]*?)<\/v>/.exec(inner);
        if (isM) val = xmlText(isM[1]);
        else if (vM) {
          val = xmlText(vM[1]);
          if (type === 's' && shared && shared[Number(val)] !== undefined) val = shared[Number(val)];
        }
        cells[idx] = val;
      }
      rows.push(cells);
    }
    return rows;
  }

  function parseCsv(text) {
    var rows = [], row = [], cur = '', q = false, i, ch;
    text = String(text).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    for (i = 0; i < text.length; i++) {
      ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }

  function firstSheetPath(workbookXml) {
    var m = /<sheet\b[^>]*r:id="([^"]+)"/.exec(workbookXml || '');
    return m ? m[1] : null;
  }

  function relTarget(relsXml, id) {
    if (!relsXml || !id) return null;
    var re = /<Relationship\b[^>]*>/g, m;
    while ((m = re.exec(relsXml))) {
      var tag = m[0];
      if (tag.indexOf('Id="' + id + '"') < 0) continue;
      var t = /Target="([^"]+)"/.exec(tag);
      if (t) return t[1].replace(/^\/?(xl\/)?/, 'xl/');
    }
    return null;
  }

  function readFile(file) {
    return file.arrayBuffer().then(function (buf) {
      var head = new Uint8Array(buf, 0, 2);
      if (head[0] === 0x50 && head[1] === 0x4b) {
        var read = unzip(buf);
        return Promise.all([
          read('xl/workbook.xml'), read('xl/_rels/workbook.xml.rels'),
          read('xl/sharedStrings.xml')
        ]).then(function (parts) {
          var sheetPath = relTarget(parts[1], firstSheetPath(parts[0])) || 'xl/worksheets/sheet1.xml';
          return read(sheetPath).then(function (xml) {
            if (!xml) throw new Error('الشيت الأول غير موجود في الملف');
            return parseSheetXml(xml, parseShared(parts[2]));
          });
        });
      }
      return new Response(buf).text().then(parseCsv);
    });
  }

  /* يحوّل الصفوف لكائنات بأسماء أعمدة، ولو مفيش عناوين يرجع مصفوفة كما هي */
  function table(rows) {
    rows = (rows || []).filter(function (r) { return r && r.some(function (c) { return String(c || '').trim() !== ''; }); });
    return rows;
  }

  root.QZ_XLSX = { readFile: readFile, table: table, parseCsv: parseCsv, parseSheetXml: parseSheetXml };
})(window);
