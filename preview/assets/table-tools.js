/* مواهب — فلترة وترتيب لكل عمود في كل جدول */
(function () {
  'use strict';
  function norm(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/[\u200e\u200f\u2066-\u2069]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[\u064b-\u0652]/g, '')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function cellVal(td) {
    if (!td) return '';
    var v = td.getAttribute('data-sort');
    return v !== null ? v : td.innerText.replace(/\s+/g, ' ').trim();
  }
  function asNum(v) { var s = String(v).replace(/[^\d.\-]/g, ''); if (!s) return null; var n = Number(s); return isNaN(n) ? null : n; }
  function asDate(v) {
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String(v).trim());
    return m ? Number(m[3] + ('0' + m[2]).slice(-2) + ('0' + m[1]).slice(-2)) : null;
  }

  function enhance(table) {
    if (!table || table.getAttribute('data-qz-tools')) return;
    var thead = table.querySelector('thead');
    var hrow = thead && thead.querySelector('tr');
    if (!hrow) return;
    var ths = Array.prototype.slice.call(hrow.children);
    if (ths.length < 2) return;
    table.setAttribute('data-qz-tools', '1');
    var state = { col: -1, dir: 1, filters: {} };

    ths.forEach(function (th, i) {
      if (th.hasAttribute('data-nosort')) return;
      th.style.cursor = 'pointer';
      th.addEventListener('click', function (e) {
        if (e.target && e.target.tagName === 'INPUT') return;
        state.dir = state.col === i ? -state.dir : 1;
        state.col = i;
        ths.forEach(function (x) { var a = x.querySelector('.qz-sort'); if (a) a.parentNode.removeChild(a); });
        var arrow = document.createElement('span');
        arrow.className = 'qz-sort';
        arrow.textContent = state.dir > 0 ? ' ▲' : ' ▼';
        th.appendChild(arrow);
        apply();
      });
    });

    var frow = document.createElement('tr');
    frow.className = 'qz-filter-row';
    ths.forEach(function (th, i) {
      var cell = document.createElement('th');
      var inp = document.createElement('input');
      inp.type = 'search';
      inp.placeholder = 'فلترة';
      inp.setAttribute('aria-label', 'فلترة ' + String(th.textContent || '').replace(/[▲▼]/g, '').trim());
      inp.style.cssText = 'width:100%;box-sizing:border-box;font:inherit;font-size:12.5px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:7px;background:#fff;color:#0f172a';
      inp.addEventListener('input', function () { state.filters[i] = norm(inp.value); apply(); });
      /* تأكيد الفلترة بالخروج من الخانة أو Enter أو مسحها، حتى لو القيمة اتغيرت
         برمجيًا أو المتصفح ما بعتش حدث input. */
      inp.addEventListener('change', function () { state.filters[i] = norm(inp.value); apply(); });
      inp.addEventListener('search', function () { state.filters[i] = norm(inp.value); apply(); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { state.filters[i] = norm(inp.value); apply(); } });
      cell.appendChild(inp);
      cell.style.padding = '4px 6px';
      frow.appendChild(cell);
    });
    thead.appendChild(frow);

    function rows() {
      var tb = table.querySelector('tbody');
      return tb ? Array.prototype.slice.call(tb.children) : [];
    }
    function apply() {
      var list = rows();
      list.forEach(function (tr) {
        if (tr.classList.contains('qz-filter-row')) return;
        var show = true;
        for (var k in state.filters) {
          if (!state.filters[k]) continue;
          var td = tr.children[Number(k)];
          if (td && norm(td.innerText).indexOf(state.filters[k]) < 0) { show = false; break; }
        }
        tr.style.display = show ? '' : 'none';
      });
      if (state.col < 0) return;
      var tb = table.querySelector('tbody');
      if (!tb) return;
      list.slice().sort(function (a, b) {
        var av = cellVal(a.children[state.col]), bv = cellVal(b.children[state.col]);
        var res;
        var ad = asDate(av), bd = asDate(bv);
        var an = asNum(av), bn = asNum(bv);
        if (ad !== null && bd !== null) res = ad - bd;
        else if (an !== null && bn !== null) res = an - bn;
        else res = norm(av).localeCompare(norm(bv), 'ar');
        return res * state.dir;
      }).forEach(function (tr) { tb.appendChild(tr); });
    }
    table._qzApply = apply;
  }

  function all() { Array.prototype.forEach.call(document.querySelectorAll('table'), enhance); }

  var t = null;
  function schedule() { if (t) clearTimeout(t); t = setTimeout(all, 120); }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all);
  else all();
  if (window.MutationObserver) new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  window.QZ_TABLE = { all: all, enhance: enhance };
})();
