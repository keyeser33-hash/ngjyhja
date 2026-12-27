// Reader page: runs inside a WebView (phones) or an iframe (web). Talks to the app with JSON strings.
// App -> page: window.__nga(msg). Page -> app: ReactNativeWebView.postMessage or parent.postMessage.
(function () {
  'use strict';
  var pdfEl = document.getElementById('pdf');
  var epubEl = document.getElementById('epub');
  var pjesetE = [];
  var gjendja = { fatalDerguar: false, lloji: null, pdf: null, faqja: 1, gjithsej: 0, libri: null, rendition: null, vizatimi: 0, pamja: null, zmadhimiVizatuar: 0, nrTemes: 0, vendetGati: false, zgjedhjeDerguar: false, shenjatMia: [], shenjatPritura: null, hapur: false, pritFillestar: false, levizi: false, nrLevizjes: 0, heshtNr: 0, ecuriaKoha: 0, rreshqiti: false, prapa: false, cfiLargu: null, spiranca: null, kercimi: null, ofruar: null, plote: null, nrZgjedhjes: 0, tekstet: {}, pdfTekst: null, pritAnet: false, pritVizatuar: false, kutite: {}, faktori: null, fillimiAnash: 0, faqjaVizatuar: 0, lidhja: null, kapitujt: null, prekjaKoha: 0, synimiTani: null, nrPermases: 0, mbajtur: {}, licencaNr: null, fundi: 1, pjeset: null };

  // Web iframe (srcDoc) shares the parent's origin; '*' only when that origin is opaque.
  function nxenesiOrigjina() { return window.origin && window.origin !== 'null' ? window.origin : '*'; }
  function dergo(m) {
    var s = JSON.stringify(m);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
    else if (window.parent !== window) window.parent.postMessage(s, nxenesiOrigjina());
  }
  function tekstiGabimit(e) { return String((e && e.message) || e); }
  // fatal: the book could not be shown (only before it opened, or the opening page itself). The screen closes the book onto the error page.
  // Only the first one is sent: later echoes of the same failure (epub.js rejects in several places) must not replace its message.
  function fatal(e) { if (gjendja.fatalDerguar) return; gjendja.fatalDerguar = true; dergo({ t: 'gabim', mesazhi: tekstiGabimit(e) }); }
  // everything else: once the book is open a background error must never close it; the screen only logs it.
  function gabim(e) {
    var t = tekstiGabimit(e);
    if (/ResizeObserver loop/.test(t)) return;
    if (gjendja.hapur) dergo({ t: 'shenim', mesazhi: t }); else fatal(e);
  }
  function shenim(e) { var t = tekstiGabimit(e); if (!/ResizeObserver loop/.test(t)) dergo({ t: 'shenim', mesazhi: t }); }
  window.addEventListener('error', function (ev) { gabim(ev.message || ev.error); });
  window.addEventListener('unhandledrejection', function (ev) { gabim(ev.reason); });
  // progress while a big book is parsed: the app restarts its open timer on it (at most twice a second)
  function ecuria() { var k = Date.now(); if (k - gjendja.ecuriaKoha < 500) return; gjendja.ecuriaKoha = k; dergo({ t: 'ecuria' }); }

  function nga64(b64) {
    var bin = atob(b64), n = bin.length, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return u;
  }

  // ---- selection: PDF sends {zgjedhja} (EPUB sends it from rendition 'selected'); an emptied selection sends {zgjedhja_hiqet} (main document and every EPUB content document)
  // Concept 6: the box around the selection (`kuti`), in this page's viewport pixels, so the app can put the capture pill next to the sentence.
  // A selection inside an EPUB frame is moved by the frame's own place on the page. Anything that cannot be measured sends no box.
  function kutiaEZgjedhjes(w) {
    try {
      var s = w.getSelection();
      if (!s || s.rangeCount < 1) return null;
      var r = s.getRangeAt(0);
      if (!r || typeof r.getBoundingClientRect !== 'function') return null;
      var b = r.getBoundingClientRect();
      if (!b || !(b.width > 0 || b.height > 0)) return null;
      b = pjesaNeEkran(w, r, b);
      var dx = 0, dy = 0;
      if (w !== window) {
        var fe = w.frameElement;
        if (!fe) return null;
        var fb = fe.getBoundingClientRect(); dx = fb.left; dy = fb.top;
      }
      var k = { x: Math.round(b.left + dx), y: Math.round(b.top + dy), w: Math.round(b.width), h: Math.round(b.height) };
      return isFinite(k.x) && isFinite(k.y) && isFinite(k.w) && isFinite(k.h) ? k : null;
    } catch (e) { return null; }
  }
  // A sentence that runs into the next page of an EPUB chapter has a box as wide as both: the box is then of what is on the screen.
  function pjesaNeEkran(w, r, b) {
    try {
      if (w === window || !w.frameElement || typeof r.getClientRects !== 'function') return b;
      var dx = w.frameElement.getBoundingClientRect().left, gj = window.innerWidth;
      if (b.left + dx >= -1 && b.right + dx <= gj + 1) return b;
      var ne = [].filter.call(r.getClientRects(), function (c) { var x = c.left + dx + c.width / 2; return x >= 0 && x <= gj; });
      if (!ne.length) return b;
      var l = Math.min.apply(null, ne.map(function (c) { return c.left; })), t = Math.min.apply(null, ne.map(function (c) { return c.top; }));
      var d = Math.max.apply(null, ne.map(function (c) { return c.right; })), f = Math.max.apply(null, ne.map(function (c) { return c.bottom; }));
      return { left: l, top: t, width: d - l, height: f - t };
    } catch (e) { return b; }
  }
  function dergoZgjedhjen(teksti, faqja, cfi, w, shtese) {
    var m = { t: 'zgjedhja', teksti: teksti, faqja: faqja, cfi: cfi };
    if (shtese && shtese.fjalia) m.fjalia = true;
    if (shtese && shtese.vazhdon) m.vazhdon = shtese.vazhdon;
    if (shtese && shtese.palexueshme) m.palexueshme = true; // a PDF whose letters mean nothing: the app says so instead of keeping them
    var k = kutiaEZgjedhjes(w);
    if (k) m.kuti = k;
    gjendja.zgjedhjeDerguar = true;
    dergo(m);
  }
  function zgjedhjaPdf() {
    var s = String(window.getSelection() || '').trim(), nr = ++gjendja.nrZgjedhjes;
    if (s.length === 0) {
      gjendja.ofruar = null; gjendja.plote = null;
      if (gjendja.zgjedhjeDerguar) { gjendja.zgjedhjeDerguar = false; dergo({ t: 'zgjedhja_hiqet' }); }
      return;
    }
    if (ePlota(s, window)) return;
    gjendja.plote = null;
    if (gjendja.ofruar && gjendja.ofruar.selekt !== s) gjendja.ofruar = null; // the same selection scrolled keeps its offer meanwhile
    var faqja = gjendja.faqja;
    if (mbiFaqe && mbiFaqe.palexueshme(s)) { gjendja.ofruar = null; dergoZgjedhjen(pastroPdf(s), faqja, null, window, { palexueshme: true }); return; }
    analizoPdf().catch(function (e) { shenim(e); return null; }).then(function (a) {
      if (nr !== gjendja.nrZgjedhjes || faqja !== gjendja.faqja) return; // another selection or page since
      gjendja.ofruar = a ? { selekt: s, w: window, range: a.range, teksti: a.teksti, faqja: a.faqja, cfi: null, vazhdon: a.vazhdon } : null;
      dergoZgjedhjen(pastroPdf(s), faqja, null, window, a ? { fjalia: true, vazhdon: a.vazhdon } : null); // `s` itself stays as it is: it is compared
    });
  }
  // ---- "Gjithë fjalinë" (rule 132). `ofruar`: the sentence around the last selection that was shorter than it. `plote`: after the app asked
  // for it, so that the same selection is reported with the whole text (which may include words of the page beside, or leave out a note's mark).
  function ePlota(selekt, w) {
    var p = gjendja.plote;
    if (!p || p.selekt !== selekt || p.w !== w) return false;
    dergoZgjedhjen(p.teksti, p.faqja, p.cfi, w, { vazhdon: p.vazhdon });
    return true;
  }
  function gjitheFjalia() {
    var o = gjendja.ofruar;
    if (!o) return;
    gjendja.ofruar = null;
    var w = o.w, sel = w.getSelection();
    var kuti = null; try { kuti = epubEl.querySelector('.epub-container'); } catch (e) { kuti = null; }
    var vendi = kuti ? kuti.scrollLeft : 0;
    sel.removeAllRanges(); sel.addRange(o.range);
    if (kuti) kuti.scrollLeft = vendi; // the page on screen stays where it is
    var cfi = o.contents ? o.contents.cfiFromRange(o.range) : o.cfi;
    gjendja.nrZgjedhjes++;
    gjendja.plote = { selekt: String(sel).trim(), w: w, teksti: o.teksti, faqja: o.faqja, cfi: cfi, vazhdon: o.vazhdon };
    ePlota(gjendja.plote.selekt, w);
  }
  function tekstiIFaqes(n) {
    if (n < 1 || n > gjendja.gjithsej) return Promise.resolve(null);
    if (!gjendja.tekstet[n]) {
      gjendja.tekstet[n] = gjendja.pdf.getPage(n).then(function (f) { return f.getTextContent(); }).then(function (t) {
        return (t.items || []).filter(function (x) { return x.str !== undefined; });
      });
      gjendja.tekstet[n].catch(function () { delete gjendja.tekstet[n]; });
    }
    return gjendja.tekstet[n];
  }
  async function analizoPdf() {
    var F = window.ngjFjalia, sel = window.getSelection(), n = gjendja.faqja, divs = gjendja.pdfTekst && gjendja.pdfTekst.n === n ? gjendja.pdfTekst.divs : null;
    if (!F || !divs || !sel || sel.rangeCount < 1) return null;
    var range = sel.getRangeAt(0).cloneRange();
    var faqet = await Promise.all([n - 1, n, n + 1].map(function (k) { return tekstiIFaqes(k).catch(function () { return null; }); }));
    var ketu = faqet[1];
    if (!ketu || ketu.length !== divs.length) return null; // the layer and the text do not match: leave the selection as it is
    var rr = faqet.map(function (x) { return x ? F.rreshtat(x) : null; });
    function blloqe(i) { return rr[i] ? F.blloqet(F.trupi(rr[i], rr.filter(function (x, j) { return j !== i && x; }))) : null; }
    var zgjedhur = function (i) {
      var t = divs[i] && divs[i].firstChild;
      if (!t || !range.intersectsNode(t)) return null;
      return [t === range.startContainer ? range.startOffset : 0, t === range.endContainer ? range.endOffset : t.length];
    };
    var a = F.fjaliaPdf(blloqe(1), zgjedhur, blloqe(0), blloqe(2));
    if (!a || !a.shkurter) return null;
    var nga = divs[a.nga[0]] && divs[a.nga[0]].firstChild, te = divs[a.te[0]] && divs[a.te[0]].firstChild;
    if (!nga || !te) return null;
    var r = document.createRange(); r.setStart(nga, a.nga[1]); r.setEnd(te, a.te[1]);
    // begun on the page before: the idea belongs to that page
    return { range: r, teksti: pastroPdf(a.teksti), vazhdon: a.vazhdon, faqja: a.vazhdon === 'para' || a.vazhdon === 'dyja' ? n - 1 : n };
  }
  function pastroPdf(s) { return window.ngjPdf ? window.ngjPdf.pastro(s) : s; }
  // EPUB: the paragraph around the selection, as one string with each character's node. Notes' marks are left out; <br> is a space.
  var BLLOK = /^(p|li|h[1-6]|blockquote|div|td|th|dd|dt|pre|figcaption|caption|section|article|body|aside|header|footer|table|tr|ul|ol|dl|figure|nav)$/i;
  function eshteShenjeShenimi(e) {
    var lloji = (e.getAttribute('epub:type') || '') + ' ' + (e.getAttribute('role') || '');
    if (/noteref|pagebreak/.test(lloji)) return true;
    var emri = e.localName;
    if (!((emri === 'sup' || (emri === 'a' && e.querySelector('sup'))) && /^[\s[({]*(\d{1,4}|[*†‡§]+)[\s\])}]*$/.test(e.textContent || ''))) return false;
    // a number that is no link and follows a unit or a variable is part of the text (m², x²)
    return emri === 'a' || !!e.querySelector('a') || (e.parentNode && e.parentNode.localName === 'a') || window.ngjFjalia.pasFjale((e.previousSibling && e.previousSibling.textContent) || '');
  }
  function bllokuI(nyja) {
    var e = nyja.nodeType === 1 ? nyja : nyja.parentNode;
    while (e && e.parentNode && e.parentNode.nodeType === 1 && !BLLOK.test(e.localName)) e = e.parentNode;
    return e;
  }
  function analizoEpub(contents, range) {
    var F = window.ngjFjalia;
    if (!F) return null;
    var doc = contents.document, bl = bllokuI(range.startContainer);
    if (!bl || bllokuI(range.endContainer) !== bl) return null;
    var s = '', ku = [], mbaroi = false, a = -1, b = -1;
    function prish() { if (a >= 0) mbaroi = true; else { s = ''; ku = []; } } // another paragraph inside this one
    (function ec(e) {
      for (var n = e.firstChild; n && !mbaroi; n = n.nextSibling) {
        if (n.nodeType === 3) {
          var zg = range.intersectsNode(n), o0 = n === range.startContainer ? range.startOffset : 0, o1 = n === range.endContainer ? range.endOffset : n.data.length;
          for (var o = 0; o < n.data.length; o++) {
            var c = n.data.charAt(o);
            s += /\s/.test(c) ? ' ' : c; ku.push([n, o]);
            if (zg && o >= o0 && o < o1 && /\S/.test(c)) { if (a < 0) a = s.length - 1; b = s.length; }
          }
        } else if (n.nodeType === 1) {
          var emri = n.localName;
          if (emri === 'br') { if (n.previousSibling && n.previousSibling.localName === 'br') prish(); else { s += ' '; ku.push(null); } }
          else if (/^(script|style|rt|rp)$/.test(emri) || eshteShenjeShenimi(n)) continue;
          else if (BLLOK.test(emri)) { prish(); if (!mbaroi) { ec(n); prish(); } }
          else ec(n);
        }
      }
    })(bl);
    if (a < 0) return null;
    var f = F.fjalia(s, a, b);
    if (!f || !f.shkurter) return null;
    var teksti = F.paster(s.slice(f.nga, f.te));
    if (teksti.length > F.MAKS) return null;
    var i0 = f.nga; while (i0 < f.te && !ku[i0]) i0++;
    var i1 = f.te - 1; while (i1 > i0 && !ku[i1]) i1--;
    var r = doc.createRange(); r.setStart(ku[i0][0], ku[i0][1]); r.setEnd(ku[i1][0], ku[i1][1] + 1);
    return { range: r, teksti: teksti };
  }
  // Does the sentence begin on the page before this one, or run on to the next? Told by where its lines stand, page beside page in one frame.
  function vazhdimiEpub(range, w) {
    try {
      var dx = w.frameElement.getBoundingClientRect().left, gj = window.innerWidth, majtas = false, djathtas = false;
      [].forEach.call(range.getClientRects(), function (c) { if (c.width < 1) return; var x = c.left + dx + c.width / 2; if (x < 0) majtas = true; else if (x > gj) djathtas = true; });
      var rtl = w.document.documentElement.style.direction === 'rtl', para = rtl ? djathtas : majtas, pas = rtl ? majtas : djathtas; // Arabic pages go the other way
      return para && pas ? 'dyja' : pas ? 'pas' : para ? 'para' : undefined;
    } catch (e) { return undefined; }
  }
  function zgjedhjaEpub(cfiRange, contents) {
    var w = contents.window, sel = w.getSelection(), s = String(sel || '').trim();
    if (s.length === 0) return;
    if (ePlota(s, w)) return;
    gjendja.plote = null; gjendja.ofruar = null;
    var a = null;
    try { if (sel.rangeCount > 0) a = analizoEpub(contents, sel.getRangeAt(0)); } catch (e) { shenim(e); }
    if (a) gjendja.ofruar = { selekt: s, w: w, contents: contents, range: a.range, teksti: a.teksti, faqja: null, cfi: cfiRange, vazhdon: vazhdimiEpub(a.range, w) };
    dergoZgjedhjen(s, null, cfiRange, w, a ? { fjalia: true } : null);
  }
  var kohaZgjedhjes = null;
  document.addEventListener('selectionchange', function () {
    if (gjendja.lloji !== 'pdf') return;
    clearTimeout(kohaZgjedhjes);
    kohaZgjedhjes = setTimeout(zgjedhjaPdf, 350);
  });
  // a PDF page taller than the screen (or zoomed) scrolls: the sentence moves, so its box is sent again (at most every 120 ms);
  // with nothing selected the app only learns that the page moved (once per scroll), so nothing stays pinned to the old place
  var kohaRrotullimit = null, rrotullimiIFundit = 0;
  pdfEl.addEventListener('scroll', function () {
    if (gjendja.lloji !== 'pdf') return;
    if (gjendja.zgjedhjeDerguar) {
      if (kohaRrotullimit === null) kohaRrotullimit = setTimeout(function () { kohaRrotullimit = null; if (gjendja.zgjedhjeDerguar) zgjedhjaPdf(); }, 120);
      return;
    }
    var k = Date.now();
    if (k - rrotullimiIFundit > 400) dergo({ t: 'rrotulloi' });
    rrotullimiIFundit = k;
  }, { passive: true });
  // EPUB content documents: the same debounce, and only after a selection was reported (no echo of the app's own clearing)
  function ndiqZgjedhjenEBrendshme(doc) {
    var koha = null;
    doc.addEventListener('selectionchange', function () {
      clearTimeout(koha);
      koha = setTimeout(function () {
        var bosh = true;
        try { bosh = String((doc.defaultView || window).getSelection() || '').trim().length === 0; } catch (e) { /* treat as empty */ }
        if (bosh && gjendja.zgjedhjeDerguar) { gjendja.zgjedhjeDerguar = false; dergo({ t: 'zgjedhja_hiqet' }); }
      }, 350);
    });
  }
  // clear the selection everywhere; the page does not echo it back as 'zgjedhja_hiqet' (the app already knows)
  function pastroZgjedhjen() {
    gjendja.zgjedhjeDerguar = false; gjendja.ofruar = null; gjendja.plote = null; gjendja.nrZgjedhjes++;
    try { var s = window.getSelection(); if (s) s.removeAllRanges(); } catch (e) { /* nothing to clear */ }
    try {
      var cs = gjendja.rendition && gjendja.rendition.getContents ? [].concat(gjendja.rendition.getContents()) : [];
      cs.forEach(function (c) { try { var w = c && c.window; if (w && w.getSelection()) w.getSelection().removeAllRanges(); } catch (e) { /* frame gone */ } });
    } catch (e) { /* nothing to clear */ }
  }

  // ---- highlights: the app sends the complete list; what this page added before is replaced
  function aplikoShenjat(lista) {
    if (gjendja.lloji === 'pdf') { pdfTani.shenjat = Array.isArray(lista) ? lista : []; if (mbiFaqe) mbiFaqe.vizatoShenjat(); if (pdfTani.pritet && !pdfTani.synimi) raportoPdf(true); return; }
    if (!gjendja.rendition) { gjendja.shenjatPritura = lista; return; }
    gjendja.shenjatPritura = null;
    var ann = gjendja.rendition.annotations;
    (gjendja.shenjatMia || []).forEach(function (cfi) { try { ann.remove(cfi, 'highlight'); } catch (e) { /* already gone */ } });
    gjendja.shenjatMia = [];
    if (!Array.isArray(lista)) return;
    var keq = 0, vizatuar = {};
    lista.forEach(function (x) {
      if (!x || typeof x.cfi !== 'string' || !x.cfi || typeof x.ngjyra !== 'string') return;
      // One mark per sentence: epub.js knows a mark by its place alone, so of two on one place it could take away only the last.
      if (vizatuar[x.cfi]) return;
      vizatuar[x.cfi] = true;
      try {
        ann.highlight(x.cfi, { id: String(x.id || '') }, null, 'shenja-ngjyhja', { fill: x.ngjyra, 'fill-opacity': '0.3', 'mix-blend-mode': 'normal' });
        gjendja.shenjatMia.push(x.cfi);
      } catch (e) { keq++; }
    });
    if (keq > 0) shenim('Nënvizimi: ' + keq + ' CFI nuk u pranuan');
  }

  // ---- look: the app sends {t:'pamja'} (theme colours, font size, PDF zoom, reduced motion) before the book and whenever it changes
  function zmadhimi() { return gjendja.pamja && gjendja.pamja.zmadhimi >= 1 ? gjendja.pamja.zmadhimi : 1; }
  function aplikoPamjen(m) {
    gjendja.pamja = m;
    var r = document.documentElement.style, n = m.ngjyrat || {};
    r.setProperty('--fonu', n.fonu || 'transparent'); r.setProperty('--teksti', n.teksti || 'inherit');
    r.setProperty('--vija', n.vija || 'transparent');
    if (m.zgjedhja) r.setProperty('--zgjedhja', m.zgjedhja);
    document.body.classList.toggle('erret', m.tema === 'erret');
    document.body.classList.toggle('paanim', !!m.paAnimacion);
    gjendja.pritAnet = m.pritAnet === true;
    pdfEl.classList.toggle('zmadhuar', zmadhimi() > 1.001);
    if (gjendja.lloji === 'epub' && gjendja.rendition) pamjaEpub(true);
    else if (gjendja.lloji === 'pdf' && gjendja.pdf) {
      if (pdfTani.kerkuar && (Math.abs(zmadhimi() - pdfTani.kerkuar.zm) > 0.001 || gjendja.pritAnet !== pdfTani.kerkuar.prit)) rivizato(); else if (mbiFaqe) mbiFaqe.vizatoFotot();
    }
  }
  // Literata (embedded as data: URLs by ndertimi.mjs) must reach each content document epub.js renders in its iframe: no network.
  function futShkronjat(contents) {
    try {
      if (typeof SHKRONJAT_CSS !== 'string' || !SHKRONJAT_CSS) return;
      if (contents.document && contents.document.getElementById('epubjs-inserted-css-shkronjat-literata')) return; // once: a second copy would load the fonts again
      contents.addStylesheetCss(SHKRONJAT_CSS, 'shkronjat-literata');
    } catch (e) { shenim(e); }
  }
  // epub.js lays a book frame out before Literata has loaded in it; when the font arrives the text reflows and the page on screen
  // no longer holds the place (14 pages off in a long chapter, MESIMET 71). So: wait for the fonts of the frames on screen
  // (at most `ms`), let epub.js measure the frame again, then show the same place once more. A page turn in between cancels it.
  function priteShkronjat(ms) {
    var cs = []; try { cs = [].concat(gjendja.rendition.getContents() || []); } catch (e) { cs = []; }
    var pritjet = [];
    cs.forEach(function (c) {
      var d = c && c.document, f = d && d.fonts;
      if (!f || typeof f.load !== 'function') return;
      futShkronjat(c);
      var gati = false; try { gati = f.status === 'loaded' && f.check('1em Literata'); } catch (e) { gati = false; }
      if (gati) return;
      pritjet.push(f.load('1em Literata').then(function () { return f.ready; }));
    });
    if (!pritjet.length) return Promise.resolve(false);
    var mbaroi = Promise.all(pritjet).then(function () { return true; }, function () { return true; });
    return Promise.race([mbaroi, new Promise(function (r) { setTimeout(function () { r(true); }, ms); })]);
  }
  function pasKuadrit() {
    return new Promise(function (r) {
      var u = false; function f() { if (!u) { u = true; r(); } }
      try { requestAnimationFrame(function () { requestAnimationFrame(f); }); } catch (e) { /* timer below */ }
      setTimeout(f, 150);
    });
  }
  async function mbajVendin(cfi) {
    var rend = gjendja.rendition, nr = gjendja.nrLevizjes;
    if (!cfi || !rend) return;
    if (!(await priteShkronjat(2000))) return;
    await pasKuadrit();
    if (nr !== gjendja.nrLevizjes || rend !== gjendja.rendition) return; // the reader turned a page meanwhile: that is the place now
    gjendja.prapa = false; // the page's own place again, whatever the reflow did to the scroll
    await rend.display(cfi);
  }
  // Tables wider than the page are made to fit it (stilet.js), measured when the chapter is laid out, when Literata has arrived and at every new size.
  function ngushtoTabelat(contents) {
    try {
      if (!contents || !contents.document || !window.ngjStilet || !window.ngjStilet.ngushtoTabelat(contents.document)) return;
      if (contents.resizeCheck) contents.resizeCheck(); // more pages or fewer: epub.js does not see it by itself
      gjendja.rendition.views().forEach(function (v) { if (v && v.pane) v.pane.render(); }); // the marks follow the words
    } catch (e) { shenim(e); }
  }
  function matFotot(contents) { try { if (contents && contents.document && window.ngjStilet && window.ngjStilet.matFotot) window.ngjStilet.matFotot(contents.document); } catch (e) { shenim(e); } }
  function pamjaEpub(ruajVendin) {
    var m = gjendja.pamja, rend = gjendja.rendition;
    if (!m || !rend) return;
    // epub.js adds a theme's style sheet to a book frame once and never refreshes it, and a later sheet wins over an earlier one:
    // a fresh name for every change is what makes switching back to an earlier theme work.
    var n = m.ngjyrat || {}, emri = 't-' + m.tema + '-' + (++gjendja.nrTemes), madh = Math.round(m.shkronjat) + '%';
    var rregulla = {
      // the size chosen here, for the page and as a measure for the book's own sizes (stilet.js)
      'html': { background: n.fonu + ' !important', 'touch-action': 'pan-y', '--ngj-madh': madh, '--ngj-baza': parseInt(madh, 10) / 100 + 'rem' },
      'body': { 'touch-action': 'pan-y', background: n.fonu + ' !important', color: n.teksti + ' !important', 'font-family': 'Literata, Georgia, serif', 'line-height': '1.5', padding: '0 4px' },
      'p, div, span, li, h1, h2, h3, h4, h5, h6, blockquote, em, strong': { color: n.teksti + ' !important' },
      'a': { color: n.teksti + ' !important' },
      '::selection': { background: m.zgjedhja || 'Highlight' }
    };
    // Black lines on no ground of their own (a diagram, a formula) would vanish at night: they stand on a ground as light as the letters, no larger
    // than the picture itself (stilet.js, matFotot). What an svg draws in the colour of the text (a formula) is then dark. A photograph has no such ground.
    if (m.tema === 'erret') {
      rregulla['img:not([data-ngj-foto])'] = { background: 'linear-gradient(' + n.teksti + ',' + n.teksti + ') center/var(--ngj-foto,100% 100%) no-repeat content-box' };
      rregulla['svg:not([data-ngj-foto])'] = { background: n.teksti, color: n.fonu + ' !important' };
      rregulla['svg:not([data-ngj-foto]) *'] = { color: 'inherit !important' };
    }
    epubEl.style.background = n.fonu || '';
    var cfi = null;
    if (ruajVendin) {
      cfi = fillimiFaqes(rend.currentLocation());
      // Several steps of the size in a row hold the same place: the page that shows it starts a little before it, and from there each step would slide back.
      if (gjendja.spiranca && gjendja.spiranca.nr === gjendja.nrLevizjes) cfi = gjendja.spiranca.cfi;
    }
    rend.themes.register(emri, rregulla);
    rend.themes.select(emri);
    var ndryshoi = gjendja.madhEpub !== madh;
    gjendja.madhEpub = madh;
    rend.themes.fontSize(madh);
    if (ndryshoi && window.ngjStilet) [].concat(rend.getContents() || []).forEach(ngushtoTabelat);
    if (m.tema === 'erret') [].concat(rend.getContents() || []).forEach(matFotot);
    // a new font size re-flows the pages: come back to the same place
    if (ruajVendin && ndryshoi && cfi) {
      gjendja.spiranca = { cfi: cfi, nr: gjendja.nrLevizjes };
      // a failure here must not tear the book down: try once more, then only note it
      Promise.resolve().then(function () { return rend.display(cfi); }).catch(function () { return rend.display(cfi); }).catch(shenim);
    }
  }

  // ---- page turning: tap on the left or right edge, or a horizontal swipe. Long press and selection are left alone.
  function ktheFaqen(drejt) {
    if (gjendja.lloji === 'pdf') {
      var n = gjendja.faqja + (drejt === 'para' ? 1 : -1);
      if (n < 1 || n > gjendja.gjithsej) { dergo({ t: 'skaj', drejt: drejt }); return; }
      shkoPdf(n).catch(shenim);
    } else if (gjendja.rendition) {
      var rend = gjendja.rendition, nr = ++gjendja.nrLevizjes;
      var lPara = null; try { lPara = rend.currentLocation(); } catch (e) { lPara = null; }
      gjendja.levizi = true; gjendja.prapa = false;
      Promise.resolve(drejt === 'para' ? rend.next() : rend.prev()).then(function () {
        // going back into the chapter before lands on its last page, laid out before Literata arrived: hold that page through the reflow
        if (nr !== gjendja.nrLevizjes) return;
        var l = rend.currentLocation(), cfi = fillimiFaqes(l);
        if (njesojVendi(l, lPara)) { dergo({ t: 'skaj', drejt: drejt }); return; }
        return mbajVendin(cfi);
      }).catch(shenim);
    }
  }
  function lidhGjestet(doc) {
    var d = null;
    function selektuar() { try { return String((doc.defaultView || window).getSelection() || '').length > 0; } catch (e) { return false; } }
    function xKryesore(ev) {
      var x = ev.clientX, w = doc.defaultView;
      try { if (w && w !== window && w.frameElement) x += w.frameElement.getBoundingClientRect().left; } catch (e) { /* keep x */ }
      return x;
    }
    doc.addEventListener('pointerdown', function (ev) {
      // a finger on the page is a sign of the reader, also when it turns nothing: the screen stays on and the time counts (at most every 10 s)
      var kp = Date.now(); if (gjendja.hapur && kp - gjendja.prekjaKoha >= 10000) { gjendja.prekjaKoha = kp; dergo({ t: 'prekje' }); }
      if (ev.isPrimary === false || (ev.pointerType === 'mouse' && ev.button !== 0)) { d = null; return; }
      d = { x: ev.clientX, y: ev.clientY, t: Date.now(), zgj: selektuar() };
    }, true);
    doc.addEventListener('pointercancel', function () { d = null; }, true);
    doc.addEventListener('pointerup', function (ev) {
      var q = d; d = null;
      if (!q || q.zgj || selektuar()) return;
      var dx = ev.clientX - q.x, dy = ev.clientY - q.y, dt = Date.now() - q.t;
      var gjer = window.innerWidth || 1;
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && dt < 450) {
        if (ev.target && ev.target.closest && ev.target.closest('a[href]')) return; // a link near the edge is followed, it does not turn the page too
        if (gjendja.lloji === 'pdf' && mbiFaqe && mbiFaqe.prekLidhjen(ev.clientX, ev.clientY)) return; // nor does a tap right beside a note's small number
        var x = xKryesore(ev);
        if (x < gjer * 0.25) ktheFaqen('mbrapa'); else if (x > gjer * 0.75) ktheFaqen('para');
      } else if (Math.abs(dx) >= 48 && Math.abs(dx) > 1.6 * Math.abs(dy) && dt < 800) {
        if (gjendja.lloji === 'pdf' && zmadhimi() > 1.001) return; // a zoomed page pans sideways; buttons and edge taps still turn it
        ktheFaqen(dx < 0 ? 'para' : 'mbrapa');
      }
    }, true);
  }
  lidhGjestet(document);
  var kohaMadhesise = null;
  window.addEventListener('resize', function () {
    if (gjendja.lloji !== 'pdf' || !gjendja.pdf) return;
    clearTimeout(kohaMadhesise);
    // Only another width lays the page out again. A lower or taller reading area (the first advice closed, a title in two lines, the keyboard)
    // shows the same lines, and drawing them again would only hold everything up.
    kohaMadhesise = setTimeout(function () { if (!pdfTani.kerkuar || pdfEl.clientWidth !== pdfTani.kerkuar.gj) rivizato(); }, 200);
  });

  // ---- PDF
  // What the PDF half remembers. `kerkuar`: the zoom, the margins and the width of the last drawing asked for; `raportuar`: the page the app was
  // last told of; `hapja`: the page the book opened at, and how far down the next drawing starts (one tall page); `synimi`: where on page `n` a
  // jump goes (`ide`: a caught sentence, `pika`: a destination's spot, `sy`: a share of the page); `ankora`: the spot of the page that must stand
  // under the fingers; `vendet`: how far down each page was when a jump left it; `kapitulli`: the one chosen in the list; `lart`: where the page
  // itself scrolled to; `pritet`: the opening place of one tall page is still to be said, when the caught sentence it opens at has come.
  var pdfTani = { kerkuar: null, raportuar: 0, hapja: { n: 0, sa: 0 }, synimi: null, ankora: null, vendet: {}, shenjat: [], fotot: null, vp: null, kapitulli: null, eGjate: false, lart: 0, pritet: null, vazhdo: null };
  var mbiFaqe = window.ngjPdfFaqe ? window.ngjPdfFaqe({ el: pdfEl, gjendja: gjendja, tani: pdfTani, dergo: dergo, shenim: shenim, zmadhimi: zmadhimi, rivizato: rivizato, kerce: kercejPdf, teksti: tekstiIFaqes }) : null;
  // The page is drawn again: another zoom, other margins, another width. A page whose turn was cut short by this is reported when it lands.
  function rivizato() {
    var n = gjendja.faqja, i = pdfTani.raportuar;
    (i === n ? vizato(n) : shkoPdf(n, !i && n === pdfTani.hapja.n)).catch(i ? shenim : fatal);
  }
  // pdf.js keeps the pictures of every page it has drawn, unpacked, until it is told: a scanned page is about 35 MB. Only the page on the screen
  // and the next one, measured ahead, are kept. A page still being drawn is let go when that ends (pdf.js waits by itself).
  function leshoFaqet() {
    Object.keys(gjendja.mbajtur).forEach(function (k) {
      if (Number(k) === gjendja.faqja || Number(k) === gjendja.faqja + 1) return;
      gjendja.mbajtur[k].cleanup(); delete gjendja.mbajtur[k];
    });
  }
  // What is printed on a page, from a render about 200 pixels wide; measured once. null: nothing printed, or it could not be measured.
  function kutiaEFaqes(n) {
    if (!gjendja.kutite[n]) {
      gjendja.kutite[n] = gjendja.pdf.getPage(n).then(async function (faqe) {
        gjendja.mbajtur[n] = faqe;
        var vp = faqe.getViewport({ scale: 200 / faqe.getViewport({ scale: 1 }).width });
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.floor(vp.width)); c.height = Math.max(1, Math.floor(vp.height));
        var g = c.getContext('2d', { willReadFrequently: true });
        await faqe.render({ canvasContext: g, viewport: vp }).promise;
        var k = window.ngjAnet.kutia(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
        c.width = c.height = 1; // the memory back at once
        leshoFaqet();
        return k;
      }).catch(function (e) { shenim(e); return { x0: 0, y0: 0, x1: 1, y1: 1 }; });
    }
    return gjendja.kutite[n];
  }
  // How much page `n` grows with the margins cut: the book's one factor, less where this page's print is wider.
  async function preraja(n) {
    var A = window.ngjAnet;
    if (!gjendja.pritAnet || !A) return { f: 1, k: null };
    if (!gjendja.faktori) {
      gjendja.faktori = (async function () {
        var l = A.mostrat(n, gjendja.gjithsej), kutite = [];
        for (var i = 0; i < l.length; i++) kutite.push(await kutiaEFaqes(l[i])); // one at a time: a scan is heavy
        return A.eLibrit(kutite);
      })();
    }
    var f = await gjendja.faktori, k = await kutiaEFaqes(n);
    return { f: k ? Math.min(f, A.eFaqes(k)) : f, k: k };
  }
  async function vizato(n) {
    var id = ++gjendja.vizatimi;
    var zm = zmadhimi(), prit = gjendja.pritAnet, ekrani = pdfEl.clientWidth;
    pdfTani.kerkuar = { zm: zm, prit: prit, gj: ekrani };
    var faqe = await gjendja.pdf.getPage(n);
    var baza = faqe.getViewport({ scale: 1 });
    var pr = await preraja(n);
    var gjeresia = Math.max(200, ekrani - 16) * zm * pr.f;
    var shkalla = gjeresia / baza.width;
    var vp = faqe.getViewport({ scale: shkalla });
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    while (dpr > 1 && vp.width * vp.height * dpr * dpr > 16e6) dpr -= 0.5; // keep one page canvas under ~16 megapixels
    var kuti = document.createElement('div');
    kuti.className = 'kuti';
    kuti.style.width = Math.floor(vp.width) + 'px';
    kuti.style.height = Math.floor(vp.height) + 'px';
    kuti.style.setProperty('--total-scale-factor', String(shkalla * (vp.userUnit || 1))); // the text layer's one measure (faqja.css)
    var canvas = document.createElement('canvas');
    canvas.width = Math.floor(vp.width * dpr); canvas.height = Math.floor(vp.height * dpr);
    canvas.style.width = Math.floor(vp.width) + 'px'; canvas.style.height = Math.floor(vp.height) + 'px';
    var tekst = document.createElement('div'); tekst.className = 'textLayer';
    kuti.appendChild(canvas); kuti.appendChild(tekst);
    gjendja.mbajtur[n] = faqe;
    await faqe.render({ canvasContext: canvas.getContext('2d'), viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null, recordImages: true }).promise;
    var lidhjet = mbiFaqe ? mbiFaqe.lidhjet(faqe) : null;
    var tl = new pdfjsLib.TextLayer({ textContentSource: faqe.streamTextContent(), container: tekst, viewport: vp });
    // the layer is laid out as the page was written and then turned with it: its own size, not the size of the turned picture
    tekst.style.width = vp.rawDims.pageWidth * vp.scale * (vp.userUnit || 1) + 'px'; tekst.style.height = vp.rawDims.pageHeight * vp.scale * (vp.userUnit || 1) + 'px';
    await tl.render();
    if (mbiFaqe) lidhjet = await lidhjet;
    if (id !== gjendja.vizatimi) { leshoFaqet(); return false; } // a newer page was requested meanwhile
    var pritPara = gjendja.pritVizatuar, vjeter = pdfEl.firstElementChild, njejta = gjendja.faqjaVizatuar === n && !!vjeter;
    gjendja.zmadhimiVizatuar = zm; gjendja.pritVizatuar = prit;
    // The next page starts at its top; sideways it stays where the reader had it, counted from where its print starts.
    var anash = pdfEl.scrollLeft - gjendja.fillimiAnash;
    if (!gjendja.faqjaVizatuar || zm <= 1.001) anash = 0;
    // The same page drawn again (another zoom, other margins, a wider screen) keeps the lines that were at the top, or the spot under two fingers.
    // Sideways it keeps the middle of the screen; who stood where the lines begin stays there.
    var gishtat = pdfTani.ankora, ankora = njejta && !pdfTani.synimi ? gishtat || vendiNen(vjeter, pdfEl.clientWidth / 2, 0) : null, neFillim = !gishtat && Math.abs(anash) <= 8;
    if (njejta) kuti.style.animation = 'none'; // the same page does not arrive again
    pdfEl.replaceChildren(kuti);
    gjendja.fillimiAnash = prit && window.ngjAnet ? window.ngjAnet.fillimi(pr.k, gjeresia, pdfEl.clientWidth) : 0;
    pdfEl.scrollLeft = Math.max(0, gjendja.fillimiAnash + anash);
    // With the margins cut the white above the print is passed too: 4 of the 12 points left over it stand on the page, 8 are its margin.
    pdfEl.scrollTop = prit && pr.k ? Math.max(0, pr.k.y0 * vp.height - 4) : 0;
    if (ankora) {
      var b = kuti.getBoundingClientRect(), e = pdfEl.getBoundingClientRect();
      pdfEl.scrollTop += b.top - e.top + ankora.sy * b.height - ankora.y;
      if (zm > 1.001 && prit === pritPara && !neFillim) pdfEl.scrollLeft += b.left - e.left + ankora.sx * b.width - ankora.x;
    }
    pdfTani.ankora = null;
    gjendja.faqjaVizatuar = n;
    gjendja.pdfTekst = { n: n, divs: tl.textDivs || null };
    gjendja.ofruar = null; gjendja.plote = null; gjendja.nrZgjedhjes++; // the text under a selection is gone
    // one tall page (a web article saved as a PDF): how far it is read is how far it is scrolled
    pdfTani.eGjate = gjendja.gjithsej === 1 && pdfEl.clientHeight > 0 && baza.height / baza.width * ekrani > 1.25 * pdfEl.clientHeight;
    if (pdfTani.eGjate && pdfTani.hapja.sa) pdfEl.scrollTop = pdfTani.hapja.sa * (pdfEl.scrollHeight - pdfEl.clientHeight);
    pdfTani.hapja.sa = 0;
    if (mbiFaqe) mbiFaqe.veshe(kuti, faqe, vp, lidhjet);
    pdfTani.lart = pdfEl.scrollTop;
    leshoFaqet();
    // measured ahead, so turning stays quick; after this page is on the screen, because unpacking a scan holds everything up for a while
    if (prit && n < gjendja.gjithsej) pasKuadrit().then(function () { if (gjendja.faqja === n) kutiaEFaqes(n + 1); });
    return true;
  }
  /** Which spot of the page stands at the point (x, y) of the reading area. */
  function vendiNen(kuti, x, y) {
    var b = kuti.getBoundingClientRect(), e = pdfEl.getBoundingClientRect();
    return b.width > 0 && b.height > 0 ? { x: x, y: y, sx: (e.left + x - b.left) / b.width, sy: (e.top + y - b.top) / b.height } : null;
  }
  // ---- jumps (rule 117). The app keeps the place the reader left until they are really reading somewhere else, so the report of a landing
  // says that it is one, and why: 'shiko' a look (a note, an idea), 'shko' a move (a chapter, a page), 'kthim' the way back.
  // It is said with the next report of a place, whatever that is: a page turned before the landing settled still comes from a jump.
  function shenoKercimin(m) { if (gjendja.kercimi) { m.kercim = gjendja.kercimi; gjendja.kercimi = null; } return m; }
  // `fillestar` marks the position reported for the place the book opened at (not a reading step)
  async function shkoPdf(n, fillestar) {
    n = Math.min(gjendja.gjithsej, Math.max(1, Math.round(n) || 1)); // a saved page beyond the page count lands on the last page
    var para = gjendja.faqja;
    if (pdfTani.synimi && pdfTani.synimi.n !== n) pdfTani.synimi = null;
    if (pdfTani.kapitulli && pdfTani.kapitulli.f !== n) pdfTani.kapitulli = null;
    gjendja.faqja = n;
    var ok;
    try { ok = await vizato(n); } catch (e) { if (gjendja.faqja === n) gjendja.faqja = para; throw e; }
    if (!ok) return;
    var ePara = !pdfTani.raportuar;
    pdfTani.raportuar = n;
    // One tall page opened at a caught sentence lands once: its top, said before the sentence is there, would be a place the reader never was at.
    if (fillestar && pdfTani.eGjate && pdfTani.synimi) pdfTani.pritet = setTimeout(function () { raportoPdf(true); }, 1500); else raportoPdf(fillestar);
    if (ePara && mbiFaqe) pasKuadrit().then(function () { return mbiFaqe.shikoSkanimin(n); }).catch(shenim);
  }
  function raportoPdf(fillestar) {
    clearTimeout(pdfTani.pritet); pdfTani.pritet = null;
    var n = pdfTani.raportuar, maks = pdfEl.scrollHeight - pdfEl.clientHeight, gj = gjendja.gjithsej;
    var m = { t: 'pozicioni', lloji: 'pdf', faqja: n, cfi: null, perqind: gj > 1 ? (n - 1) / (gj - 1) : pdfTani.eGjate && pdfEl.scrollTop < maks - 2 ? pdfEl.scrollTop / maks : 1, faqeGjithsej: gj };
    // How much of its way one screen is: every place in it has the same page number, so the app counts screens there instead of pages (rule 117).
    if (pdfTani.eGjate && maks > 0) m.ekrani = pdfEl.clientHeight / maks;
    if (fillestar) m.fillestar = true; else shenoKercimin(m);
    dergo(m);
  }
  // The one tall page: its place is said again when the reader's scrolling has settled, or a jump is about to leave it.
  var kohaEVendit = null;
  function thuajVendin() {
    clearTimeout(kohaEVendit);
    if (pdfTani.eGjate && Math.abs(pdfEl.scrollTop - pdfTani.lart) >= 1) { pdfTani.lart = pdfEl.scrollTop; raportoPdf(false); }
  }
  pdfEl.addEventListener('scroll', function () {
    if (!pdfTani.eGjate) return;
    clearTimeout(kohaEVendit);
    kohaEVendit = setTimeout(thuajVendin, 500);
  }, { passive: true });
  async function hapPdf(bytes, nga, fjalekalim) {
    gjendja.lloji = 'pdf';
    pdfEl.style.display = 'block'; epubEl.style.display = 'none';
    var P = window.ngjPdf, hyrja = { data: bytes, isEvalSupported: false, useWorkerFetch: false, disableFontFace: false };
    if (P) hyrja.BinaryDataFactory = P.dekoderat(nga64);
    var detyra = pdfjsLib.getDocument(hyrja);
    detyra.onProgress = ecuria;
    // A locked file: the app asks for its password, once more after a wrong one. Without an app that can ask, it stays an error.
    if (fjalekalim) detyra.onPassword = function (vazhdo, arsyeja) { pdfTani.vazhdo = vazhdo; dergo({ t: 'fjalekalim', gabuar: arsyeja === 2 }); };
    gjendja.pdf = await detyra.promise;
    gjendja.gjithsej = gjendja.pdf.numPages;
    var etiketat = null;
    try { if (P && gjendja.pdf.getPageLabels) etiketat = P.etiketat(await gjendja.pdf.getPageLabels(), gjendja.gjithsej); } catch (e) { shenim(e); }
    dergo(etiketat ? { t: 'gati', lloji: 'pdf', faqeGjithsej: gjendja.gjithsej, etiketat: etiketat } : { t: 'gati', lloji: 'pdf', faqeGjithsej: gjendja.gjithsej });
    gjendja.hapur = true;
    if (mbiFaqe) mbiFaqe.lidhDyGishtat();
    var f = Math.min(gjendja.gjithsej, Math.max(1, Math.round(nga && nga.faqja) || 1)); // a saved page beyond the page count lands on the last page
    // Opened at a caught sentence, whose words come after the page. One tall page opens where the reading stopped; a stored 100% is from before
    // that was kept, or the end: then its beginning.
    pdfTani.hapja = { n: f, sa: gjendja.gjithsej === 1 && nga && nga.perqind > 0 && nga.perqind < 1 ? nga.perqind : 0 };
    if (nga && nga.ide) pdfTani.synimi = { n: f, ide: nga.ide, pret: true };
    // the first page is the book: if it cannot be drawn, that is fatal
    try { await shkoPdf(f, true); } catch (e) { fatal(e); }
  }

  // ---- EPUB
  // Exact once the location map exists; until then an estimate from the length of the chapters and the page inside this one.
  // The book ends where the author does: on the last page before Project Gutenberg's licence (arkivi.js), or on the last of all. There it is 100%, and
  // not a page earlier: the map counts blocks of 1024 letters, and every page that begins in the last block would already be at the end.
  function perqindja(loc, vendi) {
    var st = loc && loc.start, nrL = gjendja.licencaNr, f = (st && st.displayed) || {};
    if (st && ((nrL !== null && st.index >= nrL) || (st.index === fundiITekstit(nrL) && f.total > 0 && f.page >= f.total))) return 1;
    return Math.min(0.999, pjesaELexuar(loc, vendi));
  }
  /** The last chapter of the text that the pages come to: one outside the reading order (a list of notes) is opened only by its link. */
  function fundiITekstit(nrL) {
    var l = (gjendja.libri && gjendja.libri.spine && gjendja.libri.spine.spineItems) || [], i = (nrL === null ? l.length : nrL) - 1;
    while (i > 0 && l[i] && l[i].linear === false) i--;
    return i;
  }
  function pjesaELexuar(loc, vendi) {
    var cfi = vendi || (loc && loc.start && loc.start.cfi);
    var l = gjendja.libri && gjendja.libri.locations;
    if (gjendja.vendetGati && l && l.length() > 0 && cfi) { // not while the map is half built: epub.js gives 0 for a place it has not mapped yet
      var p = l.percentageFromCfi(cfi); if (typeof p === 'number' && isFinite(p)) return p / gjendja.fundi; }
    var n = gjendja.libri && gjendja.libri.spine && gjendja.libri.spine.length;
    if (loc && loc.start && n) {
      var d = loc.start.displayed || {}, pg = d.page || 1, tot = d.total || 1;
      var pj = gjendja.pjeset, i = loc.start.index, br = (pg - 1) / tot;
      var p2 = (pj && pj.length > i + 1 ? pj[i] + br * (pj[i + 1] - pj[i]) : (i + br) / n) + (gjendja.kalibrimi || 0);
      if (isFinite(p2)) return Math.min(1, Math.max(0, p2));
    }
    return 0;
  }
  // The same page: a place alone does not tell, because epub.js reads it from the text, and a page with only a picture has the next page's.
  function njesojVendi(a, b) {
    var x = a && a.start, y = b && b.start;
    return !!(x && y && x.cfi && x.cfi === y.cfi && x.index === y.index && (x.displayed && x.displayed.page) === (y.displayed && y.displayed.page));
  }
  function perteje(loc, cfi) {
    try { var f = fillimiFaqes(loc); return !!(cfi && f && new ePub.CFI().compare(f, cfi) > 0); } catch (e) { return false; }
  }
  // Where the page on the screen begins. epub.js may give the blank before its first word, or the start of a paragraph that begins on the page
  // before: shown again, such a place opens the page before. So: the first letter of that text that is really on this page.
  function fillimiFaqes(loc) {
    var st = loc && loc.start, cfi = st && st.cfi; if (!cfi) return null;
    try {
      var c = [].concat(gjendja.rendition.getContents() || []).filter(function (x) { return x && x.sectionIndex === st.index; })[0];
      var r = c.range(cfi), n = r.startContainer, o0 = r.startOffset, o = o0, x0 = epubEl.getBoundingClientRect().left - c.window.frameElement.getBoundingClientRect().left;
      if (n.nodeType !== 3) return cfi;
      r = c.document.createRange();
      for (; o < n.length; o++) {
        if (/\s/.test(n.data.charAt(o))) continue;
        r.setStart(n, o); r.setEnd(n, o + 1);
        if (r.getBoundingClientRect().right > x0 + 1) break;
      }
      if (o === o0 || o >= n.length) return cfi;
      r.collapse(true);
      return c.cfiFromRange(r) || cfi;
    } catch (e) { return cfi; }
  }
  function raportoEpub(loc, fillestar) {
    var cfi = gjendja.spiranca && gjendja.spiranca.nr === gjendja.nrLevizjes ? gjendja.spiranca.cfi : fillimiFaqes(loc); // a new size turns no page
    var m = { t: 'pozicioni', lloji: 'epub', faqja: null, cfi: cfi || null, perqind: perqindja(loc, cfi), faqeGjithsej: null };
    if (fillestar) m.fillestar = true; else { gjendja.cfiLargu = m.cfi; shenoKercimin(m); }
    dergo(m);
  }
  // A jump lands once: the place laid out before Literata arrived is not reported, only where it settles.
  function kercejEpub(synimi, si) {
    var rend = gjendja.rendition, nr = ++gjendja.nrLevizjes, levizi = gjendja.levizi, nukUGjet = false;
    gjendja.levizi = true; gjendja.prapa = false; gjendja.heshtNr = nr; gjendja.kercimi = si; gjendja.synimiTani = synimi;
    Promise.resolve(rend.display(synimi)).catch(function (e) { nukUGjet = true; throw e; }).then(function () { if (nr === gjendja.nrLevizjes) return mbajVendin(synimi); }).then(function () {
      // a new height in the middle of the jump may have taken the page away: shown once more, so the landing has a place
      var l = rend.currentLocation(); if (nr !== gjendja.nrLevizjes || (l && l.start && l.start.cfi)) return;
      return Promise.resolve(rend.display(synimi)).then(function () { if (nr === gjendja.nrLevizjes) return mbajVendin(synimi); });
    }).catch(shenim).then(function () {
      if (gjendja.heshtNr !== nr) return;
      gjendja.heshtNr = 0;
      if (nukUGjet) { gjendja.kercimi = null; gjendja.levizi = levizi; dergo({ t: 'pa_vend', si: si }); return; } // the page did not move: nothing to report, but the reader is told
      if (nr === gjendja.nrLevizjes && rend === gjendja.rendition) raportoEpub(rend.currentLocation(), false);
    });
  }
  // The mark of a note: said by the book itself, set above the line, or only a number or a star. Its link is a look; any other link is a move.
  function eshteShenje(a) {
    if (!a) return false;
    var lloji = (a.getAttribute('epub:type') || '') + ' ' + (a.getAttribute('role') || '');
    if (/noteref|backlink/.test(lloji)) return true;
    if (a.closest('sup') || a.querySelector('sup')) return true;
    if (/^\s*\d{1,4}\s*$/.test(a.textContent || '') && a.closest('td,th,nav')) return false; // the page number in a table of contents: a chosen chapter
    return /^[\s[({]*(\d{1,4}|[*†‡§¶↩↑^]+)[\s\])}.:]*(\uFE0E)?$/.test(a.textContent || '');
  }
  async function hapEpub(bytes, nga) {
    gjendja.lloji = 'epub';
    epubEl.style.display = 'block'; pdfEl.style.display = 'none';
    var libri = ePub(bytes.buffer);
    gjendja.libri = libri;
    if (window.ngjArkivi) window.ngjArkivi.ruajKapitujt(libri);
    // Japanese and Chinese books bound from the right have upright lines, which are laid flat here (stilet.js): their letters then run left to right, and so do the pages.
    if (libri.loaded && libri.loaded.metadata) libri.loaded.metadata.then(function (m) { if (m && m.direction === 'rtl' && /^(ja|zh|jpn|zho|chi)(-|$)/i.test(m.language || '')) m.direction = 'ltr'; }).catch(shenim);
    // epub.js never rejects `ready` for a book it cannot open: a plain zip or a damaged one just leaves it pending, and only the 'openFailed' event tells.
    // So wait for whichever comes first: ready, openFailed, or a guard of 4 s plus 1 s per MB (unzipping a big book is slow, but never silent).
    var guardMs = 4000 + Math.round(bytes.length / 1048576) * 1000;
    var kohaGuard = null;
    var deshtoi = new Promise(function (_, refuzo) {
      libri.on('openFailed', function (e) { refuzo(new Error('EPUB i pavlefshëm: ' + tekstiGabimit(e))); });
      kohaGuard = setTimeout(function () { refuzo(new Error('EPUB i pavlefshëm: nuk u hap brenda ' + Math.round(guardMs / 1000) + ' s')); }, guardMs);
    });
    deshtoi.catch(function () { /* handled where it is awaited */ });
    // allowScriptedContent is for WebKit (iPhone), not for the book: without it the book's frame has no `allow-scripts`, and WebKit then
    // calls none of the listeners attached from here, so no sentence can be selected and no tap turns the page (lesson 95). The book's own
    // scripts still never run: the page's Content-Security-Policy, which the frame inherits, allows only the page's own scripts by their
    // hash (ndertimi.mjs), and they are taken out of every chapter as well.
    libri.spine.hooks.content.register(function (kapitulli) { [].slice.call(kapitulli.querySelectorAll('script')).forEach(function (s) { s.parentNode.removeChild(s); }); });
    // the book's own look, cleaned (stilet.js, rule 130), before the chapter is laid out; a failure leaves the chapter plain
    var fletet = {};
    var lexoNgaArkivi = function (ku) { return libri.archive && libri.archive.getText(ku); };
    libri.spine.hooks.content.register(function (kapitulli, seksioni) {
      if (!window.ngjStilet) return undefined;
      try {
        var d = kapitulli.ownerDocument || kapitulli;
        return window.ngjStilet.pastroKapitullin(document, d, (seksioni && seksioni.url) || '/', lexoNgaArkivi, fletet).catch(shenim);
      } catch (e) { shenim(e); return undefined; }
    });
    var rend = libri.renderTo('epub', { width: '100%', height: '100%', flow: 'paginated', spread: 'none', allowScriptedContent: true });
    gjendja.rendition = rend;
    pamjaEpub(false);
    rend.hooks.content.register(function (contents) { futShkronjat(contents); lidhGjestet(contents.document); ndiqZgjedhjenEBrendshme(contents.document); });
    rend.hooks.content.register(function (contents) { if (gjendja.pamja && gjendja.pamja.tema === 'erret') matFotot(contents); });
    rend.hooks.content.register(function (contents) {
      var f = contents.document && contents.document.querySelector('table') && contents.document.fonts;
      if (!f || !f.load) return;
      ngushtoTabelat(contents);
      f.load('1em Literata').then(function () { return f.ready; }).then(function () { ngushtoTabelat(contents); }).catch(shenim);
    });
    // A link inside the book: epub.js shows its target by itself, once; the jump shows it again where it settles, and reports it as a jump.
    // Its event names only the address, so the link itself is remembered as the finger meets it, before anything answers it.
    rend.hooks.content.register(function (contents) {
      if (contents.document) contents.document.addEventListener('click', function (ev) { gjendja.lidhja = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null; }, true);
      if (contents.on) contents.on('linkClicked', function (href) {
        var a = gjendja.lidhja; gjendja.lidhja = null;
        // "#n1" alone means this chapter; on the web epub.js loses the chapter's name on the way (a page without an address of its own)
        var vetem = a && a.getAttribute('href') || '', ketu = vetem.charAt(0) === '#' && libri.spine.get(contents.sectionIndex);
        kercejEpub(ketu ? ketu.href + '#' + spirancaE(vetem) : synimiILidhjes(href), eshteShenje(a) ? 'shiko' : 'shko');
      });
    });
    var gati = false;
    // Only a page turn or a jump is a move. Until then every report is the opening place (fillestar), so a reflow (a font arriving,
    // a theme or size change) never overwrites the saved place or ends a jump to an idea.
    // A screen reader reads on without a page turn: it scrolls the book itself, sentence by sentence. epub.js's own scrolls are silent, so
    // `scrolled` is always someone else's. It counts as reading only past the last place that counted: each time the reader comes back into
    // the text it enters the chapter at its first line, and that must not pull the saved place back. Until it is past it again, or a button
    // or a jump moves the book, the app hears only that someone is there.
    rend.on('relocated', function (loc) {
      if (!gati) return;
      if (gjendja.heshtNr && gjendja.heshtNr === gjendja.nrLevizjes) return;
      if (gjendja.rreshqiti) { gjendja.rreshqiti = false; gjendja.spiranca = null; gjendja.prapa = !perteje(loc, gjendja.cfiLargu); if (!gjendja.prapa) gjendja.levizi = true; }
      if (gjendja.prapa) { dergo({ t: 'rrotulloi' }); return; }
      if (gjendja.levizi) gjendja.pritFillestar = false;
      raportoEpub(loc, !gjendja.levizi);
    });
    rend.on('selected', zgjedhjaEpub);
    // The reading area can change its height under an open book (a taller header, the first advice closed, the keyboard): no page was turned,
    // so the same place is shown again, or the target of a jump still on its way.
    window.addEventListener('resize', function () {
      if (!gati || !gjendja.cfiLargu) { rend.resize('100%', '100%'); return; }
      if (gjendja.heshtNr && gjendja.heshtNr === gjendja.nrLevizjes) { rend.resize('100%', '100%', gjendja.synimiTani); return; }
      if (!gjendja.spiranca || gjendja.spiranca.nr !== gjendja.nrLevizjes) gjendja.spiranca = { cfi: gjendja.cfiLargu, nr: gjendja.nrLevizjes };
      var cfi = gjendja.spiranca.cfi, nr = gjendja.nrLevizjes, nrP = ++gjendja.nrPermases;
      rend.resize('100%', '100%', cfi);
      // the chapter is laid out in a new frame, where Literata has not arrived yet: hold the place through it, once, after the last new height
      Promise.resolve(rend.display(cfi)).then(function () { if (nr === gjendja.nrLevizjes && nrP === gjendja.nrPermases) return mbajVendin(cfi); }).catch(shenim);
    });
    try { await Promise.race([libri.ready, deshtoi]); clearTimeout(kohaGuard); } catch (e) { try { libri.destroy(); } catch (e2) { /* nothing to free */ } throw e; }
    // Only now: opening the book, epub.js registers a hook of its own here (the addresses of the pictures), and it writes over what came before it.
    if (window.ngjStilet) libri.spine.hooks.serialize.register(function (_, seksioni) { seksioni.output = window.ngjStilet.siHtml(seksioni.output); });
    ecuria();
    if (window.ngjArkivi) {
      if (await window.ngjArkivi.iKycur(libri)) throw new Error('EPUB i kyçur nga shitësi');
      gjendja.licencaNr = await window.ngjArkivi.licenca(libri).catch(function (e) { shenim(e); return null; });
      gjendja.pjeset = window.ngjArkivi.pjeset(libri, gjendja.licencaNr);
    }
    var kthyeNeFillim = false;
    if (nga && nga.cfi) {
      // a saved place epub.js cannot resolve ("No Section Found") must not lock the book: open at the start instead
      try { await rend.display(nga.cfi); } catch (e) { shenim('CFI i ruajtur nuk u zgjidh, hapet nga fillimi: ' + tekstiGabimit(e)); kthyeNeFillim = true; await rend.display(); }
    } else await rend.display();
    // the saved place, laid out again once Literata has loaded (the start of the book stays the start)
    if (!kthyeNeFillim && nga && nga.cfi) { try { await mbajVendin(nga.cfi); } catch (e) { shenim(e); } }
    gati = true; gjendja.hapur = true; gjendja.pritFillestar = kthyeNeFillim; gjendja.levizi = false;
    var lHapjes = rend.currentLocation(); gjendja.cfiLargu = fillimiFaqes(lHapjes); gjendja.rreshqiti = false; gjendja.prapa = false;
    if (rend.manager) rend.manager.on('scrolled', function () { gjendja.rreshqiti = true; });
    dergo({ t: 'gati', lloji: 'epub', faqeGjithsej: null });
    if (kthyeNeFillim) dergo({ t: 'pa_vend' });
    if (gjendja.shenjatPritura) aplikoShenjat(gjendja.shenjatPritura);
    // Until the location map exists the percent is only an estimate from the chapter, and it can be far from the exact value saved last time
    // (60% saved, 40% estimated). Opened at the saved place, the estimate is shifted by that difference, so reading on never pulls the saved percent down.
    gjendja.kalibrimi = 0;
    if (!kthyeNeFillim && nga && typeof nga.perqind === 'number' && isFinite(nga.perqind)) gjendja.kalibrimi = nga.perqind - pjesaELexuar(rend.currentLocation());
    raportoEpub(rend.currentLocation(), true);
    // exact percentages need a location map; build it in the background (can take seconds on a big book).
    // If it fails we keep the estimate. When we fell back to the start, the exact value is still not a reading step, so it stays marked as the opening place until the user moves.
    if (window.ngjArkivi) window.ngjArkivi.hartaMeVete(libri);
    libri.locations.pause = 5; // epub.js rests 100 ms after every file: 40 s for a book of 400 files
    libri.locations.generate(1024).then(function () {
      var sl = gjendja.licencaNr === null ? null : libri.spine.get(gjendja.licencaNr);
      gjendja.fundi = (sl && libri.locations.percentageFromCfi('epubcfi(' + sl.cfiBase + '!/4/2/1:0)')) || 1; // where the licence begins, as a share of the whole file
      gjendja.vendetGati = true;
      if (gjendja.heshtNr && gjendja.heshtNr === gjendja.nrLevizjes) return; // a jump on its way reports its own landing
      if (gjendja.prapa) return; // what is on the screen now is not the place (above)
      raportoEpub(rend.currentLocation(), gjendja.pritFillestar);
    }).catch(shenim);
  }

  // ---- the contents: the chapters as the book itself lists them, sent when the app asks. The targets stay here; the app names one by its number.
  var KAPITUJ_MAKS = 2000;
  function emriIKapitullit(s) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, 200); }
  // Books write a chapter's address from the package file, from the contents file, or escaped another way. epub.js knows only the first.
  function seksioniI(href) {
    var libri = gjendja.libri, sp = libri.spine, pa = String(href || '').split('#')[0];
    if (!pa) return null;
    var prova = [pa]; try { prova.push(decodeURI(pa)); } catch (e) { /* not escaped */ }
    var p = libri.packaging || {}, dosja = String(p.navPath || p.ncxPath || '').split('/').slice(0, -1);
    if (dosja.length) prova.slice().forEach(function (h) {
      var r = dosja.slice(); h.split('/').forEach(function (x) { if (x === '..') r.pop(); else if (x && x !== '.') r.push(x); }); prova.push(r.join('/'));
    });
    for (var i = 0; i < prova.length; i++) { var s = sp.get(prova[i]); if (s) return s; }
    var emri = function (h) { try { h = decodeURI(h); } catch (e) { /* as it is */ } return h.split('/').pop(); };
    var njesoj = (sp.spineItems || []).filter(function (x) { return x && emri(String(x.href || '')) === emri(pa); });
    return njesoj.length === 1 ? njesoj[0] : null;
  }
  // The part after '#' as the book's own ids are written: epub.js looks for it letter by letter.
  function spirancaE(href) { var h = String(href || '').split('#')[1]; try { return decodeURIComponent(h || ''); } catch (e) { return h; } }
  function synimiILidhjes(href) {
    var libri = gjendja.libri, r = libri.path ? libri.path.relative(href) : href;
    var h = spirancaE(href);
    if (!libri.spine.get || libri.spine.get(r)) return String(r).split('#')[0] + (h ? '#' + h : '');
    var s = seksioniI(r) || seksioniI(href);
    return s ? s.href + (h ? '#' + h : '') : r;
  }
  function kapitujtEpub() {
    var lista = [];
    (function ec(toc, n) {
      (toc || []).forEach(function (x) {
        if (lista.length >= KAPITUJ_MAKS) return;
        var s = seksioniI(x.href), t = emriIKapitullit(x.label), h = spirancaE(x.href);
        var ka = !!(s && t);
        if (ka) lista.push({ t: t, n: n, f: null, i: s.index, id: h || null, synimi: s.href + (h ? '#' + h : '') });
        ec(x.subitems, ka ? n + 1 : n);
      });
    })(gjendja.libri.navigation && gjendja.libri.navigation.toc, 0);
    return Promise.resolve(lista);
  }
  async function kapitujtPdf() {
    var pdf = gjendja.pdf, lista = [];
    (function ec(items, n) { (items || []).forEach(function (x) { if (lista.length < KAPITUJ_MAKS) { lista.push({ t: emriIKapitullit(x.title), n: n, f: null, dest: x.dest }); ec(x.items, n + 1); } }); })(await pdf.getOutline(), 0);
    await Promise.all(lista.map(async function (k) {
      try {
        var d = typeof k.dest === 'string' ? await pdf.getDestination(k.dest) : k.dest; k.dest = null;
        if (!Array.isArray(d) || d[0] === null || d[0] === undefined) return;
        k.f = (typeof d[0] === 'object' ? await pdf.getPageIndex(d[0]) : d[0]) + 1; k.pika = window.ngjPdf ? window.ngjPdf.pikaESynimit(d) : null;
      } catch (e) { /* a line that leads nowhere is left out */ }
    }));
    return lista.filter(function (k) { return k.t && k.f >= 1 && k.f <= gjendja.gjithsej; });
  }
  // The chapter on the screen: the one just chosen, while its page is here; else the last one that begins at or before this page.
  function kapitulliTani(lista) {
    var e = -1, i;
    if (gjendja.lloji === 'pdf' && pdfTani.kapitulli && lista[pdfTani.kapitulli.nr] && pdfTani.kapitulli.f === gjendja.faqja) return pdfTani.kapitulli.nr;
    if (gjendja.lloji === 'pdf') { for (i = 0; i < lista.length; i++) if (lista[i].f <= gjendja.faqja && (e < 0 || lista[i].f >= lista[e].f)) e = i; return e; }
    var loc = gjendja.rendition.currentLocation(), tani = loc && loc.start ? loc.start.index : -1;
    var c = [].concat(gjendja.rendition.getContents() || []).filter(function (x) { return x && x.sectionIndex === tani; })[0];
    function arriti(k) { // a chapter that begins further on in the same file has not begun yet
      if (!k.id || !c || !c.document) return true;
      var id = k.id; try { id = decodeURIComponent(id); } catch (x) { /* as it is */ }
      var el = c.document.getElementById(id), fe = c.window && c.window.frameElement;
      return !el || !fe || el.getBoundingClientRect().left + fe.getBoundingClientRect().left < window.innerWidth - 1;
    }
    for (i = 0; i < lista.length; i++) if ((lista[i].i < tani || (lista[i].i === tani && arriti(lista[i]))) && (e < 0 || lista[i].i >= lista[e].i)) e = i;
    return e;
  }
  function dergoPermbajtjen() {
    var gati = gjendja.kapitujt || (gjendja.kapitujt = (gjendja.lloji === 'pdf' ? kapitujtPdf() : kapitujtEpub()));
    gati.catch(function (e) { shenim(e); return []; }).then(function (lista) {
      var tani = -1; try { tani = kapitulliTani(lista); } catch (e) { shenim(e); }
      dergo({ t: 'permbajtja', lista: lista.map(function (k) { return { t: k.t, n: k.n, f: k.f }; }), tani: tani });
    });
  }
  // The place at a share of the text. All of it is the author's last word, not the licence that may stand after it (perqindja).
  function vendiIPerqindjes(l, p) {
    var fundi = p >= 1 && l.ngjFundet && l.ngjFundet[fundiITekstit(gjendja.licencaNr)];
    if (fundi) return fundi;
    if (gjendja.fundi >= 1) return l.cfiFromPercentage(p);
    var fund = Math.max(0, Math.round(l.total * gjendja.fundi) - 1);
    if (p < 1) return l.cfiFromLocation(Math.min(fund, Math.ceil(l.total * gjendja.fundi * p)));
    var c = new ePub.CFI(l.cfiFromLocation(fund)); c.collapse(); return c.toString();
  }
  // Where a jump of the app goes: a page, a place, a chapter of the list above, or a share of an EPUB.
  function shko(m) {
    var si = m.si === 'shko' || m.si === 'kthim' ? m.si : 'shiko';
    var lista = typeof m.kapitulli === 'number' && gjendja.kapitujt ? gjendja.kapitujt : null;
    if (lista) { lista.then(function (l) { var k = l[m.kapitulli]; if (!k) return; if (k.f) kercejPdf(k.f, si, { pika: k.pika, kapitulli: m.kapitulli }); else kercejEpub(k.synimi, si); }).catch(shenim); return; }
    if (gjendja.lloji === 'pdf') { if (m.faqja) kercejPdf(m.faqja, si, { ide: m.ide, sa: m.perqind }); return; }
    if (!gjendja.rendition) return;
    if (m.cfi) kercejEpub(m.cfi, si);
    else if (typeof m.perqind === 'number') {
      var l = gjendja.libri.locations, sp = gjendja.libri.spine, p = Math.min(1, Math.max(0, m.perqind)), ku = null;
      if (gjendja.vendetGati && l.length() > 0) ku = vendiIPerqindjes(l, p);
      if (typeof ku !== 'string' || ku.indexOf('epubcfi(') !== 0) { // until the map is ready: the chapter that stands there
        var pj = gjendja.pjeset, i = Math.min(sp.length - 1, Math.floor(p * sp.length));
        if (pj) for (i = 0; i + 2 < pj.length && pj[i + 1] <= p && pj[i + 1] < 1; i++);
        var s = sp.get(i); ku = s && s.href;
      }
      if (ku) kercejEpub(ku, si);
    }
  }
  // `ku`: where on the page. The way back finds the page scrolled as it was left (one tall page: at `sa`, the share of it that the app kept, which
  // also holds after several jumps and in a book opened at an idea); any other jump starts at the top when nothing better is known.
  function kercejPdf(n, si, ku) {
    var k = ku || {}, kuti = pdfEl.firstElementChild, tani = kuti && vendiNen(kuti, 0, 0);
    n = Math.min(gjendja.gjithsej, Math.max(1, Math.round(n) || 1));
    var sa = pdfTani.eGjate && typeof k.sa === 'number' ? Math.min(1, Math.max(0, k.sa)) : null;
    thuajVendin();
    if (sa !== null) pdfTani.hapja.sa = sa;
    if (si !== 'kthim' && tani) pdfTani.vendet[gjendja.faqjaVizatuar] = tani.sy;
    pdfTani.synimi = { n: n, ide: k.ide, pika: k.pika, sy: si === 'kthim' && sa === null ? pdfTani.vendet[n] : undefined };
    pdfTani.kapitulli = typeof k.kapitulli === 'number' ? { nr: k.kapitulli, f: n } : null;
    gjendja.kercimi = si;
    shkoPdf(n).catch(function (e) { gjendja.kercimi = null; pdfTani.synimi = null; shenim(e); });
  }

  // ---- messages from the app
  window.__nga = function (m) {
    try {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'pjese') { pjesetE[m.i] = m.d; return; }
      if (m.t === 'pamja') { aplikoPamjen(m); return; }
      if (m.t === 'hap') {
        // release the chunk array and the joined string as soon as the bytes exist (a big book is held only once more)
        ecuria();
        var teksti = pjesetE.join(''); pjesetE = [];
        var bytes = nga64(teksti); teksti = null;
        ecuria();
        (m.lloji === 'epub' ? hapEpub(bytes, m.nga) : hapPdf(bytes, m.nga, m.fjalekalim === true)).catch(gabim); // before 'gati' this is fatal, after it only a note
      } else if (m.t === 'faqja') {
        ktheFaqen(m.drejt);
      } else if (m.t === 'gjithFjalia') {
        gjitheFjalia();
      } else if (m.t === 'pastroZgjedhjen') {
        pastroZgjedhjen();
      } else if (m.t === 'shenjat') {
        aplikoShenjat(m.lista);
      } else if (m.t === 'shko') {
        shko(m);
      } else if (m.t === 'permbajtja') {
        dergoPermbajtjen();
      } else if (m.t === 'fjalekalimi') {
        var v = pdfTani.vazhdo; pdfTani.vazhdo = null;
        if (v) { ecuria(); v(String(m.v)); }
      }
    } catch (e) { gabim(e); }
  };
  window.addEventListener('message', function (ev) {
    // web only: accept the app's messages only from the parent window (never from the book's frame or others)
    if (window.parent === window || ev.source !== window.parent) return;
    if (typeof ev.data !== 'string') return;
    try { window.__nga(JSON.parse(ev.data)); } catch (e) { /* not ours */ }
  });
  dergo({ t: 'faqja_gati' });
})();
