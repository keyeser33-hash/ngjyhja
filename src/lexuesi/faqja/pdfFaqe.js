// What lies on a drawn PDF page beside its picture and its words: its own links, the caught sentences, the photographs of the dark theme, and
// where on the page a jump goes. Part of the reading page, after pdf.js (the plain functions) and before faqja.js, which draws the page and
// gives this file its hands (`m`). Everything here may be missing or fail without keeping the page away.
(function (rrenja) {
  'use strict';
  /** m: { el (the scrolling area), gjendja, tani (the PDF half's own memory, faqja.js), dergo, shenim, zmadhimi, rivizato, kerce, teksti(n) } */
  rrenja.ngjPdfFaqe = function (m) {
    var P = rrenja.ngjPdf, el = m.el, gjendja = m.gjendja, tani = m.tani;
    var vendosRojen = null, dyGishtat = null, eShikuar = false;
    var afer = [], ndjekur = 0; // the links of the page on the screen, each with the room in which a tap finds it; when one was followed last
    function kutia() { return el.firstElementChild; }
    function divet() { var t = gjendja.pdfTekst; return (t && t.n === gjendja.faqjaVizatuar && t.divs) || []; }
    function vendosKutine(e, k) { e.style.left = k.x + 'px'; e.style.top = k.y + 'px'; e.style.width = k.w + 'px'; e.style.height = k.h + 'px'; return e; }

    // ---- links: the printed contents, the numbers of notes. Web addresses stay inactive.
    function lidhjet(faqe) { // a fault in them must not keep the page away
      return Promise.resolve().then(function () { return faqe.getAnnotations ? faqe.getAnnotations() : []; }).then(function (l) {
        return (l || []).filter(function (x) { return x && x.subtype === 'Link' && x.dest && Array.isArray(x.rect); }).slice(0, 1500);
      }).catch(function (e) { m.shenim(e); return []; });
    }
    function vizatoLidhjet(kuti, vp, l) {
      var kutite = l.map(function (x) {
        var a = vp.convertToViewportPoint(x.rect[0], x.rect[1]), b = vp.convertToViewportPoint(x.rect[2], x.rect[3]);
        return { x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(a[0] - b[0]), h: Math.abs(a[1] - b[1]) };
      });
      var pak = l.length <= 400, b0 = kuti.getBoundingClientRect(); // read before the first box is added: one layout for the whole page
      var fjalet = pak ? divet().map(function (d) { var c = d.getBoundingClientRect(); return { x: c.left - b0.left, y: c.top - b0.top, w: c.width, h: c.height, t: d.textContent }; }) : [];
      // The box of a link is as large as its words. A tap finds a small one from farther off (prekLidhjen), but its box must not grow over the
      // words around it: a finger held on them, to choose a sentence, would find the link instead.
      var gjere = pak ? P.zgjeroKutite(kutite, 28) : kutite;
      afer = kutite.map(function (k, i) {
        var e = vendosKutine(document.createElement('a'), k), t = P.fjaletNeKuti(k, fjalet);
        e.href = '#'; e.className = 'lidhja'; e.setAttribute('aria-label', t ? 'Lidhje: ' + t : 'Lidhje brenda librit');
        e.addEventListener('click', function (ev) {
          ev.preventDefault();
          var tani = Date.now(); if (tani - ndjekur < 400) return; // Chromium may bring a tap beside a link to it as well: one tap, one jump
          ndjekur = tani;
          var t = tekstiIKutise(kuti, k);
          synimiI(l[i].dest).then(function (v) { if (v) m.kerce(v.f, P.eshteShenje(t.t, t.para) ? 'shiko' : 'shko', { pika: v.pika }); }).catch(m.shenim);
        });
        kuti.appendChild(e);
        return { e: e, k: gjere[i] };
      });
    }
    /** A tap at (x, y) of the screen, right beside a small link: the link is followed. Says whether there was one. */
    function prekLidhjen(x, y) {
      var kuti = kutia(), b = kuti && kuti.getBoundingClientRect();
      var q = b && afer.filter(function (a) { var k = a.k; return a.e.parentNode === kuti && x >= b.left + k.x && x <= b.left + k.x + k.w && y >= b.top + k.y && y <= b.top + k.y + k.h; })[0];
      if (q) q.e.click();
      return !!q;
    }
    /** The words inside a box of the drawn page, and what stands right before them on the line ('' after a gap). */
    function tekstiIKutise(kuti, k) {
      var b = kuti.getBoundingClientRect(), r = document.createRange(), t = '', para = '', fundi = null;
      var x0 = b.left + k.x, x1 = x0 + k.w, y0 = b.top + k.y, y1 = y0 + k.h;
      divet().forEach(function (d) {
        var n = d.firstChild, q = n && n.nodeType === 3 ? d.getBoundingClientRect() : null, qy = q && q.top + q.height / 2;
        if (!q || q.bottom < y0 - k.h / 2 || q.top > y1 + k.h / 2 || q.left > x1) return;
        for (var o = 0; o < n.length && t.length < 40; o++) {
          r.setStart(n, o); r.setEnd(n, o + 1);
          var c = r.getBoundingClientRect(), qx = c.left + c.width / 2;
          if (qx >= x0 && qx <= x1) { if (qy >= y0 && qy <= y1) t += n.data.charAt(o); } else if (!t && qx < x0) {
            para = fundi !== null && c.left - fundi > 0.4 * c.height ? n.data.charAt(o) : (para + n.data.charAt(o)).slice(-4); fundi = c.right;
          }
        }
      });
      return { t: t, para: fundi !== null && x0 - fundi > 0.4 * k.h ? '' : para };
    }
    /** The sheet (from 1) and the spot on it that a destination names, or null. */
    async function synimiI(dest) {
      var d = typeof dest === 'string' ? await gjendja.pdf.getDestination(dest) : dest;
      if (!Array.isArray(d) || d[0] === null || d[0] === undefined) return null;
      return { f: (typeof d[0] === 'object' ? await gjendja.pdf.getPageIndex(d[0]) : d[0]) + 1, pika: P.pikaESynimit(d) };
    }

    // ---- photographs in the dark theme: their part of the picture once more, over it, without the turned light (pdf.css)
    function vizatoFotot() {
      var kuti = kutia(), l = tani.fotot;
      if (!l || !kuti || !document.body.classList.contains('erret')) return; // made only when needed; another theme does not draw the page again
      tani.fotot = null;
      var c = kuti.querySelector('canvas'), prova = document.createElement('canvas'), mx = kuti.clientWidth / c.width, my = kuti.clientHeight / c.height;
      prova.width = prova.height = 32;
      var g = prova.getContext('2d', { willReadFrequently: true });
      l.forEach(function (k) {
        try {
          var x = Math.round(k.x0 * c.width), y = Math.round(k.y0 * c.height), w = Math.round(k.x1 * c.width) - x, h = Math.round(k.y1 * c.height) - y;
          if (w < 1 || h < 1) return;
          g.drawImage(c, x, y, w, h, 0, 0, 32, 32);
          if (P.eshteVizatim(g.getImageData(0, 0, 32, 32).data)) return;
          var f = document.createElement('canvas'); f.className = 'foto'; f.width = w; f.height = h;
          f.getContext('2d').drawImage(c, x, y, w, h, 0, 0, w, h);
          kuti.insertBefore(vendosKutine(f, { x: x * mx, y: y * my, w: w * mx, h: h * my }), c.nextSibling);
        } catch (e) { m.shenim(e); }
      });
    }

    // ---- caught sentences: found again by their words on the page they were caught on, and coloured under the text
    function vizatoShenjat() {
      var kuti = kutia(), divs = divet(), shtresa = kuti && kuti.querySelector('.textLayer');
      if (!shtresa || !divs.length) return;
      [].slice.call(kuti.querySelectorAll('.shenja')).forEach(function (e) { e.remove(); });
      var l = tani.shenjat.filter(function (x) { return x && x.faqja === gjendja.faqjaVizatuar && typeof x.teksti === 'string' && typeof x.ngjyra === 'string'; });
      if (!l.length) return;
      var tekstet = divs.map(function (d) { return d.firstChild && d.firstChild.nodeType === 3 ? d.firstChild.data : ''; }), b = kuti.getBoundingClientRect();
      var kthyer = /^(90|270)$/.test(shtresa.getAttribute('data-main-rotation') || ''), pare = {};
      l.forEach(function (x) {
        var pj = P.gjejFjaline(x.teksti, tekstet), celesi = pj && String(pj), kutite = [];
        if (!pj) return;
        if (pare[celesi]) { pare[celesi].push(String(x.id)); return; } // caught twice: coloured once
        var ids = pare[celesi] = [String(x.id)];
        pj.forEach(function (q) {
          var r = document.createRange(), n = divs[q[0]].firstChild; r.setStart(n, q[1]); r.setEnd(n, q[2]);
          if (r.getClientRects) [].forEach.call(r.getClientRects(), function (c) { if (c.width > 0 && c.height > 0) kutite.push({ x: c.left - b.left, y: c.top - b.top, w: c.width, h: c.height }); });
        });
        (kthyer ? kutite : P.bashkoKutite(kutite)).forEach(function (k) {
          var e = vendosKutine(document.createElement('div'), k); e.className = 'shenja'; e.style.background = x.ngjyra; e.ngjIde = ids;
          kuti.insertBefore(e, shtresa);
        });
      });
      shkoTeSynimi(); // the ideas come after the page when the book opens at one
    }

    // ---- where on its page a jump goes: the sentence, the heading, or as far down as the page was when it was left
    function shkoTeSynimi() {
      var q = tani.synimi, kuti = kutia();
      if (!q || q.n !== gjendja.faqjaVizatuar || !kuti) return;
      var lart = null, b = kuti.getBoundingClientRect(), e = el.getBoundingClientRect(), gjate = el.clientHeight;
      if (q.ide) {
        // `ide` true: opened at an idea, and nobody said which: the one that stands highest on the page (their list has an order of its own)
        var l = [].slice.call(kuti.querySelectorAll('.shenja')), cila = q.ide === true ? null : String(q.ide), lartE = function (x) { return x.getBoundingClientRect().top; };
        if (cila === null && l.length) cila = l.reduce(function (a, x) { return lartE(x) < lartE(a) ? x : a; }).ngjIde[0];
        l = l.filter(function (x) { return x.ngjIde.indexOf(cila) >= 0; });
        if (!l.length) { if (!q.pret || tani.shenjat.length) tani.synimi = null; return; } // its words are not here (any more): the page, as it opens
        var r0 = l[0].getBoundingClientRect(), r1 = l[l.length - 1].getBoundingClientRect(), gj = r1.bottom - r0.top;
        if (r0.top < e.top + 8 || r1.bottom > e.top + gjate - 8) lart = r0.top - e.top - Math.max(12, Math.min(0.25 * gjate, (gjate - gj) / 2));
        if (m.zmadhimi() > 1.001 && (r0.left < e.left + 8 || r0.right > e.left + el.clientWidth - 8)) el.scrollLeft += r0.left - e.left - 12;
      } else if (q.pika && tani.vp && tani.vp.convertToViewportPoint) lart = b.top - e.top + tani.vp.convertToViewportPoint(q.pika[0], q.pika[1])[1] - 12;
      else if (typeof q.sy === 'number') lart = b.top - e.top + q.sy * b.height;
      tani.synimi = null;
      if (lart !== null) el.scrollTop += lart;
      tani.lart = el.scrollTop;
    }
    // Whoever scrolls is already reading: a sentence that arrives late must not pull the page away.
    ['touchmove', 'wheel'].forEach(function (e) { el.addEventListener(e, function () { if (tani.synimi && tani.synimi.pret) tani.synimi = null; }, { passive: true }); });

    return {
      lidhjet: lidhjet, prekLidhjen: prekLidhjen, vizatoFotot: vizatoFotot, vizatoShenjat: vizatoShenjat, synimiI: synimiI,
      /** The new page is in its place: everything that lies on it. */
      veshe: function (kuti, faqe, vp, l) {
        tani.vp = vp; tani.fotot = faqe.imageCoordinates ? P.fotot(faqe.imageCoordinates) : null;
        if (!vendosRojen) vendosRojen = P.roja(document);
        vendosRojen(kuti.querySelector('.textLayer'));
        afer = [];
        try { if (l.length) vizatoLidhjet(kuti, vp, l); vizatoFotot(); vizatoShenjat(); shkoTeSynimi(); } catch (e) { m.shenim(e); }
      },
      /** Do the selected letters mean nothing (pdf.js, `palexueshme`)? */
      palexueshme: function (s) {
        var sel = window.getSelection(), r = sel && sel.rangeCount ? sel.getRangeAt(0) : null, rreshtat = '', faqja = '';
        if (!r) return false;
        divet().forEach(function (d) { var t = d.textContent; faqja += t; if (d.firstChild && r.intersectsNode(d.firstChild)) rreshtat += t; });
        return P.palexueshme(s, rreshtat, faqja);
      },
      /** Asked once, at the first page: a book of pictures, no word of which can be selected. A cover or a plate is a picture too, so several
       *  pages of the book must be without a word. */
      shikoSkanimin: async function (n) {
        if (eShikuar || !divetGati()) return;
        eShikuar = true;
        var gj = gjendja.gjithsej, l = [n, n < gj ? n + 1 : n - 1, 1 + Math.floor(gj / 2), 1 + Math.floor(gj * 0.75)].filter(function (x, i, t) { return x >= 1 && x <= gj && t.indexOf(x) === i; });
        for (var i = 0; i < l.length; i++) { var t = await m.teksti(l[i]); if (!t || t.some(function (x) { return String(x.str).trim() !== ''; })) return; }
        m.dergo({ t: 'skanuar' });
      },
      /** Two fingers change the zoom in its own steps (KUFIJTE_E_ZMADHIMIT): the app keeps the number and shows it in "Aa"; here the page is drawn at once. */
      lidhDyGishtat: function () {
        if (dyGishtat) return;
        var MIN = P.ZMADHIMI.min, MAKS = P.ZMADHIMI.max, HAPI = P.ZMADHIMI.hap;
        dyGishtat = P.dyGishta(el, function () { return gjendja.lloji === 'pdf' && gjendja.pamja ? kutia() : null; },
          function () { var z = gjendja.zmadhimiVizatuar || 1; return [MIN / z, MAKS / z]; },
          function (f, ankora) {
            var re = P.zmadhimiPas(gjendja.zmadhimiVizatuar || 1, f), e = el.getBoundingClientRect();
            if (re === m.zmadhimi()) return false;
            tani.ankora = { x: ankora.x - e.left, y: ankora.y - e.top, sx: ankora.sx, sy: ankora.sy };
            gjendja.pamja.zmadhimi = re; el.classList.toggle('zmadhuar', re > 1.001);
            m.dergo({ t: 'zmadhimi', v: Math.round(re * 100) });
            m.rivizato();
            return true;
          });
      }
    };
    function divetGati() { return !!(gjendja.pdfTekst && gjendja.pdfTekst.divs); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
