// What a PDF page needs beside its picture and its text layer. Part of the reading page, before faqja.js (ndertimi.mjs). The first half is
// plain functions on text and numbers, tested without a browser; the second half touches the page.
(function (rrenja) {
  'use strict';

  // ---- the words of a selection
  var KONTROLL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
  var KEQ = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\uE000-\uF8FF\uFFFD]/g;
  /** The text of a selection as it is kept: a word broken at the end of a line is joined again, a compound or a pair of names broken at its own
   *  hyphen loses only the break; soft hyphens and control characters go. */
  function pastro(s) {
    return String(s).replace(/(\p{L})[-\u2010\u00AD]+[ \t]*\r?\n\s*(?=\p{Ll})/gu, '$1').replace(/(\p{L}[-\u2010])[ \t]*\r?\n\s*(?=\p{Lu})/gu, '$1')
      .replace(/\u00AD/g, '').replace(KONTROLL, ' ');
  }
  function keq(s) { var n = String(s).replace(/\s+/g, '').length, k = (String(s).match(KEQ) || []).length; return { n: k, pjesa: n ? k / n : 0 }; }
  function shumeKeq(s) { var k = keq(s); return k.n >= 3 && k.pjesa > 0.1; }
  /** A font without a table of letters: what is selected is a row of signs. Many good PDFs carry one such sign (a bullet, a ligature), so one
   *  is not enough; `rreshtat`: the whole lines the selection lies in, `faqja`: all the text of the page, for a selection of one word. */
  function palexueshme(s, rreshtat, faqja) {
    return shumeKeq(s) || (shumeKeq(faqja || '') && keq(rreshtat || '').pjesa > 0.1);
  }

  // ---- a caught sentence found again on its page
  /** Letters and digits only, small, without accents or ligatures, and where each came from: [item, offset]. */
  function shkronjat(tekstet) {
    var s = '', ku = [];
    tekstet.forEach(function (t, i) {
      for (var o = 0; o < t.length; o++) {
        var c = t.charAt(o).normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
        for (var k = 0; k < c.length; k++) { s += c.charAt(k); ku.push([i, o]); }
      }
    });
    return { s: s, ku: ku };
  }
  function meIGjati(q, s, fundi) { // the longest beginning (or end) of `q` that is in `s`
    var a = 0, b = q.length;
    while (a < b) { var m = Math.ceil((a + b) / 2); if (s.indexOf(fundi ? q.slice(q.length - m) : q.slice(0, m)) >= 0) a = m; else b = m - 1; }
    return a;
  }
  /** Where `fjalia` stands among the page's pieces of text: [[piece, from, to)] or null. A sentence may go on over the page, may leave out a
   *  note's number, or may have been corrected since (rule 133): then its beginning or its end is enough. */
  function gjejFjaline(fjalia, tekstet) {
    var f = shkronjat(tekstet), q = shkronjat([String(fjalia)]).s, a = -1, b = -1;
    if (!q) return null;
    if ((a = f.s.indexOf(q)) >= 0) {
      if (q.length < 12 && f.s.indexOf(q, a + 1) >= 0) return null; // a word that stands here more than once: nobody knows which
      b = a + q.length;
    } else {
      var mjaft = Math.max(12, Math.min(24, Math.round(q.length * 0.4))), p = meIGjati(q, f.s, false), m = meIGjati(q, f.s, true);
      var ap = p >= mjaft ? f.s.indexOf(q.slice(0, p)) : -1, am = m >= mjaft ? f.s.lastIndexOf(q.slice(q.length - m)) : -1;
      if (ap < 0 && am < 0) return null;
      if (ap >= 0 && am >= 0 && am + m > ap && am + m - ap <= 1.3 * q.length + 12) { a = ap; b = am + m; }
      else if (am < 0 || (ap >= 0 && p >= m)) { a = ap; b = ap + p; } else { a = am; b = am + m; }
    }
    var jashte = [];
    for (var i = a; i < b; i++) {
      var k = f.ku[i], e = jashte[jashte.length - 1];
      if (e && e[0] === k[0]) e[2] = Math.max(e[2], k[1] + 1); else jashte.push([k[0], k[1], k[1] + 1]);
    }
    return jashte;
  }
  /** Boxes on one line become one: two of them over each other would be darker. */
  function bashkoKutite(l) {
    var jashte = [];
    l.forEach(function (k) {
      var e = jashte[jashte.length - 1], h = Math.min(k.h, e ? e.h : k.h);
      if (e && Math.min(e.y + e.h, k.y + k.h) - Math.max(e.y, k.y) > 0.6 * h && k.x - (e.x + e.w) < 1.2 * h && k.x + k.w > e.x) {
        var x1 = Math.max(e.x + e.w, k.x + k.w), y1 = Math.max(e.y + e.h, k.y + k.h);
        e.x = Math.min(e.x, k.x); e.y = Math.min(e.y, k.y); e.w = x1 - e.x; e.h = y1 - e.y;
      } else jashte.push({ x: k.x, y: k.y, w: k.w, h: k.h });
    });
    return jashte;
  }

  // ---- the numbers printed in the book
  /** The book's own page numbers, one for each sheet, '' where a sheet has none of its own. Null when they say nothing that the sheets do not. */
  function etiketat(l, n) {
    if (!Array.isArray(l) || l.length !== n) return null;
    var e = l.map(function (x) { return typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, 12) : ''; }), sa = {};
    e.forEach(function (x) { sa['#' + x] = (sa['#' + x] || 0) + 1; });
    e = e.map(function (x) { return x && sa['#' + x] === 1 ? x : ''; }); // the same number on two sheets leads nowhere for sure
    var mire = e.filter(Boolean).length;
    return mire * 2 >= n && e.some(function (x, i) { return x && x !== String(i + 1); }) ? e : null;
  }

  // ---- links
  /** The mark of a note, as eshteShenje in faqja.js says it for an EPUB: a star, or a number that stands against a word or in brackets. A number
   *  that stands alone (the pages of a printed contents list or of an index) leads to a place to read. `para`: the text just before it. */
  function eshteShenje(t, para) {
    if (/^[\s[({]*[*†‡§¶↩↑^]+[\s\])}.:]*(\uFE0E)?$/.test(t)) return true;
    if (!/^[\s[({]*\d{1,4}[\s\])}.:]*$/.test(t)) return false;
    return /^\s*[[({]/.test(t) || /[\p{L}\p{N}[({"\u201D\u2019\u00BB\])!?;:]$|[^.\s]\.$|\p{L},$/u.test(para);
  }
  /** What a link says to a screen reader: the words that lie in its box, as near as the widths tell. `l`: the page's pieces {x, y, w, h, t}. */
  function fjaletNeKuti(k, l) {
    var t = '';
    l.forEach(function (d) {
      var my = d.y + d.h / 2; if (!d.t || !(d.w > 0) || my < k.y || my > k.y + k.h) return;
      var a = Math.max(0, Math.round((k.x - d.x) / d.w * d.t.length)), b = Math.min(d.t.length, Math.round((k.x + k.w - d.x) / d.w * d.t.length));
      if (b > a) t += ' ' + d.t.slice(a, b);
    });
    return t.replace(/\s*[.\u2026·]{3,}\s*/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  }
  /** How far each small box may grow for the finger without touching its neighbours: at least `mase` in each direction where there is room. */
  function zgjeroKutite(l, mase) {
    return l.map(function (k, i) {
      var dx = Math.max(0, (mase - k.w) / 2), dy = Math.max(0, (mase - k.h) / 2);
      l.forEach(function (t, j) {
        if (i === j) return;
        var lx = Math.max(t.x - (k.x + k.w), k.x - (t.x + t.w)), ly = Math.max(t.y - (k.y + k.h), k.y - (t.y + t.h));
        if (lx < 2 * dx && ly < 2 * dy) { if (ly >= lx) dy = Math.max(0, ly / 2); else dx = Math.max(0, lx / 2); }
      });
      return { x: k.x - dx, y: k.y - dy, w: k.w + 2 * dx, h: k.h + 2 * dy };
    });
  }
  /** The place on the page that a destination names, in the page's own measure, or null for its top (or a page shown whole). */
  function pikaESynimit(d) {
    if (!Array.isArray(d)) return null;
    var si = d[1] && d[1].name, num = function (x) { return typeof x === 'number' && isFinite(x) ? x : null; }, x = null, y = null;
    if (si === 'XYZ') { x = num(d[2]); y = num(d[3]); } else if (si === 'FitH' || si === 'FitBH') y = num(d[2]); else if (si === 'FitR') { x = num(d[2]); y = num(d[5]); }
    return y === null ? null : [x || 0, y];
  }

  // ---- photographs (the dark theme turns the page's light over, and must leave them)
  var FOTO_MIN = 0.01, FOTO_MAKS = 0.7;
  /** The pictures of a page from pdf.js's record (three corners each, as shares of the page), as boxes {x0, y0, x1, y1}. A picture cut in
   *  strips is one picture. Left out: the tiny ones, and those that are the page itself (a scan). */
  function fotot(c) {
    var l = [];
    for (var i = 0; c && i + 5 < c.length; i += 6) {
      var xs = [c[i], c[i + 2], c[i + 4], c[i + 2] + c[i + 4] - c[i]], ys = [c[i + 1], c[i + 3], c[i + 5], c[i + 3] + c[i + 5] - c[i + 1]];
      var k = { x0: Math.max(0, Math.min.apply(null, xs)), y0: Math.max(0, Math.min.apply(null, ys)), x1: Math.min(1, Math.max.apply(null, xs)), y1: Math.min(1, Math.max.apply(null, ys)) };
      if (k.x1 > k.x0 && k.y1 > k.y0) l.push(k);
    }
    for (var ndryshoi = true; ndryshoi && l.length < 400;) {
      ndryshoi = false;
      for (var a = 0; a < l.length && !ndryshoi; a++) for (var b = a + 1; b < l.length; b++) {
        var p = l[a], q = l[b], E = 0.004;
        var gx = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), gy = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0);
        var ngjitur = (gx > 0.9 * Math.max(p.x1 - p.x0, q.x1 - q.x0) && gy > -E) || (gy > 0.9 * Math.max(p.y1 - p.y0, q.y1 - q.y0) && gx > -E);
        if (!ngjitur) continue;
        l[a] = { x0: Math.min(p.x0, q.x0), y0: Math.min(p.y0, q.y0), x1: Math.max(p.x1, q.x1), y1: Math.max(p.y1, q.y1) }; l.splice(b, 1); ndryshoi = true; break;
      }
    }
    return l.filter(function (k) { var s = (k.x1 - k.x0) * (k.y1 - k.y0); return s >= FOTO_MIN && s <= FOTO_MAKS; });
  }
  /** Mostly white: a drawing or a formula on paper. In the dark it turns over with the page, or it would be a glaring box. `d`: RGBA. */
  function eshteVizatim(d) {
    var n = d.length / 4, bardhe = 0;
    for (var i = 0; i < n; i++) if (d[4 * i] > 232 && d[4 * i + 1] > 232 && d[4 * i + 2] > 232) bardhe++;
    return bardhe > 0.5 * n;
  }

  // ---- the decoders of scanned pages (JBIG2, CCITT, JPEG 2000): pdf.js asks for them by name, and here they come from the page itself
  function dekoderat(nga64) {
    return function () {
      this.fetch = function (x) {
        var b = rrenja.NGJ_DEKODERAT && rrenja.NGJ_DEKODERAT[x && x.filename];
        // any other name is refused, as without this: pdf.js then goes its own way (the standard fonts, for example)
        return b ? Promise.resolve(nga64(b)) : Promise.reject(new Error('nuk është në faqe: ' + (x && x.filename)));
      };
    };
  }

  // ---- the zoom, as a factor of fit to width: KUFIJTE_E_ZMADHIMIT in src/kontrata/depo.ts (a test compares them)
  var ZMADHIMI = { min: 1, max: 2.5, hap: 0.25 };
  /** The step nearest to `z` grown `f` times. A small but clear pinch is a wish too: it makes the next step instead of nothing. */
  function zmadhimiPas(z, f) {
    var kufizo = function (v) { return Math.min(ZMADHIMI.max, Math.max(ZMADHIMI.min, v)); }, re = kufizo(Math.round(z * f / ZMADHIMI.hap) * ZMADHIMI.hap);
    if (Math.abs(re - z) < 0.001) re = f > 1.06 ? kufizo(z + ZMADHIMI.hap) : f < 0.94 ? kufizo(z - ZMADHIMI.hap) : z;
    return re;
  }

  // ---- in the page
  /** pdf.js's guard of its text layer (TextLayerBuilder in web/pdf_viewer.mjs): every line of the layer stands by itself, so an empty spot
   *  belongs to another place in the text, and a finger a little past the end of a line would take several more. While something is selected an
   *  empty element that cannot be selected fills those spots; for engines before Chromium 148, and WebKit, it also moves behind the end of the
   *  selection. Compare it again when pdfjs-dist changes. Returns the function that gives it a new layer. */
  function roja(doc) {
    var gishti = false, shtresa = null, fundi = null, para = null, iRi = null;
    function hiq() {
      if (!shtresa) return;
      if (fundi.parentNode !== shtresa || fundi.nextSibling) shtresa.appendChild(fundi);
      fundi.style.width = fundi.style.height = fundi.style.userSelect = '';
      shtresa.classList.remove('selecting');
    }
    function motorIRi() {
      if (iRi !== null) return iRi;
      var u = navigator.userAgentData, m = u && u.brands ? (u.brands.filter(function (x) { return x.brand === 'Chromium'; })[0] || {}).version : (/\bChrome\/(\d+)\b/.exec(navigator.userAgent) || [])[1];
      return (iRi = !!m && parseInt(m, 10) >= 148);
    }
    doc.addEventListener('pointerdown', function () { gishti = true; }, true);
    ['pointerup', 'pointercancel'].forEach(function (e) { doc.addEventListener(e, function () { gishti = false; hiq(); }, true); });
    doc.addEventListener('selectionchange', function () {
      if (!shtresa) return;
      var sel = doc.getSelection(), r = sel && sel.rangeCount ? sel.getRangeAt(0) : null;
      if (!r || (r.collapsed && !gishti) || !r.intersectsNode(shtresa)) { hiq(); return; }
      shtresa.classList.add('selecting');
      if (motorIRi()) return;
      var fillimi = para && (r.compareBoundaryPoints(Range.END_TO_END, para) === 0 || r.compareBoundaryPoints(Range.START_TO_END, para) === 0);
      var a = fillimi ? r.startContainer : r.endContainer;
      if (a.nodeType === 3) a = a.parentNode;
      if (!fillimi && r.endOffset === 0) {
        do { while (a && !a.previousSibling) a = a.parentNode; a = a && a.previousSibling; } while (a && !a.childNodes.length);
      }
      if (a && a !== fundi && a.parentElement && a.parentElement.closest('.textLayer') === shtresa) {
        fundi.style.width = shtresa.style.width; fundi.style.height = shtresa.style.height; fundi.style.userSelect = 'text';
        a.parentElement.insertBefore(fundi, fillimi ? a : a.nextSibling);
      }
      para = r.cloneRange();
    });
    return function (e) { shtresa = e; para = null; fundi = doc.createElement('div'); fundi.className = 'endOfContent'; e.appendChild(fundi); };
  }

  /** Two fingers on the page (`el` scrolls, `kutia()` is the page in it). While they move, the page only grows as a picture; when one lifts,
   *  `mbaroi(factor, anchor)` is told how many times it grew, and which spot of the page stands where on the screen. `kufijte()` gives the least
   *  and the most it may grow now. The browser's own zoom would blur the page and carry the capture pill away from its sentence. */
  function dyGishta(el, kutia, kufijte, mbaroi) {
    var g = null;
    function mesi(t) { return { x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2, d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) }; }
    el.addEventListener('touchstart', function (ev) {
      if (ev.touches.length !== 2) { if (ev.touches.length > 2 && ev.cancelable) ev.preventDefault(); return; }
      var k = kutia(), kuf = k && kufijte(); if (!kuf) return;
      if (ev.cancelable) ev.preventDefault();
      var m = mesi(ev.touches), b = k.getBoundingClientRect();
      if (!(m.d > 0 && b.width > 0 && b.height > 0)) return;
      g = { k: k, m: m, kuf: kuf, s: 1, x: m.x, y: m.y };
      k.style.transformOrigin = (m.x - b.left) + 'px ' + (m.y - b.top) + 'px'; k.style.willChange = 'transform';
    }, { passive: false });
    el.addEventListener('touchmove', function (ev) {
      if (!g || ev.touches.length < 2) return;
      if (ev.cancelable) ev.preventDefault();
      var m = mesi(ev.touches);
      g.s = Math.min(g.kuf[1], Math.max(g.kuf[0], m.d / g.m.d)); g.x = m.x; g.y = m.y;
      g.k.style.transform = 'translate(' + (m.x - g.m.x) + 'px,' + (m.y - g.m.y) + 'px) scale(' + g.s + ')';
    }, { passive: false });
    function fund(ev) {
      if (!g || ev.touches.length >= 2) return;
      var q = g, b = q.k.getBoundingClientRect(); g = null;
      var hiq = function () { q.k.style.transform = q.k.style.transformOrigin = q.k.style.willChange = ''; };
      if (!q.k.isConnected || !(b.width > 0 && b.height > 0)) { hiq(); return; }
      // The grown picture stays until the page is drawn again at its new size; when the size stays, it goes at once.
      if (!mbaroi(q.s, { x: q.x, y: q.y, sx: (q.x - b.left) / b.width, sy: (q.y - b.top) / b.height })) hiq();
    }
    el.addEventListener('touchend', fund); el.addEventListener('touchcancel', fund);
    return function () { return g !== null; };
  }

  rrenja.ngjPdf = {
    pastro: pastro, palexueshme: palexueshme, gjejFjaline: gjejFjaline, bashkoKutite: bashkoKutite, etiketat: etiketat, eshteShenje: eshteShenje, zgjeroKutite: zgjeroKutite, fjaletNeKuti: fjaletNeKuti,
    pikaESynimit: pikaESynimit, fotot: fotot, eshteVizatim: eshteVizatim, dekoderat: dekoderat, ZMADHIMI: ZMADHIMI, zmadhimiPas: zmadhimiPas, roja: roja, dyGishta: dyGishta
  };
})(typeof window !== 'undefined' ? window : globalThis);
