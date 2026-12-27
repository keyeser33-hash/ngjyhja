// The book's own look (rule 130). The page's Content-Security-Policy refuses every stylesheet that is a file, so the book's sheets are read out
// of its archive, cleaned of what is ours (font, size of running text, line height, colours, page margins, columns, justification) and of what
// would break the pages, and put into the chapter as text before epub.js lays it out. Nothing is ever asked of the network.
(function (rrenja) {
  'use strict';
  var SKEDAR_MAKS = 512 * 1024;
  // Ours in any case, so they are dropped wherever the book says them.
  var HIQ = /^(color|background(-.*)?|font-family|line-height|position|top|right|bottom|left|inset(-.*)?|z-index|columns|column-(count|width|span|fill|gap|rule.*)|overflow(-[xy])?|(-webkit-|-epub-)?writing-mode|text-orientation|direction|transform|translate|rotate|scale|zoom|opacity|filter|mix-blend-mode|box-shadow|text-shadow|min-width|min-inline-size|min-block-size|block-size|inline-size|-webkit-text-fill-color|-webkit-text-stroke.*|.*-color|-webkit-column.*|text-align-last|text-justify|(-webkit-)?user-select|-webkit-touch-callout|pointer-events|touch-action)$/;

  function gjatesia(v) {
    var m = /^(-?\d*\.?\d+)(px|pt|em|rem|ex|ch|%|pc|cm|mm|in)?$/.exec(String(v).trim());
    if (!m) return null;
    var n = parseFloat(m[1]), nj = m[2] || '';
    var px = { px: 1, pt: 4 / 3, pc: 16, cm: 37.8, mm: 3.78, in: 96, em: 16, rem: 16, ex: 8, ch: 8 }[nj];
    return { n: n, nj: nj, px: px ? n * px : null };
  }
  var FONT_EMRAT = { 'xx-small': 0.6, 'x-small': 0.75, small: 0.85, medium: 1, large: 1.2, 'x-large': 1.45, 'xx-large': 1.8, 'xxx-large': 2 };
  // The reader's size is one measure, --ngj-baza, which faqja.js gives to every chapter. Absolute sizes of the book are shares of it, so the size
  // buttons reach them and they do not multiply when one stands inside another. Near the ordinary size they are ours; only in a title and in
  // code (`ku`, see shtesat) they keep the book's proportion, or a title of 14pt would be as small as the text.
  var BAZA = 'var(--ngj-baza,1rem)';
  function dyShifra(n) { return Math.round(n * 100) / 100; }
  function pjesa(e, ku) {
    if (e < 0.7 || e > 1.35) return dyShifra(Math.min(2, Math.max(0.75, e)));
    return ku === 'titull' ? dyShifra(Math.max(1, e)) : ku === 'kod' ? dyShifra(Math.min(1, e)) : 1;
  }
  var DHJETE = 0.625; // html{font-size:62.5%}: the book counts in tens of pixels, so its 1.6rem is the ordinary size (--ngj-rem is then 1)
  /** What a size of the book becomes, or null for one that is dropped. Shares of the size around it (em, %) stay as they are. */
  function madhesia(v, ku) {
    var g = gjatesia(v), nj = g ? g.nj : '';
    if (v === 'smaller' || v === 'larger' || nj === 'em' || nj === '%') return v;
    var e = FONT_EMRAT[v] || (g && nj !== 'ex' && nj !== 'ch' && g.px !== null ? g.px / 16 : null);
    if (e === null) return null;
    var a = pjesa(e, ku), b = nj === 'rem' ? pjesa(e * DHJETE, ku) : a;
    return a === 1 && (b === 1 || ku !== 'kod') ? BAZA : 'calc(' + BAZA + '*' + (a === b ? a : '(' + a + ' + ' + dyShifra(b - a) + '*var(--ngj-rem,0))') + ')';
  }
  function numeronMeDhjete(v, rrenje) { return /^(62\.5%|0?\.625r?em)$/.test(v) || (rrenje === 'html' && v === '10px'); }
  function ndryshon(v) { return !/^(|1em|100%|inherit)$/.test(v); }
  function trupi(v, rrenje) { return numeronMeDhjete(v, rrenje) ? 'calc(' + BAZA + '*' + DHJETE + ')' : 'initial'; }
  /** The page's own size is ours, but a book that counts in tens of pixels sizes everything else by it: that much of it is remembered. */
  function madhesiaRrenjes(st, rrenje, v, perparesia) {
    if (rrenje === 'html') st.setProperty('--ngj-rem', numeronMeDhjete(v, rrenje) ? '1' : '0', perparesia);
    if (rrenje === 'html' || ndryshon(v)) st.setProperty('--ngj-trupi', trupi(v, rrenje), perparesia);
  }
  /** A box the book keeps from the eye, for those who listen: put aside, and one dot large or cut to nothing. */
  function eFshehur(st) {
    function pike(p) { var g = gjatesia(st.getPropertyValue(p)); return !!g && (g.n === 0 || (g.px !== null && g.px <= 1)); }
    return /^(absolute|fixed)$/.test(st.getPropertyValue('position')) && ((pike('width') && pike('height')) || /inset\((50|100)%\)/.test(st.getPropertyValue('clip-path')) ||
      /^rect\(([01])(px)?([,\s]+\1(px)?){3}\)$/.test(st.getPropertyValue('clip')));
  }
  var FSHEHUR = { position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', 'clip-path': 'inset(50%)' };
  /** `rrenje`: 'html' or 'body' when the rule is about the page itself, whose margins are ours; otherwise empty. */
  function pastroStilin(st, rrenje) {
    var emrat = [], fshehur = !rrenje && eFshehur(st);
    for (var i = 0; i < st.length; i++) emrat.push(st[i]);
    emrat.forEach(function (p) {
      if (p.indexOf('--') === 0) return;
      var v = st.getPropertyValue(p).trim(), vl = v.toLowerCase(), g = gjatesia(vl);
      function hiq() { st.removeProperty(p); }
      function vendos(x) { st.setProperty(p, x, st.getPropertyPriority(p)); }
      if (p === 'font-family') { if (/mono|courier|consolas|menlo/.test(vl)) vendos('monospace'); else hiq(); return; }
      if (HIQ.test(p) || v === '' || /\d(vw|vh|vmin|vmax|vi|vb|dvh|svh|lvh)\b|expression|url\(/.test(vl)) { hiq(); return; }
      // not dropped: what stands inside something centred would then be centred too
      if (p === 'text-align') { if (/justify|auto/.test(vl)) vendos('start'); return; }
      if (p === 'font-size') {
        if (rrenje) { madhesiaRrenjes(st, rrenje, vl, st.getPropertyPriority(p)); hiq(); return; }
        var f = madhesia(vl);
        if (f === null) hiq(); else if (f !== vl) vendos(f);
        return;
      }
      if (/^(margin|padding)/.test(p)) {
        if (rrenje) { hiq(); return; }
        if (g && ((g.n < 0 && p.indexOf('margin') === 0) || (g.nj === '%' && g.n > 20) || (g.px !== null && Math.abs(g.px) > 96))) hiq();
        return;
      }
      if (p === 'text-indent') { if (g && ((g.px !== null && Math.abs(g.px) > 96) || (g.nj === '%' && Math.abs(g.n) > 25))) hiq(); return; }
      if (/^(height|min-height|max-height)$/.test(p)) {
        if (rrenje || !(g && g.px !== null && g.px >= 0 && g.px <= 160)) hiq();
        else {
          // a box of text is at least so tall, and grows with our letters: TONAT takes the fixed height away, and an `!important` would keep it
          if (p === 'height' && !st.getPropertyValue('min-height')) st.setProperty('min-height', v, st.getPropertyPriority(p));
          if (p !== 'min-height') st.setProperty(p, v, '');
        }
        return;
      }
      if (p === 'width') { if (rrenje || !(vl === 'auto' || (g && ((g.nj === '%' && g.n <= 100) || (g.px !== null && g.px <= 320))))) hiq(); return; }
      if ((p === 'white-space' && /nowrap|^pre$/.test(vl)) || (p === 'white-space-collapse' && vl === 'nowrap')) { vendos('pre-wrap'); return; }
      if ((p === 'text-wrap' || p === 'text-wrap-mode') && vl === 'nowrap') { hiq(); return; }
      if (p === 'display' && rrenje && vl !== 'none') hiq();
    });
    if (fshehur) { st.removeProperty('min-height'); Object.keys(FSHEHUR).forEach(function (p) { st.setProperty(p, FSHEHUR[p], 'important'); }); }
  }
  // A sheet does not know its elements, so what depends on them is said in a second rule, right after the book's own: [which elements, what].
  // `para`: what the book said, read before it was cleaned.
  var BLLOQE = 'div,section,article,blockquote,p,pre,ul,ol,dl,table,figure,aside,header,footer,main,nav';
  var VENDET = { titull: 'h1,h2,h3,h4,h5,h6,h1 *,h2 *,h3 *,h4 *,h5 *,h6 *', kod: 'pre,code,kbd,samp,tt,sup,sub,small,sup *,sub *,small *' }; // `kod`: what is smaller than the text by itself
  function siIshte(st) {
    var foto = st.getPropertyValue('background-image'), ngjyra = st.getPropertyValue('background-color');
    return { madhesia: st.getPropertyValue('font-size').trim().toLowerCase(), lartesia: st.getPropertyValue('max-height'), sfond: /url\(|gradient\(/.test(foto) || !/^(|none|transparent|initial|inherit|unset|revert|white|rgb\(255, 255, 255\)|rgba\(.*, 0\))$/.test(ngjyra) };
  }
  var GJATE = 'data-ngj-gjate';
  /** Marks the boxes that could be taller than a page, before the sheets are read: measured in the browser, 130 letters in half the width of a small
   *  phone, at the largest letters, still fit; a line of its own counts as twenty. A picture may be of any height. */
  function shenoTeGjatat(kapitulli) {
    [].forEach.call(kapitulli.querySelectorAll(BLLOQE), function (e) {
      var pre = e.localName === 'pre' ? [e] : [].slice.call(e.querySelectorAll('pre'));
      var rreshta = pre.reduce(function (n, x) { return n + x.textContent.split('\n').length - 1; }, e.querySelectorAll('br,p,div,li,dt,dd,tr,h1,h2,h3,h4,h5,h6').length);
      if (e.textContent.replace(/\s+/g, ' ').length + 20 * rreshta > 130 || e.querySelector('img,svg,video')) e.setAttribute(GJATE, '');
    });
  }
  function shtesat(st, para) {
    var x = [];
    function shto(p, elementet, vlera) { x.push([elementet, vlera + (st.getPropertyPriority(p) ? '!important' : '')]); }
    // a box set as one letter of a line is never split between pages: a poem longer than the screen would lose its last lines. A short one
    // stays as the book has it (shenoTeGjatat).
    if (/^(-webkit-)?inline-/.test(st.getPropertyValue('display'))) shto('display', ':is(' + BLLOQE + ')[' + GJATE + ']', 'display:block');
    // the height of a small picture: epub.js and TONAT say theirs with !important. Where the book lets a picture be large again, epub.js's own
    // limit (.95 of the page without its 40px), or the line under a tall picture would go to the next page
    if (para.lartesia) x.push(['img,svg,video', 'max-height:' + (st.getPropertyValue('max-height') || 'calc(95vh - 38px)') + '!important']);
    // the size of the page's text, said through a class of <body>
    if (ndryshon(para.madhesia)) shto('font-size', 'body', '--ngj-trupi:' + trupi(para.madhesia));
    // a line between two scenes that the book draws with a background, which is ours: drawn as a line
    if (para.sfond && /^(|none|hidden)$/.test(st.getPropertyValue('border-top-style'))) shto('border-top-style', 'hr', 'border-top:1px solid');
    if (madhesia(para.madhesia) === BAZA) Object.keys(VENDET).forEach(function (ku) {
      var m = madhesia(para.madhesia, ku);
      if (m !== BAZA) shto('font-size', VENDET[ku], 'font-size:' + m);
    });
    return x;
  }
  /** Is this one selector about the page itself: 'html', 'body', or empty. What stands inside brackets does not count: p:not(.a, body). */
  function rrenjaE(selektori) {
    var m = /(^|[\s>+~])(html|body|:root)(?![\w-])[^\s>+~]*$/i.exec(selektori.replace(/\\.|\[[^\]]*\]|\([^()]*\)/g, ''));
    return !m ? '' : m[2].toLowerCase() === 'body' ? 'body' : 'html';
  }
  /** The selectors of a list: cut at its commas, not at those inside brackets or quotes. */
  function ndaj(lista) {
    var pjeset = [], nga = 0, thelle = 0, kuote = '';
    for (var i = 0; i <= lista.length; i++) {
      var c = lista.charAt(i);
      if (i === lista.length || (c === ',' && !thelle && !kuote)) { pjeset.push(lista.slice(nga, i).trim()); nga = i + 1; }
      else if (c === '\\') i++;
      else if (kuote) { if (c === kuote) kuote = ''; }
      else if (c === '"' || c === "'") kuote = c;
      else if (c === '(' || c === '[') thelle++;
      else if (c === ')' || c === ']') thelle--;
    }
    return pjeset;
  }
  function rregullat(lista) {
    var jashte = '';
    [].forEach.call(lista || [], function (r) {
      if (r.selectorText && r.style) {
        // `body, p, div {margin:0}` speaks of the page and of its paragraphs: each part is cleaned as what it is
        var siErdhi = r.style.cssText, para = siIshte(r.style), grupet = {};
        ndaj(r.selectorText).forEach(function (s) { var k = rrenjaE(s); (grupet[k] = grupet[k] || []).push(s); });
        Object.keys(grupet).forEach(function (k, i) {
          if (i > 0) r.style.cssText = siErdhi;
          pastroStilin(r.style, k);
          if (r.style.length) jashte += grupet[k].join(', ') + '{' + r.style.cssText + '}\n';
          if (!k) shtesat(r.style, para).forEach(function (x) {
            jashte += grupet[k].map(function (s) { return ':is(' + s + '):where(' + x[0] + ')'; }).join(',') + '{' + x[1] + '}\n';
          });
        });
      } else if (r.media && r.cssRules) jashte += '@media ' + r.media.mediaText + '{' + rregullat(r.cssRules) + '}\n';
      else if (r.conditionText && r.cssRules) jashte += '@supports ' + r.conditionText + '{' + rregullat(r.cssRules) + '}\n';
      else if (/^@namespace/i.test(r.cssText || '')) jashte += r.cssText + '\n';
      // @font-face, @page, @import and the rest are dropped
    });
    return jashte;
  }
  var IMPORT = /@import\s+(?:url\(\s*)?["']?([^"')\s;]+)["']?\s*\)?([^;]*);/gi; // the address, and when it applies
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
  /** `@import url(b.css) print;`: the sheet applies only there. Said around its text here, not in the memory: another sheet may read it plain. */
  function vetemKur(kushti) {
    return function (css) { return css && kushti && !/^(layer|supports)\b/i.test(kushti) && /^([^{}()"'\\]|\([^{}()"'\\]*\))*$/.test(kushti) ? '@media ' + kushti + '{' + css + '}\n' : css; };
  }
  /** Reads a sheet of the book and the sheets it imports, cleaned. `lexo(path)` gives a promise of its text, or nothing. */
  function lexoFleten(doc, lexo, ku, kujtesa, thellesia) {
    if (!ku || thellesia > 3) return Promise.resolve('');
    if (kujtesa[ku] !== undefined) return kujtesa[ku];
    kujtesa[ku] = ''; // two sheets that import each other
    var p = Promise.resolve().then(function () { return lexo(ku); }).then(function (t) {
      if (typeof t !== 'string' || t.length > SKEDAR_MAKS) return '';
      var bashke = [], m, re = new RegExp(IMPORT.source, 'gi'), paKomente = t.replace(/\/\*[\s\S]*?\*\//g, ' ');
      while ((m = re.exec(paKomente)) && bashke.length < 20) bashke.push(Promise.resolve(lexoFleten(doc, lexo, shtegu(m[1], ku), kujtesa, thellesia + 1)).then(vetemKur(m[2].trim())));
      return Promise.all(bashke).then(function (x) { return x.join('') + pastroCss(doc, paKomente); });
    }).catch(function () { return ''; });
    kujtesa[ku] = p;
    return p;
  }
  // Our own floor under every chapter: the reader's size, pictures that fit the page, long words and lines that wrap, and pages whose margins are
  // ours (a border or a width on them moves every page a little further than the one before). A box of text that the book gave a fixed height,
  // for its own letters, is as tall as ours need; tables do that by themselves. The body's size stays a plain %: from a length or a calc() the
  // browser would no longer make code smaller than the text by itself.
  var TONAT = 'html,body{margin:0!important;border:0!important;float:none!important}html{font-size:100%!important;max-width:none!important;padding:0!important}' +
    'body{text-align:start;overflow-wrap:break-word;font-size:var(--ngj-trupi,var(--ngj-madh,100%))!important}' +
    'img,svg,video{max-width:100%!important;max-height:90vh!important;object-fit:contain}table{max-width:100%}pre{white-space:pre-wrap!important}' +
    ':not(html,body,img,svg,svg *,hr,video,canvas,object,table,thead,tbody,tfoot,tr,td,th,:empty){height:auto!important;max-height:none!important}' +
    'table[data-ngj-tabela]{font-size:var(--ngj-tabela)!important;width:auto!important;min-width:0!important;margin-left:0!important;margin-right:0!important}' +
    'table[data-ngj-tabela] :is(td,th,col){width:auto!important;padding-left:2px!important;padding-right:2px!important;white-space:normal!important}' +
    'table[data-ngj-tabela] img{max-width:var(--ngj-kolona)!important}' +
    'table[data-ngj-tabela~="3"] :is(td,th):not([data-ngj-shkurt]),table[data-ngj-tabela~="4"] :is(td,th){overflow-wrap:anywhere!important}' +
    'table[data-ngj-tabela~="4"] :is(td,th,td *,th *){font-size:inherit!important}';
  function gj(st, p) { return parseFloat(st[p]) || 0; }
  /**
   * A table asks for the room of its longest words, and one wider than the page is printed over the text of the next. Only for such a table, and only
   * as far as needed: 1 smaller letters and no air between the cells, 2 a little smaller still, 3 long words may break (never a short one or a number:
   * 13 would become 1 and 3), 4 as small as it takes, and everything may break. Measured again each time. Tells whether anything is, or was, narrower.
   * The innermost first: a chapter that stands whole inside a table is too wide only through a table in it, and its text keeps its size.
   */
  function ngushtoTabelat(dok) {
    var trupiD = dok.body, dritarja = dok.defaultView, tabelat = [].slice.call(dok.querySelectorAll('table'));
    if (!tabelat.length || !trupiD || !dritarja) return false;
    var ndryshoi = false;
    tabelat.forEach(function (t) { if (t.hasAttribute('data-ngj-tabela')) { ndryshoi = true; t.removeAttribute('data-ngj-tabela'); } });
    // one page is as wide as the body without its padding (epub.js asks for wider columns than fit there); the next begins a gap further on
    var cs = dritarja.getComputedStyle(trupiD), majtas = gj(cs, 'paddingLeft');
    var kolona = trupiD.clientWidth - majtas - gj(cs, 'paddingRight'), hapi = kolona + gj(cs, 'columnGap'), x0 = trupiD.getBoundingClientRect().left + majtas;
    if (!(kolona > 0)) return ndryshoi;
    // what the tables around this one still need on its right side
    function ane(t) {
      var n = 0, e = t.parentElement;
      for (; e && e.closest('table'); e = e.parentElement) { var st = dritarja.getComputedStyle(e); n += gj(st, 'paddingRight') + gj(st, 'borderRightWidth') + (e.localName === 'table' ? gj(st, 'borderSpacing') : 0); }
      return n;
    }
    // the widest of its pieces (one on every page it runs over), counted from the edge of the piece's own page
    function mat(t) {
      var fundi = kolona - ane(t), g = { t: t, gjeresia: 0, vendi: fundi };
      [].forEach.call(t.getClientRects(), function (r) {
        var x = Math.max(0, (((r.left - x0 + 1) % hapi) + hapi) % hapi - 1);
        if (x + r.width - fundi > g.gjeresia - g.vendi) { g.gjeresia = r.width; g.vendi = fundi - x; }
      });
      return g;
    }
    function eGjere(g) { return g.gjeresia > g.vendi + 1; }
    function thellesia(t) { // how many tables deep it is filled
      return [].reduce.call(t.querySelectorAll('table'), function (n, x) { var k = 1; while ((x = x.parentElement.closest('table')) !== t) k++; return Math.max(n, k); }, 0);
    }
    var shtresat = [];
    tabelat.forEach(function (t) { var k = thellesia(t); (shtresat[k] = shtresat[k] || []).push(t); });
    shtresat.forEach(function (shtresa, k) {
      var gjera = shtresa.map(mat).filter(eGjere);
      gjera.forEach(function (g) { g.shkronjat = gj(dritarja.getComputedStyle(g.t), 'fontSize') || 16; });
      for (var i = 1; i <= 4 && gjera.length; i++) {
        gjera.forEach(function (g) {
          if (i === 1) {
            var kolonat = Math.max.apply(null, [].map.call(g.t.rows || [], function (r) { return r.cells.length; }).concat(1));
            g.t.style.setProperty('--ngj-kolona', Math.floor((g.vendi - 4) / kolonat) - 8 + 'px');
            [].forEach.call(g.t.querySelectorAll('td,th'), function (q) { if (!/\S{6}/.test(q.textContent) || /^[\s\d.,:;%()+*†–—-]+$/.test(q.textContent)) q.setAttribute('data-ngj-shkurt', ''); });
          }
          g.t.setAttribute('data-ngj-tabela', '1 2 3 4'.slice(0, 2 * i - 1));
          // a table that holds others first gives up only its air: the words in it are the chapter's
          g.t.style.setProperty('--ngj-tabela', dyShifra(g.shkronjat * [k ? 1 : 0.85, Math.max(0.75, 0.83 * g.vendi / g.gjeresia), 0.75, 0.6][i - 1]) + 'px');
        });
        ndryshoi = true;
        gjera = gjera.map(function (g) { var tani = mat(g.t); tani.shkronjat = g.shkronjat; return tani; }).filter(eGjere);
      }
    });
    return ndryshoi;
  }
  /** A picture may fill less than its box, which our two limits cut to another shape: what share of it, for the light ground that a drawing gets at night
   *  (faqja.js). One pixel less on the two free sides, or a thin light line would show beside a photograph. Read first, written after: one layout for all. */
  function matFotot(dok) {
    var w = dok.defaultView;
    [].map.call(dok.querySelectorAll('img:not([data-ngj-foto])'), function mat(e) {
      if (!e.naturalWidth || !e.naturalHeight) { if (!e.complete) e.addEventListener('load', function () { vendos(mat(e)); }, { once: true }); return null; }
      var st = w.getComputedStyle(e), gjere = e.clientWidth - gj(st, 'paddingLeft') - gj(st, 'paddingRight'), larte = e.clientHeight - gj(st, 'paddingTop') - gj(st, 'paddingBottom');
      var x = st.objectFit === 'contain' && gjere > 0 && larte > 0 ? e.naturalWidth / e.naturalHeight / (gjere / larte) : 1; // the picture's shape against the box's
      function pjesa(p) { return 'calc(' + dyShifra(100 * p) + '% - 2px)'; }
      return [e, x < 0.99 ? pjesa(x) + ' 100%' : x > 1.01 ? '100% ' + pjesa(1 / x) : null];
    }).forEach(vendos);
    function vendos(m) { if (!m) return; if (m[1]) m[0].style.setProperty('--ngj-foto', m[1]); else m[0].style.removeProperty('--ngj-foto'); }
  }
  function stil(kapitulli, teksti) {
    var e = kapitulli.createElementNS('http://www.w3.org/1999/xhtml', 'style');
    e.textContent = teksti;
    return e;
  }
  /** Cleans one chapter (the parsed XHTML, before it is shown). `kryesori` is this page's document, `rruga` the chapter's path in the archive. */
  function pastroKapitullin(kryesori, kapitulli, rruga, lexo, kujtesa) {
    var scratch = kryesori.createElement('div');
    var te = function (s) { return [].slice.call(kapitulli.querySelectorAll(s)); };
    shenoTeGjatat(kapitulli);
    te('style').forEach(function (s) { s.textContent = pastroCss(kryesori, s.textContent); });
    te('[style]').forEach(function (e) {
      scratch.setAttribute('style', e.getAttribute('style'));
      var para = siIshte(scratch.style), rrenje = /^(html|body)$/i.test(e.localName) ? e.localName.toLowerCase() : '';
      pastroStilin(scratch.style, rrenje);
      if (!rrenje) shtesat(scratch.style, para).forEach(function (x) { if (e.matches(x[0])) scratch.style.cssText += x[1]; });
      if (scratch.style.cssText) e.setAttribute('style', scratch.style.cssText); else e.removeAttribute('style');
    });
    // Many old books keep their poems in <pre>, and a poem in typewriter letters is not our page. Code, tables and drawings made of signs stay.
    te('pre').forEach(function (e) {
      if (e.querySelector('code,samp,kbd,tt') || /(^|[\s_-])(program(listing)?|screen|source(code)?|code|listing|highlight)([\s_-]|$)/i.test(e.className) || /\S {3,}\S|[|+][-=]{2,}|[\u2500-\u257f]/.test(e.textContent)) return;
      e.style.fontFamily = 'inherit'; e.style.fontSize = 'inherit';
    });
    te('[align]').forEach(function (e) {
      var a = e.getAttribute('align').toLowerCase();
      // on a picture or a table it is no matter of text: it stands at the side and squeezes the lines
      if (/^(left|justify)$/.test(a) && !/^(img|table|iframe|object|embed|applet|hr)$/i.test(e.localName)) e.setAttribute('align', a === 'left' ? a : 'start');
      else if (!/^(center|right)$/.test(a)) e.removeAttribute('align');
    });
    // An address outside the book opens nothing here (rule 130): it stays as words, not as a link that does not answer.
    te('a[href],area[href]').forEach(function (e) { if (/^\s*([a-z][a-z0-9+.-]*:|\/\/)/i.test(e.getAttribute('href'))) e.removeAttribute('href'); });
    // A photograph, or a cover inside an svg, has a ground of its own: the light one that a drawing gets at night is not for it (faqja.js, pamjaEpub).
    te('img,svg').forEach(function (e) { if (e.localName === 'svg' ? e.querySelector('image') : /\.jpe?g([?#]|$)/i.test(e.getAttribute('src') || '')) e.setAttribute('data-ngj-foto', ''); });
    te('font,[bgcolor],[text],[link]').forEach(function (e) {
      ['color', 'face', 'size', 'bgcolor', 'text', 'link', 'vlink', 'alink'].forEach(function (a) { e.removeAttribute(a); });
    });
    var koka = te('head')[0];
    var pritjet = te('link').filter(function (l) { return /stylesheet/i.test(l.getAttribute('rel') || ''); }).map(function (l) {
      var alternative = /alternate/i.test(l.getAttribute('rel'));
      var ku = alternative ? null : shtegu(l.getAttribute('href'), rruga);
      var zevendes = stil(kapitulli, ''), kur = l.getAttribute('media');
      if (kur) zevendes.setAttribute('media', kur); // a sheet for print stays one
      l.parentNode.replaceChild(zevendes, l); // in its place: the order of the sheets is the order of their say
      return lexoFleten(kryesori, lexo, ku, kujtesa, 0).then(function (css) { zevendes.textContent = css; });
    });
    if (koka) koka.insertBefore(stil(kapitulli, TONAT), koka.firstChild);
    return Promise.all(pritjet);
  }
  /** The chapter as epub.js writes it out, XML, on its way into the frame, which reads it as HTML: there `>` in a sheet is no longer written `&gt;`,
   *  and the browser would drop the rule. `&lt;` stays, so a sheet can never close its own tag. */
  function siHtml(teksti) {
    return String(teksti).replace(/(<style\b(?:[^>]*[^\/>])?>)([\s\S]*?)<\/style>/gi, function (x, hapja, css) { return hapja + css.replace(/&gt;/g, '>').replace(/&amp;/g, '&') + '</style>'; });
  }
  rrenja.ngjStilet = { pastroCss: pastroCss, shtegu: shtegu, pastroKapitullin: pastroKapitullin, siHtml: siHtml, ngushtoTabelat: ngushtoTabelat, matFotot: matFotot };
})(typeof window !== 'undefined' ? window : globalThis);
