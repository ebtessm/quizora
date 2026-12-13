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
    '<cellXfs count="13">' +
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
      '<xf numFmtId="164" fontId="4" fillId="3" borderId="3" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '</cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    '</styleSheet>';

  /* sheet spec: { sheetName, title, meta, issuedLabel, logo, columns, rows, totals } */
  function sheetXml(spec, hasLogo) {
    var nCols = spec.columns.length;
    var lastCol = colName(nCols);
    var x = [];
    x.push('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>');
    x.push('<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">');
    x.push('<sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>');
    x.push('<sheetFormatPr defaultRowHeight="18"/>');
    x.push('<cols>');
    spec.columns.forEach(function (c, i) {
      x.push('<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (c.width || 12) + '" customWidth="1"/>');
    });
    x.push('</cols><sheetData>');

    x.push('<row r="1" ht="28" customHeight="1">');
    x.push('<c r="A1" s="0"/>');
    x.push('<c r="B1" s="1" t="inlineStr"><is><t>' + esc(spec.title) + '</t></is></c>');
    for (var k = 3; k <= Math.min(8, nCols); k++) x.push('<c r="' + colName(k) + '1" s="1"/>');
    if (nCols >= 9) {
      x.push('<c r="I1" s="11" t="inlineStr"><is><t>' + esc(spec.issuedLabel || '') + '</t></is></c>');
      for (var k2 = 10; k2 <= nCols; k2++) x.push('<c r="' + colName(k2) + '1" s="11"/>');
    }
    x.push('</row>');

    x.push('<row r="2" ht="20" customHeight="1">');
    x.push('<c r="A2" s="2" t="inlineStr"><is><t>' + esc(spec.meta) + '</t></is></c>');
    for (var m = 2; m <= nCols; m++) x.push('<c r="' + colName(m) + '2" s="2"/>');
    x.push('</row>');

    x.push('<row r="3" ht="6" customHeight="1"/>');

    x.push('<row r="4" ht="26" customHeight="1">');
    spec.columns.forEach(function (c, i) {
      x.push('<c r="' + colName(i + 1) + '4" s="3" t="inlineStr"><is><t>' + esc(c.label) + '</t></is></c>');
    });
    x.push('</row>');

    var r0 = 5;
    spec.rows.forEach(function (row, ri) {
      var zebra = ri % 2 === 1;
      var rn = r0 + ri;
      x.push('<row r="' + rn + '" ht="19" customHeight="1">');
      spec.columns.forEach(function (c, ci) {
        var v = row.cells[ci];
        var ref = colName(ci + 1) + rn;
        var style = c.type === 'percent' ? (zebra ? 9 : 6) : (c.align === 'right' ? (zebra ? 7 : 4) : (zebra ? 8 : 5));
        if (v === null || v === undefined || v === '') x.push('<c r="' + ref + '" s="' + style + '"/>');
        else if (typeof v === 'number') x.push('<c r="' + ref + '" s="' + style + '"><v>' + v + '</v></c>');
        else x.push('<c r="' + ref + '" s="' + style + '" t="inlineStr"><is><t>' + esc(v) + '</t></is></c>');
      });
      x.push('</row>');
    });

    if (spec.totals) {
      var rt = r0 + spec.rows.length;
      x.push('<row r="' + rt + '" ht="24" customHeight="1">');
      spec.totals.forEach(function (v, ci) {
        var ref = colName(ci + 1) + rt;
        var st = (spec.columns[ci] && spec.columns[ci].type === 'percent') ? 12 : 10;
        if (v === null || v === undefined || v === '') x.push('<c r="' + ref + '" s="' + st + '"/>');
        else if (typeof v === 'number') x.push('<c r="' + ref + '" s="' + st + '"><v>' + v + '</v></c>');
        else x.push('<c r="' + ref + '" s="' + st + '" t="inlineStr"><is><t>' + esc(v) + '</t></is></c>');
      });
      x.push('</row>');
    }

    x.push('</sheetData>');
    var lastDataRow = r0 + spec.rows.length - 1;
    x.push('<autoFilter ref="A4:' + lastCol + lastDataRow + '"/>');
    x.push('<mergeCells count="' + (nCols >= 9 ? 3 : 2) + '">');
    x.push('<mergeCell ref="B1:' + colName(Math.min(8, nCols)) + '1"/>');
    if (nCols >= 9) x.push('<mergeCell ref="I1:' + lastCol + '1"/>');
    x.push('<mergeCell ref="A2:' + lastCol + '2"/>');
    x.push('</mergeCells>');
    x.push('<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>');
    if (hasLogo) x.push('<drawing r:id="rId1"/>');
    x.push('</worksheet>');
    return x.join('');
  }

  function build(one) {
    var sheets = one.sheets && one.sheets.length ? one.sheets : [one];
    var files = [];
    function add(name, str) { files.push({ name: name, data: typeof str === 'string' ? utf8(str) : str }); }

    var ctOverrides = '', wbSheets = '', wbRels = '', i;
    var logoOnce = null;

    for (i = 0; i < sheets.length; i++) {
      var sp = sheets[i];
      var hasLogo = !!sp.logo && !logoOnce;
      if (hasLogo) logoOnce = sp.logo;
      add('xl/worksheets/sheet' + (i + 1) + '.xml', sheetXml(sp, hasLogo));
      ctOverrides += '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
      wbSheets += '<sheet name="' + esc((sp.sheetName || ('التقرير ' + (i + 1))).slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
      wbRels += '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>';
      if (hasLogo) {
        add('xl/worksheets/_rels/sheet' + (i + 1) + '.xml.rels',
          '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/>' +
          '</Relationships>');
      }
    }
    var stylesRid = 'rId' + (sheets.length + 1);
    wbRels += '<Relationship Id="' + stylesRid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>';

    var drawingCt = '', drawingParts = false;
    if (logoOnce) {
      drawingParts = true;
      drawingCt = '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>';
      add('xl/drawings/drawing1.xml',
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">' +
        '<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>' +
        '<xdr:ext cx="300000" cy="300000"/>' +
        '<xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="logo"/><xdr:cNvPicPr/></xdr:nvPicPr>' +
        '<xdr:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>' +
        '<xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>' +
        '</xdr:wsDr>');
      add('xl/drawings/_rels/drawing1.xml.rels',
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/logo.png"/>' +
        '</Relationships>');
      var b64 = String(logoOnce).replace(/^data:image\/png;base64,/, '');
      var bin = atob(b64), arr = new Uint8Array(bin.length);
      for (var j = 0; j < bin.length; j++) arr[j] = bin.charCodeAt(j);
      files.push({ name: 'xl/media/logo.png', data: arr });
    }

    add('[Content_Types].xml',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      (drawingParts ? '<Default Extension="png" ContentType="image/png"/>' : '') +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      ctOverrides +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      drawingCt +
      '</Types>');

    add('_rels/.rels',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>');

    add('xl/workbook.xml',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheets>' + wbSheets + '</sheets>' +
      '<bookViews><workbookView/></bookViews>' +
      '</workbook>');

    add('xl/_rels/workbook.xml.rels',
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      wbRels +
      '</Relationships>');

    add('xl/styles.xml', STYLES);
    return zipStore(files);
  }

  root.QZ_REPORT = { build: build };
})(typeof window !== 'undefined' ? window : globalThis);
