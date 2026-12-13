/* كويزورا — كاتب تقرير Excel منسّق داخل المتصفح (بدون أي مكتبة خارجية).
   بيكتب ملف xlsx حقيقي: رؤوس زرقاء، حدود، عرض أعمدة، تجميد الصف الأول،
   صف إجماليات، اتجاه من اليمين للشمال، واللوجو في أول الصف. */
(function (root) {
  'use strict';

  var CRC = (function () {
    var t = new Int32Array(256), c, n, k;
    for (n = 0; n < 256; n++) {
      c = n;
      for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c;
    }
    return t;
  })();

  function crc32(u8) {
    var c = -1;
    for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ -1) >>> 0;
  }

  function utf8(s) { return new TextEncoder().encode(s); }

  function zipStore(files) {
    var chunks = [], central = [], offset = 0, i;
    for (i = 0; i < files.length; i++) {
      var name = utf8(files[i].name), data = files[i].data, crc = crc32(data);
      var lh = new Uint8Array(30 + name.length), dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(6, 0x0800, true);
      dv.setUint16(8, 0, true);
      dv.setUint16(10, 0, true);
      dv.setUint16(12, 0, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, data.length, true);
      dv.setUint32(22, data.length, true);
      dv.setUint16(26, name.length, true);
      dv.setUint16(28, 0, true);
      lh.set(name, 30);
      chunks.push(lh, data);
      var ch = new Uint8Array(46 + name.length), cv = new DataView(ch.buffer);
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
      cv.setUint16(28, name.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(name, 46);
      central.push(ch);
      offset += lh.length + data.length;
    }
    var cdSize = central.reduce(function (s, c) { return s + c.length; }, 0);
    var end = new Uint8Array(22), ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    return new Blob(chunks.concat(central, [end]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function colName(n) {
    var s = '';
    while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }

  var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="1"><numFmt numFmtId="164" formatCode="0.0%"/></numFmts>' +
    '<fonts count="5">' +
      '<font><sz val="10"/><name val="Calibri"/></font>' +
      '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>' +
      '<font><b/><sz val="15"/><color rgb="FF13315C"/><name val="Calibri"/></font>' +
      '<font><sz val="10"/><color rgb="FF31405A"/><name val="Calibri"/></font>' +
      '<font><b/><sz val="11"/><color rgb="FF13315C"/><name val="Calibri"/></font>' +
    '</fonts>' +
    '<fills count="5">' +
      '<fill><patternFill patternType="none"/></fill>' +
      '<fill><patternFill patternType="gray125"/></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FF13315C"/><bgColor indexed="64"/></patternFill></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FFE8EEF6"/><bgColor indexed="64"/></patternFill></fill>' +
      '<fill><patternFill patternType="solid"><fgColor rgb="FFF7F9FC"/><bgColor indexed="64"/></patternFill></fill>' +
    '</fills>' +
    '<borders count="4">' +
      '<border><left/><right/><top/><bottom/><diagonal/></border>' +
      '<border><left style="thin"><color rgb="FFD9DEE6"/></left><right style="thin"><color rgb="FFD9DEE6"/></right><top style="thin"><color rgb="FFD9DEE6"/></top><bottom style="thin"><color rgb="FFD9DEE6"/></bottom><diagonal/></border>' +
      '<border><left style="thin"><color rgb="FF13315C"/></left><right style="thin"><color rgb="FF13315C"/></right><top style="thin"><color rgb="FF13315C"/></top><bottom style="thin"><color rgb="FF13315C"/></bottom><diagonal/></border>' +
      '<border><left style="thin"><color rgb="FFB9C6DA"/></left><right style="thin"><color rgb="FFB9C6DA"/></right><top style="medium"><color rgb="FF13315C"/></top><bottom style="medium"><color rgb="FF13315C"/></bottom><diagonal/></border>' +
    '</borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="12">' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
      '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"><alignment horizontal="right" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"><alignment horizontal="right" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="center" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment horizontal="center" vertical="center"/></xf>' +
      '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"><alignment horizontal="center" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1"><alignment horizontal="center" vertical="center"/></xf>' +
      '<xf numFmtId="164" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1"><alignment horizontal="center" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="4" fillId="3" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="center" vertical="center"/></xf>' +
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"><alignment horizontal="left" vertical="center"/></xf>' +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>';

  /* spec: { sheetName, title, meta, columns:[{label,width,type}], rows:[{cells:[...]}],
             totals:[...], logo: dataURL أو null, fileName } */
  function build(spec) {
    var nCols = spec.columns.length;
    var lastCol = colName(nCols);
    var sheet = [];
    sheet.push('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>');
    sheet.push('<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">');
    sheet.push('<sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>');
    sheet.push('<sheetFormatPr defaultRowHeight="18"/>');
    sheet.push('<cols>');
    spec.columns.forEach(function (c, i) {
      sheet.push('<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (c.width || 12) + '" customWidth="1"/>');
    });
    sheet.push('</cols>');
    sheet.push('<sheetData>');

    // صف 1: اللوجو + العنوان + تاريخ الإصدار
    sheet.push('<row r="1" ht="28" customHeight="1">');
    sheet.push('<c r="A1" s="0" t="inlineStr"><is><t></t></is></c>');
    sheet.push('<c r="C1" s="1" t="inlineStr"><is><t>' + esc(spec.title) + '</t></is></c>');
    for (var k = 4; k <= Math.min(8, nCols); k++) sheet.push('<c r="' + colName(k) + '1" s="1"/>');
    if (nCols >= 9) {
      sheet.push('<c r="I1" s="11" t="inlineStr"><is><t>' + esc(spec.issuedLabel || '') + '</t></is></c>');
      for (var k2 = 10; k2 <= nCols; k2++) sheet.push('<c r="' + colName(k2) + '1" s="11"/>');
    }
    sheet.push('</row>');

    // صف 2: بيانات التقرير
    sheet.push('<row r="2" ht="20" customHeight="1">');
    sheet.push('<c r="A2" s="2" t="inlineStr"><is><t>' + esc(spec.meta) + '</t></is></c>');
    for (var m = 2; m <= nCols; m++) sheet.push('<c r="' + colName(m) + '2" s="2"/>');
    sheet.push('</row>');

    // صف 3: فراغ رفيع
    sheet.push('<row r="3" ht="6" customHeight="1"/>');

    // صف 4: الرؤوس
    sheet.push('<row r="4" ht="26" customHeight="1">');
    spec.columns.forEach(function (c, i) {
      sheet.push('<c r="' + colName(i + 1) + '4" s="3" t="inlineStr"><is><t>' + esc(c.label) + '</t></is></c>');
    });
    sheet.push('</row>');

    // صفوف البيانات
    var r0 = 5;
    spec.rows.forEach(function (row, ri) {
      var zebra = ri % 2 === 1;
      var rn = r0 + ri;
      sheet.push('<row r="' + rn + '" ht="19" customHeight="1">');
      spec.columns.forEach(function (c, ci) {
        var v = row.cells[ci];
        var ref = colName(ci + 1) + rn;
        var style = c.type === 'percent' ? (zebra ? 9 : 6) : (c.align === 'right' ? (zebra ? 7 : 4) : (zebra ? 8 : 5));
        if (v === null || v === undefined || v === '') {
          sheet.push('<c r="' + ref + '" s="' + style + '"/>');
        } else if (typeof v === 'number') {
          sheet.push('<c r="' + ref + '" s="' + style + '"><v>' + v + '</v></c>');
        } else {
          sheet.push('<c r="' + ref + '" s="' + style + '" t="inlineStr"><is><t>' + esc(v) + '</t></is></c>');
        }
      });
      sheet.push('</row>');
    });

    // صف الإجماليات
    if (spec.totals) {
      var rt = r0 + spec.rows.length;
      sheet.push('<row r="' + rt + '" ht="24" customHeight="1">');
      spec.totals.forEach(function (v, ci) {
        var ref = colName(ci + 1) + rt;
        var isPct = spec.columns[ci] && spec.columns[ci].type === 'percent';
        if (v === null || v === undefined || v === '') sheet.push('<c r="' + ref + '" s="10"/>');
        else if (typeof v === 'number') sheet.push('<c r="' + ref + '" s="' + (isPct ? 10 : 10) + '"' + (isPct ? '' : '') + '><v>' + v + '</v></c>');
        else sheet.push('<c r="' + ref + '" s="10" t="inlineStr"><is><t>' + esc(v) + '</t></is></c>');
      });
      sheet.push('</row>');
    }

    sheet.push('</sheetData>');
    var lastDataRow = r0 + spec.rows.length - 1;
    sheet.push('<autoFilter ref="A4:' + lastCol + lastDataRow + '"/>');
    sheet.push('<mergeCells count="' + (nCols >= 9 ? 3 : 2) + '">');
    sheet.push('<mergeCell ref="C1:' + colName(Math.min(8, nCols)) + '1"/>');
    if (nCols >= 9) sheet.push('<mergeCell ref="I1:' + lastCol + '1"/>');
    sheet.push('<mergeCell ref="A2:' + lastCol + '2"/>');
    sheet.push('</mergeCells>');
    sheet.push('<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>');
    if (spec.logo) {
      sheet.push('<drawing r:id="rId1"/>');
    }
    sheet.push('</worksheet>');

    var files = [];
    function add(name, str) { files.push({ name: name, data: typeof str === 'string' ? utf8(str) : str }); }

    add('[Content_Types].xml',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      (spec.logo ? '<Default Extension="png" ContentType="image/png"/>' : '') +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      (spec.logo ? '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>' : '') +
      '</Types>');

    add('_rels/.rels',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>');

    add('xl/workbook.xml',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheets><sheet name="' + esc(spec.sheetName || 'التقرير') + '" sheetId="1" r:id="rId1"/></sheets>' +
      '<bookViews><workbookView rightToLeft="1"/></bookViews>' +
      '</workbook>');

    add('xl/_rels/workbook.xml.rels',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      '</Relationships>');

    add('xl/styles.xml', STYLES);
    add('xl/worksheets/sheet1.xml', sheet.join(''));

    if (spec.logo) {
      add('xl/worksheets/_rels/sheet1.xml.rels',
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/>' +
        '</Relationships>');

      add('xl/drawings/drawing1.xml',
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' +
        '<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>' +
        '<xdr:ext cx="540000" cy="540000"/>' +
        '<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="logo"/><xdr:cNvPicPr/></xdr:nvPicPr>' +
        '<xdr:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>' +
        '<xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>' +
        '</xdr:wsDr>');

      add('xl/drawings/_rels/drawing1.xml.rels',
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo.png"/>' +
        '</Relationships>');

      var b64 = String(spec.logo).replace(/^data:image\/png;base64,/, '');
      var bin = atob(b64), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      files.push({ name: 'xl/media/logo.png', data: arr });
    }

    return zipStore(files);
  }

  root.QZ_REPORT = { build: build };
})(typeof window !== 'undefined' ? window : globalThis);
