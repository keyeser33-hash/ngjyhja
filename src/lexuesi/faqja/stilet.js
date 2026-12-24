// The book's own look (rule 130). The page's Content-Security-Policy refuses every stylesheet that is a file, so the book's sheets are read out
// of its archive, cleaned of what is ours (font, size of running text, line height, colours, page margins, columns, justification) and of what
// would break the pages, and put into the chapter as text before epub.js lays it out. Nothing is ever asked of the network.
(function (rrenja) {
  'use strict';
  var SKEDAR_MAKS = 512 * 1024;
  // Ours in any case, so they are dropped wherever the book says them.
  var HIQ = /^(color|background(-.*)?|font-family|line-height|position|top|right|bottom|left|inset(-.*)?|z-index|columns|column-(count|width|span|fill|gap|rule.*)|overflow(-[xy])?|(-webkit-|-epub-)?writing-mode|text-orientation|direction|transform|translate|rotate|scale|zoom|opacity|filter|mix-blend-mode|box-shadow|text-shadow|min-width|min-inline-size|min-block-size|block-size|inline-size|-webkit-text-fill-color|-webkit-text-stroke.*|.*-color|-webkit-column.*|text-align-last|text-justify)$/;

  function gjatesia(v) {
    var m = /^(-?\d*\.?\d+)(px|pt|em|rem|ex|ch|%|pc|cm|mm|in)?$/.exec(String(v).trim());
    if (!m) return null;
    var n = parseFloat(m[1]), nj = m[2] || '';
    var px = { px: 1, pt: 4 / 3, pc: 16, cm: 37.8, mm: 3.78, in: 96, em: 16, rem: 16, ex: 8, ch: 8 }[nj];
    return { n: n, nj: nj, px: px ? n * px : null };
  }
  var FONT_EMRAT = { 'xx-small': 0.6, 'x-small': 0.75, small: 0.85, medium: 1, large: 1.2, 'x-large': 1.45, 'xx-large': 1.8, 'xxx-large': 2 };
  /** Absolute sizes become sizes relative to ours, or the size buttons would not reach them; near the ordinary size they are dropped. */
  function madhesia(v) {
    var g = gjatesia(v), e = FONT_EMRAT[v] || (g && g.nj !== '%' && g.nj !== 'em' && g.nj !== 'ex' && g.nj !== 'ch' && g.px !== null ? g.px / 16 : null);
    if (e === null || e === undefined) return v === 'smaller' || v === 'larger' || (g && (g.nj === 'em' || g.nj === '%')) ? v : null;
    return e >= 0.7 && e <= 1.35 ? null : Math.round(Math.min(2, Math.max(0.75, e)) * 100) / 100 + 'em';
  }
  /** `rrenje`: the rule is about the page itself (html or body), whose margins are ours. */
  function pastroStilin(st, rrenje) {
    var emrat = [];
    for (var i = 0; i < st.length; i++) emrat.push(st[i]);
    emrat.forEach(function (p) {
      if (p.indexOf('--') === 0) return;
      var v = st.getPropertyValue(p).trim(), vl = v.toLowerCase(), g = gjatesia(vl);
      function hiq() { st.removeProperty(p); }
      function vendos(x) { st.setProperty(p, x, st.getPropertyPriority(p)); }
      if (p === 'font-family') { if (/mono|courier|consolas|menlo/.test(vl)) vendos('monospace'); else hiq(); return; }
      if (HIQ.test(p) || v === '' || /\d(vw|vh|vmin|vmax|vi|vb|dvh|svh|lvh)\b|expression|url\(/.test(vl)) { hiq(); return; }
      if (p === 'text-align') { if (!/center|right|end/.test(vl)) hiq(); return; }
      if (p === 'font-size') { var f = rrenje ? null : madhesia(vl); if (f === null) hiq(); else if (f !== vl) vendos(f); return; }
      if (/^(margin|padding)/.test(p)) {
        if (rrenje) { hiq(); return; }
        if (g && ((g.n < 0 && p.indexOf('margin') === 0) || (g.nj === '%' && g.n > 20) || (g.px !== null && Math.abs(g.px) > 96))) hiq();
        return;
      }
      if (p === 'text-indent') { if (g && ((g.px !== null && Math.abs(g.px) > 96) || (g.nj === '%' && Math.abs(g.n) > 25))) hiq(); return; }
      if (/^(height|min-height|max-height)$/.test(p)) { if (rrenje || !(g && g.px !== null && g.px >= 0 && g.px <= 160)) hiq(); return; }
      if (p === 'width') { if (rrenje || !(vl === 'auto' || (g && ((g.nj === '%' && g.n <= 100) || (g.px !== null && g.px <= 320))))) hiq(); return; }
      if ((p === 'white-space' && /nowrap|^pre$/.test(vl)) || (p === 'white-space-collapse' && vl === 'nowrap')) { vendos('pre-wrap'); return; }
      if ((p === 'text-wrap' || p === 'text-wrap-mode') && vl === 'nowrap') { hiq(); return; }
      if (p === 'display' && rrenje && vl !== 'none') hiq();
    });
  }
  function eshteRrenje(selektori) { return /(^|[\s>+~,(])(html|body|:root)(?![\w-])[^\s>+~,]*\s*(,|$)/i.test(selektori); }
  function rregullat(lista) {
    var jashte = '';
    [].forEach.call(lista || [], function (r) {
      if (r.selectorText && r.style) {
        pastroStilin(r.style, eshteRrenje(r.selectorText));
        if (r.style.length) jashte += r.selectorText + '{' + r.style.cssText + '}\n';
      } else if (r.media && r.cssRules) jashte += '@media ' + r.media.mediaText + '{' + rregullat(r.cssRules) + '}\n';
      else if (r.conditionText && r.cssRules) jashte += '@supports ' + r.conditionText + '{' + rregullat(r.cssRules) + '}\n';
      else if (/^@namespace/i.test(r.cssText || '')) jashte += r.cssText + '\n';
      // @font-face, @page, @import and the rest are dropped
    });
    return jashte;
  }
  var IMPORT = /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?[^;]*;/gi;
  /** The text of one sheet as it may be used. The book's @import lines are taken out here and read by the caller. */
  function pastroCss(doc, teksti) {
    var s = doc.createElement('style');
    s.setAttribute('media', 'not all'); // read, never applied to this page
    s.textContent = String(teksti).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(IMPORT, ' ');
    doc.head.appendChild(s);
    try { return rregullat(s.sheet && s.sheet.cssRules); } catch (e) { return ''; } finally { doc.head.removeChild(s); }
  }
  /** A path inside the archive, or null for anything that leads out of it (an address with a scheme, or one starting with two slashes). */
  function shtegu(href, nga) {
    if (!href || /^[a-z][a-z0-9+.-]*:|^\/\//i.test(href)) return null;
    try { var u = new URL(href, 'http://libri.invalid' + nga); return u.host === 'libri.invalid' ? u.pathname : null; } catch (e) { return null; }
  }
  /** Reads a sheet of the book and the sheets it imports, cleaned. `lexo(path)` gives a promise of its text, or nothing. */
  function lexoFleten(doc, lexo, ku, kujtesa, thellesia) {
    if (!ku || thellesia > 3) return Promise.resolve('');
    if (kujtesa[ku] !== undefined) return kujtesa[ku];
    kujtesa[ku] = ''; // two sheets that import each other
    var p = Promise.resolve().then(function () { return lexo(ku); }).then(function (t) {
      if (typeof t !== 'string' || t.length > SKEDAR_MAKS) return '';
      var bashke = [], m, re = new RegExp(IMPORT.source, 'gi'), paKomente = t.replace(/\/\*[\s\S]*?\*\//g, ' ');
      while ((m = re.exec(paKomente)) && bashke.length < 20) bashke.push(lexoFleten(doc, lexo, shtegu(m[1], ku), kujtesa, thellesia + 1));
      return Promise.all(bashke).then(function (x) { return x.join('') + pastroCss(doc, paKomente); });
    }).catch(function () { return ''; });
    kujtesa[ku] = p;
    return p;
  }
  // Our own floor under every chapter: pictures fit the page, long words and lines wrap, the page's margins are ours.
  var TONAT = 'html,body{margin:0!important}body{text-align:left}img,svg,video{max-width:100%!important;max-height:90vh!important;object-fit:contain}table{max-width:100%}pre{white-space:pre-wrap!important}body{overflow-wrap:break-word}';
  function stil(kapitulli, teksti) {
    var e = kapitulli.createElementNS('http://www.w3.org/1999/xhtml', 'style');
    e.textContent = teksti;
    return e;
  }
  /** Cleans one chapter (the parsed XHTML, before it is shown). `kryesori` is this page's document, `rruga` the chapter's path in the archive. */
  function pastroKapitullin(kryesori, kapitulli, rruga, lexo, kujtesa) {
    var scratch = kryesori.createElement('div');
    var te = function (s) { return [].slice.call(kapitulli.querySelectorAll(s)); };
    te('style').forEach(function (s) { s.textContent = pastroCss(kryesori, s.textContent); });
    te('[style]').forEach(function (e) {
      scratch.setAttribute('style', e.getAttribute('style'));
      pastroStilin(scratch.style, /^(html|body)$/i.test(e.localName));
      if (scratch.style.cssText) e.setAttribute('style', scratch.style.cssText); else e.removeAttribute('style');
    });
    // Many old books keep their poems in <pre>, and a poem in typewriter letters is not our page. Code, tables and drawings made of signs stay.
    te('pre').forEach(function (e) {
      if (e.querySelector('code,samp,kbd,tt') || /\S {3,}\S|[|+][-=]{2,}|[\u2500-\u257f]/.test(e.textContent)) return;
      e.style.fontFamily = 'inherit'; e.style.fontSize = 'inherit';
    });
    te('[align]').forEach(function (e) { if (!/^(center|right)$/i.test(e.getAttribute('align'))) e.removeAttribute('align'); });
    te('font,[bgcolor],[text],[link]').forEach(function (e) {
      ['color', 'face', 'size', 'bgcolor', 'text', 'link', 'vlink', 'alink'].forEach(function (a) { e.removeAttribute(a); });
    });
    var koka = te('head')[0];
    var pritjet = te('link').filter(function (l) { return /stylesheet/i.test(l.getAttribute('rel') || ''); }).map(function (l) {
      var alternative = /alternate/i.test(l.getAttribute('rel'));
      var ku = alternative ? null : shtegu(l.getAttribute('href'), rruga);
      var zevendes = stil(kapitulli, '');
      l.parentNode.replaceChild(zevendes, l); // in its place: the order of the sheets is the order of their say
      return lexoFleten(kryesori, lexo, ku, kujtesa, 0).then(function (css) { zevendes.textContent = css; });
    });
    if (koka) koka.insertBefore(stil(kapitulli, TONAT), koka.firstChild);
    return Promise.all(pritjet);
  }
  rrenja.ngjStilet = { pastroCss: pastroCss, shtegu: shtegu, pastroKapitullin: pastroKapitullin };
})(typeof window !== 'undefined' ? window : globalThis);
