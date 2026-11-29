// Reader page: runs inside a WebView (phones) or an iframe (web). Talks to the app with JSON strings.
// App -> page: window.__nga(msg). Page -> app: ReactNativeWebView.postMessage or parent.postMessage.
(function () {
  'use strict';
  var pdfEl = document.getElementById('pdf');
  var epubEl = document.getElementById('epub');
  var pjesetE = [];
  var gjendja = { lloji: null, pdf: null, faqja: 1, gjithsej: 0, libri: null, rendition: null, vizatimi: 0 };

  // Web iframe (srcDoc) shares the parent's origin; '*' only when that origin is opaque.
  function nxenesiOrigjina() { return window.origin && window.origin !== 'null' ? window.origin : '*'; }
  function dergo(m) {
    var s = JSON.stringify(m);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
    else if (window.parent !== window) window.parent.postMessage(s, nxenesiOrigjina());
  }
  function gabim(e) { dergo({ t: 'gabim', mesazhi: String((e && e.message) || e) }); }
  window.addEventListener('error', function (ev) { gabim(ev.message); });
  window.addEventListener('unhandledrejection', function (ev) { gabim(ev.reason); });

  function nga64(b64) {
    var bin = atob(b64), n = bin.length, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return u;
  }

  // ---- selection (PDF): debounce selectionchange, send the text once it settles
  var kohaZgjedhjes = null;
  document.addEventListener('selectionchange', function () {
    if (gjendja.lloji !== 'pdf') return;
    clearTimeout(kohaZgjedhjes);
    kohaZgjedhjes = setTimeout(function () {
      var s = String(window.getSelection() || '').trim();
      if (s.length > 0) dergo({ t: 'zgjedhja', teksti: s, faqja: gjendja.faqja, cfi: null });
    }, 350);
  });

  // ---- PDF
  async function vizato(n) {
    var id = ++gjendja.vizatimi;
    var faqe = await gjendja.pdf.getPage(n);
    var baza = faqe.getViewport({ scale: 1 });
    var gjeresia = Math.max(200, pdfEl.clientWidth - 16);
    var shkalla = gjeresia / baza.width;
    var vp = faqe.getViewport({ scale: shkalla });
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var kuti = document.createElement('div');
    kuti.className = 'kuti';
    kuti.style.width = Math.floor(vp.width) + 'px';
    kuti.style.height = Math.floor(vp.height) + 'px';
    kuti.style.setProperty('--scale-factor', String(shkalla));
    kuti.style.setProperty('--total-scale-factor', String(shkalla));
    var canvas = document.createElement('canvas');
    canvas.width = Math.floor(vp.width * dpr); canvas.height = Math.floor(vp.height * dpr);
    canvas.style.width = Math.floor(vp.width) + 'px'; canvas.style.height = Math.floor(vp.height) + 'px';
    var tekst = document.createElement('div'); tekst.className = 'textLayer';
    kuti.appendChild(canvas); kuti.appendChild(tekst);
    await faqe.render({ canvasContext: canvas.getContext('2d'), viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null }).promise;
    var tl = new pdfjsLib.TextLayer({ textContentSource: faqe.streamTextContent(), container: tekst, viewport: vp });
    await tl.render();
    if (id !== gjendja.vizatimi) return; // a newer page was requested meanwhile
    pdfEl.replaceChildren(kuti);
    pdfEl.scrollTop = 0;
  }
  async function shkoPdf(n) {
    n = Math.min(gjendja.gjithsej, Math.max(1, Math.round(n) || 1));
    gjendja.faqja = n;
    await vizato(n);
    dergo({ t: 'pozicioni', lloji: 'pdf', faqja: n, cfi: null, perqind: gjendja.gjithsej > 1 ? (n - 1) / (gjendja.gjithsej - 1) : 1, faqeGjithsej: gjendja.gjithsej });
  }
  async function hapPdf(bytes, nga) {
    gjendja.lloji = 'pdf';
    pdfEl.style.display = 'block'; epubEl.style.display = 'none';
    var detyra = pdfjsLib.getDocument({ data: bytes, isEvalSupported: false, useWorkerFetch: false, disableFontFace: false });
    gjendja.pdf = await detyra.promise;
    gjendja.gjithsej = gjendja.pdf.numPages;
    dergo({ t: 'gati', lloji: 'pdf', faqeGjithsej: gjendja.gjithsej });
    await shkoPdf(nga && nga.faqja ? nga.faqja : 1);
  }

  // ---- EPUB
  function perqindja(cfi) {
    var l = gjendja.libri && gjendja.libri.locations;
    if (l && l.length() > 0 && cfi) { var p = l.percentageFromCfi(cfi); if (typeof p === 'number' && isFinite(p)) return p; }
    return 0;
  }
  async function hapEpub(bytes, nga) {
    gjendja.lloji = 'epub';
    epubEl.style.display = 'block'; pdfEl.style.display = 'none';
    var libri = ePub(bytes.buffer);
    gjendja.libri = libri;
    var rend = libri.renderTo('epub', { width: '100%', height: '100%', flow: 'paginated', spread: 'none' });
    gjendja.rendition = rend;
    rend.themes.default({ body: { 'font-family': 'Georgia, serif', 'line-height': '1.5', padding: '0 4px' }, '::selection': { background: 'rgba(40,110,255,.35)' } });
    rend.on('relocated', function (loc) {
      var cfi = loc && loc.start && loc.start.cfi;
      dergo({ t: 'pozicioni', lloji: 'epub', faqja: null, cfi: cfi || null, perqind: perqindja(cfi), faqeGjithsej: null });
    });
    // iPhone WARNING: epub.js sandboxes the book frame WITHOUT allow-scripts. On WebKit (iPhone) that may block
    // this sentence selection. It was NOT tested on an iPhone. Test on a real iPhone before anyone changes the sandbox.
    rend.on('selected', function (cfiRange, contents) {
      var s = String(contents.window.getSelection() || '').trim();
      if (s.length > 0) dergo({ t: 'zgjedhja', teksti: s, faqja: null, cfi: cfiRange });
    });
    window.addEventListener('resize', function () { rend.resize('100%', '100%'); });
    await libri.ready;
    await rend.display(nga && nga.cfi ? nga.cfi : undefined);
    dergo({ t: 'gati', lloji: 'epub', faqeGjithsej: null });
    // percentages need a location map; build it in the background (can take seconds on a big book)
    libri.locations.generate(1024).then(function () {
      var loc = rend.currentLocation();
      var cfi = loc && loc.start && loc.start.cfi;
      dergo({ t: 'pozicioni', lloji: 'epub', faqja: null, cfi: cfi || null, perqind: perqindja(cfi), faqeGjithsej: null });
    }).catch(gabim);
  }

  // ---- messages from the app
  window.__nga = function (m) {
    try {
      if (!m || typeof m !== 'object') return;
      if (m.t === 'pjese') { pjesetE[m.i] = m.d; return; }
      if (m.t === 'hap') {
        // release the chunk array and the joined string as soon as the bytes exist (a big book is held only once more)
        var teksti = pjesetE.join(''); pjesetE = [];
        var bytes = nga64(teksti); teksti = null;
        (m.lloji === 'epub' ? hapEpub(bytes, m.nga) : hapPdf(bytes, m.nga)).catch(gabim);
      } else if (m.t === 'faqja') {
        if (gjendja.lloji === 'pdf') shkoPdf(gjendja.faqja + (m.drejt === 'para' ? 1 : -1)).catch(gabim);
        else if (gjendja.rendition) (m.drejt === 'para' ? gjendja.rendition.next() : gjendja.rendition.prev());
      } else if (m.t === 'shko') {
        if (gjendja.lloji === 'pdf' && m.faqja) shkoPdf(m.faqja).catch(gabim);
        else if (gjendja.rendition && m.cfi) gjendja.rendition.display(m.cfi);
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
