// What an EPUB's own file tells, beside its text: whether the seller has locked it, a chapter with a fault in its marks or missing from the file,
// how long each chapter is, and where Project Gutenberg's licence begins. faqja.js asks; nothing here touches the page.
(function (rrenja) {
  'use strict';
  function lexueshem(u) { try { return decodeURIComponent(u); } catch (e) { return u; } }
  function kapitujt(libri) { return (libri.spine && libri.spine.spineItems) || []; }
  var BOSHE = 'area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr';
  /** A chapter written as XML, made ready to be read as HTML: there `<a id="x"/>` would stay open and swallow the rest, and `</br>` be a second line. */
  function siHtml(teksti) {
    return String(teksti).replace(/^\s*<\?xml[^>]*\?>/, '').replace(new RegExp('</(?:' + BOSHE + ')\\s*>', 'gi'), '')
      .replace(new RegExp('<(?!(?:' + BOSHE + ')\\b)([a-z][\\w:-]*)((?:"[^"]*"|\'[^\']*\'|[^\'">])*?)/>', 'gi'), '<$1$2></$1>');
  }
  var MUNGON = '<html xmlns="http://www.w3.org/1999/xhtml" lang="sq"><head><title>Mungon</title></head><body><p style="text-align:center;margin-top:3em"><em>Kjo pjesë mungon në skedar.</em></p></body></html>';
  /**
   * Chapters are read here in place of epub.js, which hands over the browser's English error for one with a fault (`&nbsp;`, a bare `&`, a tag left
   * open) and drops the rest of it, and never answers for one that is not in the file. The fault is read again as HTML, as other readers do.
   */
  function ruajKapitujt(libri) {
    var arkivi = libri.archive;
    if (!arkivi || !arkivi.request || !arkivi.getText) return;
    var siPara = arkivi.request;
    arkivi.request = function (url, lloji) {
      var vete = this, ku = lexueshem(url);
      if (!kapitujt(libri).some(function (s) { return lexueshem(s.url) === ku; })) return siPara.call(vete, url, lloji);
      var fundi = (/\.([a-z]+)$/i.exec(ku) || [])[1], si = /^(html?|xml)$/i.test(fundi || '') ? fundi.toLowerCase() : 'xhtml';
      function mungon() { return vete.handleResponse(MUNGON, 'xhtml'); }
      return Promise.resolve().then(function () { return url && vete.getText(url); }).then(function (t) {
        if (typeof t !== 'string') return mungon();
        var d = vete.handleResponse(t, si);
        return d.querySelector('parsererror') ? vete.handleResponse(siHtml(t), 'html') : d;
      }, mungon);
    };
  }
  /**
   * The percent map reads the chapters for itself. epub.js would share them with the page: it reads one, counts it and lets it go, and if that was the
   * chapter a page turn was laying out at the moment, the page stayed blank or showed the word "undefined".
   * `ngjFundet`: the place of the last letter of every chapter. The end of the map's last block may stand after a line break, which has no place on a page.
   */
  function hartaMeVete(libri) {
    var h = libri.locations, fundet = h.ngjFundet = {};
    h.process = function (s) {
      return Promise.resolve(h.request(s.url)).then(function (d) {
        // A place is counted over what stands on the page: no scripts, and read as HTML, where a table without a <tbody> gets one. In the chapter as it is
        // written every page of such a table would have the same percent, and a jump into it would land at its start.
        [].slice.call(d.querySelectorAll('script')).forEach(function (x) { x.parentNode.removeChild(x); });
        var f = new DOMParser().parseFromString(new XMLSerializer().serializeToString(d.documentElement), 'text/html');
        h._locations = h._locations.concat(h.parse(f.documentElement, s.cfiBase));
        var ec = f.createTreeWalker(f.body, 4), n, e = null, r = f.createRange();
        while ((n = ec.nextNode())) if (/\S/.test(n.data) && n.parentNode.localName !== 'style') e = n;
        if (e) { r.setStart(e, e.data.search(/\S\s*$/)); r.collapse(true); fundet[s.index] = new rrenja.ePub.CFI(r, s.cfiBase).toString(); }
        return new Promise(function (r) { setTimeout(r, h.pause); });
      });
    };
  }
  /** Has the seller locked the chapters? (Fonts alone are often covered too, and such a book opens.) */
  function iKycur(libri) {
    var t = libri.archive && libri.archive.getText && libri.archive.getText('/META-INF/encryption.xml');
    return Promise.resolve(t).then(function (x) {
      if (typeof x !== 'string') return false;
      var kycur = {};
      [].forEach.call(new DOMParser().parseFromString(x, 'text/xml').getElementsByTagNameNS('*', 'CipherReference'), function (c) { kycur['/' + lexueshem(c.getAttribute('URI') || '').replace(/^\//, '')] = true; });
      return kapitujt(libri).some(function (s) { return kycur[lexueshem(s.url)]; });
    }).catch(function () { return false; });
  }
  /** Project Gutenberg's licence, some twenty pages of English after the author's last word: the number of its chapter, or null. Only where it has a file
   *  of its own, the last one; in a file with the text itself the end of the text is not known. */
  function licenca(libri) {
    var s = libri.spine && libri.spine.last && libri.spine.last(), t = s && s.index > 0 && libri.archive && libri.archive.getText && libri.archive.getText(s.url);
    return Promise.resolve(t).then(function (x) {
      var k = typeof x === 'string' ? x.search(/\sid=["']pg-footer["']/) : -1;
      if (k < 0) return null;
      return /[^\s]/.test(x.slice(0, x.lastIndexOf('<', k)).replace(/^[\s\S]*<body\b[^>]*>/i, '').replace(/<[^>]*>/g, '')) ? null : s.index;
    });
  }
  /** Where every chapter begins, as a share of the book's letters, and at the end 1: from the sizes of the files, known before any of them is read.
   *  From the licence on nothing is counted. null when the sizes are not told (an inner field of JSZip). */
  function pjeset(libri, licencaNr) {
    var zip = libri.archive && libri.archive.zip, gjithe = 0;
    if (!zip || !zip.file) return null;
    var fillimet = kapitujt(libri).map(function (s) {
      var para = gjithe, e = zip.file(lexueshem(String(s.url || '').replace(/^\//, ''))), n = e && e._data && e._data.uncompressedSize;
      if (n > 0 && s.linear !== false && !(typeof licencaNr === 'number' && s.index >= licencaNr)) gjithe += n;
      return para;
    });
    return gjithe > 0 ? fillimet.map(function (x) { return x / gjithe; }).concat(1) : null;
  }
  rrenja.ngjArkivi = { siHtml: siHtml, ruajKapitujt: ruajKapitujt, hartaMeVete: hartaMeVete, iKycur: iKycur, licenca: licenca, pjeset: pjeset };
})(typeof window !== 'undefined' ? window : globalThis);
