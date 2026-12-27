// The sentence around a selection ("Gjithë fjalinë", rule 132). Part of the reading page, before faqja.js (ndertimi.mjs); plain functions on
// text and on lists of lines, so they are tested without a browser.
(function (rrenja) {
  'use strict';
  var MAKS = 1000; // GJATESIA_MAKS_IDES in src/kontrata/depo.ts (a test compares them)
  var MBYLLES = '["\'\u201D\u2019\u00BB\u201C)\\]]';
  var SHKURTIMET = ['p.sh', 'psh', 'p', 'sh', 'z', 'zj', 'znj', 'dr', 'prof', 'nr', 'fq', 'bl', 'vëll', 'vol', 'shek', 'd.m.th', 'ing', 'av', 'mr', 'mrs', 'st', 'akad', 'shih', 'rev', 'capt', 'col', 'lieut', 'lt', 'sgt', 'messrs', 'gov', 'mme', 'mlle', 'mt', 'cf', 'e.g', 'i.e'];
  var TITUJT = ['Gen', 'Hon']; // only written so: "gen" and "hon" are Albanian words
  // Only before a number (f. 23, kap. 3, Sept. 1): "No." is an answer and "art." can end a sentence.
  var PARA_NUMRIT = ['f', 'ff', 'faq', 'kap', 'fig', 'dt', 'art', 'vj', 'no', 'nos', 'pp', 'ch', 'chap', 'sec', 'vols', 'ed', 'jan', 'feb', 'mar', 'apr', 'aug', 'sept', 'oct', 'nov', 'dec'];
  var SHKRONJE = /[\p{L}\p{N}]/u;

  function kandidatet(s) {
    var ku = {}, m, re = new RegExp('[.!?\u2026]+' + MBYLLES + '*(?=\\s|$)', 'g');
    while ((m = re.exec(s))) ku[m.index + m[0].length] = true;
    // Intl.Segmenter knows the stops of other scripts too; where it is missing the pattern above does alone
    try {
      if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
        var it = new Intl.Segmenter('sq', { granularity: 'sentence' }).segment(s)[Symbol.iterator](), x;
        while (!(x = it.next()).done) { var f = x.value.index + x.value.segment.replace(/\s+$/, '').length; if (f > 0) ku[f] = true; }
      }
    } catch (e) { /* the pattern's stops only */ }
    return Object.keys(ku).map(Number).sort(function (a, b) { return a - b; });
  }
  /** Does the text up to `p` really end a sentence there, with `pas` what follows? */
  function ndalese(para, pas) {
    var p = para.replace(new RegExp('(?:\\s|' + MBYLLES + ')+$'), '');
    if (!/[.!?\u2026\u3002\uFF01\uFF1F\u061F\u0964]$/.test(p)) return false;
    var tjetra = /^[^\p{L}\p{N}]*([\p{L}\p{N}])/u.exec(pas);
    if (tjetra && /\p{Ll}/u.test(tjetra[1])) return false; // „Eja!“ tha ai; p.sh. diçka; 12. shekulli
    if (!/[^.]\.$/.test(p)) return true;
    var fjala = /([\p{L}\p{N}.]+)\.$/u.exec(p);
    if (!fjala) return true;
    var w = fjala[1];
    if (SHKURTIMET.indexOf(w.toLowerCase()) >= 0 || TITUJT.indexOf(w) >= 0) return false;
    // a Roman number too (kap. IV); a lone "I" only after words that do not end a sentence themselves ("He said no. I had to go."),
    // and after the verb "kap" only when no other word goes on ("Mezi e kap. I hedh një sy.", but "kap. I të librit")
    var nr = /^[^\p{L}\p{N}]*(?:\d|([IVXLC]+)(?![\p{L}\p{N}]))/u.exec(pas);
    if (nr && PARA_NUMRIT.indexOf(w.toLowerCase()) >= 0 && (nr[1] !== 'I' || /^(ch|chap|vols|nos|pp|faq)$/i.test(w)
      || (/^kap$/i.test(w) && !/^[^\p{L}\p{N}]*I\s+(?!(?:i|e|të|së|dhe|ose|deri|nga|në|f|fq|faq|nr)(?!\p{L}))\p{Ll}/u.test(pas)))) return false;
    if (/^\p{Lu}$/u.test(w) || /^(\p{Lu}\.)+\p{Lu}$/u.test(w)) return false; // initials: M. Kadare, J. F. K.
    if (/^\d{1,3}$/.test(w) && p.length === w.length + 1) return false; // the number of a list item: "1. Hapi"
    return true;
  }
  /** Where the sentences of `s` begin and end: [[from, to)], without the spaces around them. */
  function fjalite(s) {
    var jashte = [], nga = 0;
    function shto(te) {
      var a = nga, b = te;
      while (a < b && /\s/.test(s.charAt(a))) a++;
      while (b > a && /\s/.test(s.charAt(b - 1))) b--;
      if (b > a) { jashte.push([a, b]); }
      nga = te;
    }
    kandidatet(s).forEach(function (f) { if (f > nga && f < s.length && ndalese(s.slice(0, f), s.slice(f))) shto(f); });
    shto(s.length);
    return jashte;
  }
  /** The text ends with the end of a sentence. */
  function mbaron(s) { return ndalese(String(s), ''); }
  /** The one sentence the selection [a, b) lies in, or null (nothing selected, or two sentences and more). `shkurter`: the sentence has
   *  letters or numbers that the selection does not. */
  function fjalia(s, a, b) {
    while (a < b && !SHKRONJE.test(s.charAt(a))) a++;
    while (b > a && !SHKRONJE.test(s.charAt(b - 1))) b--;
    if (a >= b) return null;
    var lista = fjalite(s);
    for (var i = 0; i < lista.length; i++) {
      var f = lista[i];
      if (a >= f[0] && a < f[1]) {
        if (b > f[1]) return null;
        return { nga: f[0], te: f[1], shkurter: SHKRONJE.test(s.slice(f[0], a)) || SHKRONJE.test(s.slice(b, f[1])), eFundit: i === lista.length - 1, ePare: i === 0 };
      }
    }
    return null;
  }
  /** Text as it is kept: soft hyphens out, spaces single. */
  function paster(s) { return String(s).replace(/\u00AD/g, '').replace(/\s+/g, ' ').trim(); }

  // ---- PDF: lines from the page's text items. `items`: pdf.js text items that have a string, in their order (the text layer has one div each).
  function mesore(a) { if (!a.length) return 0; var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.floor(b.length / 2)]; }
  function rreshtat(items) {
    var jashte = [], r = null;
    (items || []).forEach(function (it, i) {
      var s = String(it.str || ''), t = it.transform || [1, 0, 0, 1, 0, 0], x = t[4], y = t[5], h = it.height || Math.hypot(t[2], t[3]) || 1;
      if (s.trim()) {
        if (r && Math.abs(y - r.y) > 0.6 * Math.max(h, r.h)) r = null;
        if (!r) { r = { y: y, h: h, x0: x, x1: x + (it.width || 0), pjeset: [] }; jashte.push(r); }
        if (h > r.h) { r.h = h; r.y = y; }
        r.x0 = Math.min(r.x0, x); r.x1 = Math.max(r.x1, x + (it.width || 0));
        r.pjeset.push({ i: i, str: s, h: h });
      } else if (s && r) r.pjeset.push({ i: i, str: s, h: 0 });
      if (it.hasEOL) r = null;
    });
    return jashte;
  }
  function tekstiIRreshtit(r) { return r.pjeset.map(function (p) { return p.str; }).join(''); }
  var NUMER_FAQE = /^[^\p{L}\p{N}]*(\d{1,4}|[ivxlc]{1,7})[^\p{L}\p{N}]*$/iu;
  function celesi(r) { return tekstiIRreshtit(r).replace(/\d+/g, '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  /** The lines of the running text: without page numbers, running heads and feet, and small notes at the foot. `fqinje`: lines of the pages
   *  beside this one, when known (a head or foot repeats there at the same height). */
  function trupi(rr, fqinje) {
    if (!rr.length) return [];
    var sipas = rr.slice().sort(function (a, b) { return b.y - a.y; });
    var hapat = [];
    for (var i = 1; i < sipas.length; i++) { var d = sipas[i - 1].y - sipas[i].y; if (d > 0.5) hapat.push(d); }
    var hm = mesore(rr.map(function (r) { return r.h; })), hapi = Math.min(mesore(hapat), 1.8 * hm); // a page of few lines has no typical space
    var gjeresia = Math.max.apply(null, rr.map(function (r) { return r.x1; })) - Math.min.apply(null, rr.map(function (r) { return r.x0; }));
    var jashte = [];
    [[0, 1], [sipas.length - 1, -1]].forEach(function (skaji) {
      var k = skaji[0], drejt = skaji[1];
      for (var n = 0; n < 2 && sipas[k]; n++, k += drejt) {
        var r = sipas[k], tjetri = sipas[k + drejt], c = celesi(r);
        var numer = NUMER_FAQE.test(tekstiIRreshtit(r));
        var perseritet = c.length > 0 && (fqinje || []).some(function (f) { return f.some(function (x) { return Math.abs(x.y - r.y) <= r.h && celesi(x) === c; }); });
        var vecuar = n === 0 && tjetri && hapi > 0 && Math.abs(r.y - tjetri.y) > 1.8 * hapi && r.x1 - r.x0 < 0.7 * gjeresia && !mbaron(tekstiIRreshtit(r));
        if (!(numer || perseritet || vecuar)) break;
        jashte.push(r);
      }
    });
    // footnotes: the smaller lines at the very foot
    for (var j = sipas.length - 1; j >= 0; j--) {
      if (jashte.indexOf(sipas[j]) >= 0) continue;
      if (sipas[j].h < 0.88 * hm) jashte.push(sipas[j]); else break;
    }
    return rr.filter(function (r) { return jashte.indexOf(r) < 0; });
  }
  /** Paragraphs, headings and the like, told apart by the space above, the size of the letters and the indent. */
  function blloqet(rr) {
    var hapat = [];
    for (var i = 1; i < rr.length; i++) { var d = rr[i - 1].y - rr[i].y; if (d > 0.5) hapat.push(d); }
    var hapi = Math.min(mesore(hapat), 1.8 * mesore(rr.map(function (r) { return r.h; }))), anet = rr.map(function (r) { return r.x0; }).sort(function (a, b) { return a - b; }), x0 = anet[Math.floor(anet.length / 5)], x1 = Math.max.apply(null, rr.map(function (r) { return r.x1; }));
    var jashte = [], b = null;
    rr.forEach(function (r, i) {
      var p = rr[i - 1];
      var ri = !p || Math.max(r.h, p.h) > 1.18 * Math.min(r.h, p.h)
        || (hapi > 0 && p.y - r.y > 1.6 * hapi)
        || (r.x0 > x0 + 0.8 * r.h && r.x0 < x0 + 6 * r.h && p.x1 < x1 - 2 * r.h);
      if (ri) { b = { rreshtat: [], h: r.h, futur: r.x0 > x0 + 0.8 * r.h }; jashte.push(b); }
      b.rreshtat.push(r);
    });
    jashte.forEach(function (x) { var f = x.rreshtat[x.rreshtat.length - 1]; x.shkurter = f.x1 < x1 - 6 * f.h; });
    return jashte;
  }
  /** "Tiranë-" and "Prishtinë" on the next line: a pair of names broken at its own hyphen, which stays, with no space after it. */
  function cift(a, b) { return /\p{L}[-\u2010]\s*$/u.test(a) && /^\s*\p{Lu}/u.test(b); }
  /** One string from the block's lines, and for every character where it came from: [item, offset], or null for a space put between lines.
   *  A word broken at the end of a line is joined again; a small number raised after a word (a footnote mark) is left out. */
  function bashko(rr) {
    var s = '', ku = [];
    rr.forEach(function (r, nr) {
      if (nr > 0) {
        var vijon = /^[\s]*\p{Ll}/u.test(tekstiIRreshtit(r));
        if (vijon && /\p{L}[-\u2010\u00AD]\s*$/u.test(s)) { while (/\s$/.test(s)) { s = s.slice(0, -1); ku.pop(); } s = s.slice(0, -1); ku.pop(); }
        else if (cift(s, tekstiIRreshtit(r))) { while (/\s$/.test(s)) { s = s.slice(0, -1); ku.pop(); } }
        else if (!/\s$/.test(s)) { s += ' '; ku.push(null); }
      }
      r.pjeset.forEach(function (p, j) {
        if (j > 0 && p.h > 0 && p.h < 0.8 * r.h && /^\s*[\d*†‡]{1,3}\s*$/.test(p.str) && pasFjale(s)) return;
        for (var o = 0; o < p.str.length; o++) { s += /\s/.test(p.str.charAt(o)) ? ' ' : p.str.charAt(o); ku.push([p.i, o]); }
      });
    });
    return { s: s, ku: ku };
  }
  /** A small raised number after this is a note's mark; after a unit or a variable (m², x²) it is part of the text. */
  function pasFjale(s) { return /(\p{L}{3,}|[.,;:!?\u2026"\u201D\u00BB)])\s*$/u.test(s); }
  function ngjashem(a, b) { return Math.max(a, b) <= 1.18 * Math.min(a, b); }
  /** The sentence around a selection on a PDF page. `zgjedhur(item)` gives [from, to) of the item's selected characters, or null.
   *  `para`, `pas`: the blocks of the pages beside (null when there is no such page or it could not be read).
   *  Gives null (leave the selection as it is) or { teksti, shkurter, vazhdon: null|'para'|'pas'|'dyja', nga: [item, offset], te: [item, offset] }
   *  where `nga` and `te` (after the last character) are on this page. */
  function fjaliaPdf(blloqetKetu, zgjedhur, para, pas) {
    var gjetur = null, shume = false;
    var bashkuar = blloqetKetu.map(function (x) { return bashko(x.rreshtat); });
    var zgjedhurDiku = {};
    bashkuar.forEach(function (j, nr) {
      var a = -1, b = -1;
      j.ku.forEach(function (k, i) {
        if (!k) return;
        var z = zgjedhur(k[0]);
        if (z && k[1] >= z[0] && k[1] < z[1] && /\S/.test(j.s.charAt(i))) { if (a < 0) a = i; b = i + 1; }
      });
      if (a >= 0) { if (gjetur) shume = true; gjetur = { nr: nr, a: a, b: b }; zgjedhurDiku[nr] = true; }
    });
    if (!gjetur || shume) return null;
    var bl = blloqetKetu[gjetur.nr], j = bashkuar[gjetur.nr], f = fjalia(j.s, gjetur.a, gjetur.b);
    if (!f) return null;
    var teksti = j.s.slice(f.nga, f.te), shkurter = f.shkurter, perpara = false, mbrapa = false;
    // carried on to the next page: the last sentence of the last block, with no stop
    if (gjetur.nr === blloqetKetu.length - 1 && f.eFundit && !mbaron(teksti) && pas && pas.length) {
      var tj = pas[0], tjT = bashko(tj.rreshtat).s, vogel = /^\s*\p{Ll}/u.test(tjT);
      if (ngjashem(tj.h, bl.h) && !tj.futur && (vogel || !bl.shkurter)) {
        var fj = fjalite(tjT);
        if (fj.length) {
          var pjesa = tjT.slice(fj[0][0], fj[0][1]);
          if (!mbaron(pjesa)) return null; // it runs on further than the next page: no half sentence
          teksti = lidh(teksti, pjesa); perpara = true; shkurter = true;
        }
      }
    }
    // begun on the page before: the first sentence of the first block, when that page ends in the middle of one
    if (gjetur.nr === 0 && f.ePare && !bl.futur && para && para.length) {
      var p = para[para.length - 1], pT = bashko(p.rreshtat).s, fillonVogel = /^\s*\p{Ll}/u.test(j.s);
      if (ngjashem(p.h, bl.h) && !mbaron(pT) && (fillonVogel || !p.shkurter)) {
        var pf = fjalite(pT);
        // it must begin on that page: after a stop there, or at the start of a paragraph
        if (pf.length && (pf.length > 1 || p.futur || para.length > 1)) {
          var bishti = pf[pf.length - 1];
          teksti = lidh(pT.slice(bishti[0], bishti[1]), teksti); mbrapa = true; shkurter = true;
        }
      }
    }
    teksti = paster(teksti);
    if (teksti.length > MAKS) return null;
    var i0 = f.nga; while (i0 < f.te && !j.ku[i0]) i0++;
    var i1 = f.te - 1; while (i1 > i0 && !j.ku[i1]) i1--;
    return { teksti: teksti, shkurter: shkurter, vazhdon: mbrapa && perpara ? 'dyja' : perpara ? 'pas' : mbrapa ? 'para' : null, nga: j.ku[i0], te: [j.ku[i1][0], j.ku[i1][1] + 1] };
  }
  function lidh(a, b) {
    return /\p{L}[-\u2010\u00AD]\s*$/u.test(a) && /^\s*\p{Ll}/u.test(b) ? a.replace(/[-\u2010\u00AD]\s*$/, '') + b.replace(/^\s+/, '') : a.replace(/\s+$/, '') + (cift(a, b) ? '' : ' ') + b.replace(/^\s+/, '');
  }

  rrenja.ngjFjalia = { MAKS: MAKS, pasFjale: pasFjale, fjalite: fjalite, fjalia: fjalia, mbaron: mbaron, paster: paster, rreshtat: rreshtat, trupi: trupi, blloqet: blloqet, bashko: bashko, fjaliaPdf: fjaliaPdf };
})(typeof window !== 'undefined' ? window : globalThis);
