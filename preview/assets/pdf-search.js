/* كويزورا — بحث داخل الكتاب وملخصه، من غير أي خدمة خارجية.
   كل كتاب له ملف في pdf/index/<اسم>.json فيه: ملخصه + نص كل صفحة مطبّع.
   البحث بيقبل كلمة أو جملة أو فقرة:
   1) تطبيع كامل للعربي واللاتيني (أ إ آ ٱ ء ← ا، ى ئ ← ي، ة ← ه، ؤ ← و،
      تشكيل وتطويل وشَرطة كسر السطر، وحالة الحروف اللاتينية).
   2) الجملة بتدور في نص الصفحة المطبّع، فكسر السطر جوه الجملة مش مشكلة.
   3) لو مفيش تطابق حرفي: الصفحات بتتقيّم بكلمات الجملة (بادئة أو مسافة تعديل
      صغيرة)، وأعلى صفحة تتقّدم مع مقتطف عند أول كلمة اتطابقت. */
(function (root) {
  'use strict';

  var TASHKEEL = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;
  var WORD = /[\w\u0600-\u06ff]+/g;

  function norm(s) {
    s = String(s || '');
    try { s = s.normalize('NFKC'); } catch (e) {}
    s = s.replace(/([\w\u0600-\u06ff])-\s*\n\s*([\w\u0600-\u06ff])/g, '$1$2');
    s = s.replace(TASHKEEL, '');
    s = s.replace(/[\u0623\u0625\u0622\u0671\u0621]/g, '\u0627');
    s = s.replace(/\u0649/g, '\u064a').replace(/\u0626/g, '\u064a');
    s = s.replace(/\u0624/g, '\u0648').replace(/\u0629/g, '\u0647');
    s = s.replace(/[^\w\u0600-\u06ff ]+/g, ' ');
    return s.replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function words(s) {
    var out = [], m;
    WORD.lastIndex = 0;
    while ((m = WORD.exec(s))) out.push(m[0]);
    return out;
  }

  /* مسافة تعديل محدودة */
  function edit(a, b, max) {
    if (a === b) return 0;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= lb; j++) prev[j] = j;
    for (i = 1; i <= la; i++) {
      cur[0] = i;
      var best = cur[0];
      for (j = 1; j <= lb; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      var tmp = prev; prev = cur; cur = tmp;
    }
    return prev[lb];
  }

  function tolFor(w) {
    if (w.length >= 6) return 2;
    if (w.length >= 3) return 1;
    return 0;
  }

  /* فهرس كلمات الكتاب: مجموعة كلمات كل صفحة + قاموس بالبادئة للبحث المتسامح */
  function prepare(j) {
    if (j._prep) return j._prep;
    var pages = j.pages || [];
    var sets = [], vocab = {}, byPrefix = {};
    for (var i = 0; i < pages.length; i++) {
      var ws = words(pages[i].t || ''), set = Object.create(null);
      for (var k = 0; k < ws.length; k++) {
        set[ws[k]] = 1;
        if (!vocab[ws[k]]) {
          vocab[ws[k]] = 1;
          var p2 = ws[k].slice(0, 2);
          (byPrefix[p2] || (byPrefix[p2] = [])).push(ws[k]);
        }
      }
      sets.push(set);
    }
    j._prep = { sets: sets, vocab: vocab, byPrefix: byPrefix };
    return j._prep;
  }

  /* كل الصور اللي ممكن تقابل كلمة البحث في الكتاب:
     الكلمة نفسها، أو كلمة بتبدأ بيها، أو كلمة قريبة منها في الكتابة */
  function variants(qw, prep) {
    var cache = prep.vcache || (prep.vcache = Object.create(null));
    if (cache[qw]) return cache[qw];
    var out = [qw], tol = tolFor(qw);
    if (qw.length >= 3 && tol > 0) {
      var bucket = prep.byPrefix[qw.slice(0, 2)] || [];
      var near = [];
      for (var i = 0; i < bucket.length; i++) {
        var w = bucket[i];
        if (w === qw) continue;
        if (w.indexOf(qw) === 0) { out.push(w); continue; }
        if (w.length >= qw.length - 2 && qw.indexOf(w) === 0) { out.push(w); continue; }
        if (Math.abs(w.length - qw.length) > tol) continue;
        var d = edit(w, qw, tol);
        if (d <= tol) near.push([d, w]);
      }
      near.sort(function (a, b) { return a[0] - b[0]; });
      for (var k = 0; k < near.length && k < 40; k++) out.push(near[k][1]);
    }
    cache[qw] = out;
    return out;
  }

  function snippet(page, at, len) {
    var t = page.t || '';
    var from = Math.max(0, at - 60);
    var to = Math.min(t.length, at + len + 100);
    return {
      p: page.p,
      pre: (from > 0 ? '… ' : '') + t.slice(from, at),
      hit: t.substr(at, len),
      post: t.slice(at + len, to) + (to < t.length ? ' …' : '')
    };
  }

  function offsetOf(page, variant) {
    var k = (page.t || '').indexOf(variant);
    return k < 0 ? 0 : k;
  }

  var cache = {};
  var builtInIndex = new URL('../pdf/index/', document.currentScript.src);
  var builtInBooks = /^(windows|word|excel|email|powerpoint)\.pdf$/i;

  function indexUrl(pdfUrl) {
    var u = new URL(pdfUrl, document.baseURI);
    var file = u.pathname.split('/').pop();
    if (u.origin === builtInIndex.origin && /\/pdf\//.test(u.pathname) && builtInBooks.test(file)) {
      return new URL(file.replace(/\.pdf$/i, '.json').toLowerCase(), builtInIndex).href;
    }
    return new URL('index/' + file.replace(/\.pdf$/i, '') + '.json', u).href;
  }

  function load(pdfUrl) {
    var url = indexUrl(pdfUrl);
    if (cache[url]) return Promise.resolve(cache[url]);
    return fetch(url, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('index');
      return r.json();
    }).then(function (j) {
      cache[url] = j;
      return j;
    });
  }

  function search(pdfUrl, term, limit) {
    var q = norm(term);
    if (q.length < 2) return Promise.resolve([]);
    var max = limit || 40;
    var qWords = words(q).filter(function (w, i, a) { return w.length >= 2 && a.indexOf(w) === i; });
    return load(pdfUrl).then(function (j) {
      var pages = j.pages || [];
      var prep = prepare(j);
      var hits = [], i, k;

      /* 1) الجملة كما هي، أو جزء منها (أول 6 كلمات) */
      var phrases = [q];
      if (qWords.length > 6) phrases.push(qWords.slice(0, 6).join(' '));
      for (var pi = 0; pi < phrases.length && !hits.length; pi++) {
        var ph = phrases[pi];
        for (i = 0; i < pages.length; i++) {
          k = (pages[i].t || '').indexOf(ph);
          if (k >= 0) hits.push(snippet(pages[i], k, ph.length));
          if (hits.length >= max) break;
        }
      }
      if (hits.length) return hits;

      /* 2) مفيش تطابق حرفي: تقييم الصفحات بكلمات الجملة */
      if (!qWords.length) return hits;
      var need = qWords.length <= 2 ? qWords.length : Math.max(2, Math.ceil(qWords.length * 0.6));
      var scored = [];
      var vars = qWords.map(function (w) { return variants(w, prep); });
      for (i = 0; i < pages.length; i++) {
        var set = prep.sets[i], got = 0, dist = 0, firstAt = -1, firstLen = 0;
        for (var w = 0; w < qWords.length; w++) {
          var vs = vars[w], found = null, foundDist = 0;
          for (var v = 0; v < vs.length; v++) {
            if (set[vs[v]]) {
              found = vs[v];
              foundDist = vs[v] === qWords[w] ? 0 : edit(vs[v], qWords[w], 3);
              break;
            }
          }
          if (found) {
            got++;
            dist += foundDist;
            if (firstAt < 0) { firstAt = offsetOf(pages[i], found); firstLen = found.length; }
          }
        }
        if (got >= need) scored.push({ i: i, score: got / qWords.length, got: got, dist: dist / got, at: firstAt, len: firstLen });
      }
      /* الأعلى تغطية لكلمات الجملة، وبعدين الأقرب في الكتابة، وبعدين الأسبق */
      scored.sort(function (a, b) { return b.score - a.score || a.dist - b.dist || b.got - a.got || a.i - b.i; });
      /* كلمة أو كلمتين: نعرض أقرب الصفحات بس، مش كل صفحة فيها شبه للكلمة */
      var cap = qWords.length <= 2 ? 5 : max;
      for (var s = 0; s < scored.length && hits.length < cap; s++) {
        hits.push(snippet(pages[scored[s].i], scored[s].at, scored[s].len));
      }
      return hits;
    });
  }

  function summary(pdfUrl) {
    return load(pdfUrl).then(function (j) { return j.summary || null; });
  }

  root.QZ_PDFSEARCH = { norm: norm, indexUrl: indexUrl, load: load, search: search, summary: summary };
})(window);
