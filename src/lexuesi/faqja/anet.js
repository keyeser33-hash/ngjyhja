// "Prit anët" (rule 131): what is printed on a PDF page, and how much the page may grow. Part of the reading page, before faqja.js.
(function (rrenja) {
  'use strict';
  var NDRYSHIMI = 32; // how far from the paper's colour a pixel is before it is print
  var PIKLA = 3; // fewer connected pixels than this are a speck
  var ANA = 0.015; // margin left on each side, share of the page's width
  var MAKS = 2;
  /** The box of what is printed, as shares of the picture: {x0, y0, x1, y1}, or null for a page with nothing on it. `d` is RGBA.
   *  The paper is the commonest colour, so a scan with dark edges counts its edges as print and stays whole. */
  function kutia(d, w, h) {
    var n = w * h, sa = {}, me = null, i, k;
    for (i = 0; i < n; i++) {
      k = ((d[4 * i] >> 4) << 8) | ((d[4 * i + 1] >> 4) << 4) | (d[4 * i + 2] >> 4);
      var x = sa[k] || (sa[k] = { n: 0, r: 0, g: 0, b: 0 });
      x.n++; x.r += d[4 * i]; x.g += d[4 * i + 1]; x.b += d[4 * i + 2];
      if (!me || x.n > me.n) me = x;
    }
    if (!me) return null;
    var r = me.r / me.n, g = me.g / me.n, b = me.b / me.n, boje = new Uint8Array(n);
    for (i = 0; i < n; i++) if (Math.max(Math.abs(d[4 * i] - r), Math.abs(d[4 * i + 1] - g), Math.abs(d[4 * i + 2] - b)) > NDRYSHIMI) boje[i] = 1;
    var x0 = w, y0 = h, x1 = -1, y1 = -1, rradha = [];
    for (i = 0; i < n; i++) {
      if (boje[i] !== 1) continue;
      boje[i] = 2; rradha.length = 0; rradha.push(i);
      for (var q = 0; q < rradha.length; q++) {
        var p = rradha[q], px = p % w, py = (p - px) / w;
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          var ax = px + dx, ay = py + dy, t = ay * w + ax;
          if (ax >= 0 && ax < w && ay >= 0 && ay < h && boje[t] === 1) { boje[t] = 2; rradha.push(t); }
        }
      }
      if (rradha.length < PIKLA) continue;
      for (var m = 0; m < rradha.length; m++) {
        var cx = rradha[m] % w, cy = (rradha[m] - cx) / w;
        if (cx < x0) x0 = cx; if (cx > x1) x1 = cx; if (cy < y0) y0 = cy; if (cy > y1) y1 = cy;
      }
    }
    return x1 < 0 ? null : { x0: x0 / w, y0: y0 / h, x1: (x1 + 1) / w, y1: (y1 + 1) / h };
  }
  /** How many times a page with this box may grow before its print meets the edges: 1 to 2. */
  function eFaqes(k) { return k ? Math.min(MAKS, Math.max(1, 1 / (k.x1 - k.x0 + 2 * ANA))) : MAKS; }
  /** The book's one factor from the boxes of a few pages: the middle one, so a full-page picture or a title page does not decide. */
  function eLibrit(kutite) {
    var f = kutite.filter(Boolean).map(eFaqes).sort(function (a, b) { return a - b; });
    return f.length ? f[Math.floor(f.length / 2)] : 1;
  }
  /** The pages looked at for the book's factor: the current one and a few spread through it. */
  function mostrat(tani, gjithsej) {
    var l = [tani, 1 + Math.round(gjithsej * 0.2), 1 + Math.round(gjithsej * 0.4), 1 + Math.round(gjithsej * 0.6), 1 + Math.round(gjithsej * 0.8)];
    return l.filter(function (n, i) { return n >= 1 && n <= gjithsej && l.indexOf(n) === i; });
  }
  /** Where the page is scrolled to sideways so that its print starts at the left edge, or sits in the middle when it is narrower.
   *  `gj`: the page's width on screen, `dukshme`: the screen's. */
  function fillimi(k, gj, dukshme) {
    if (!k || gj <= dukshme) return 0;
    var anash = Math.max(ANA * gj, (dukshme - (k.x1 - k.x0) * gj) / 2);
    return Math.max(0, Math.min(gj - dukshme, k.x0 * gj - anash));
  }
  rrenja.ngjAnet = { kutia: kutia, eFaqes: eFaqes, eLibrit: eLibrit, mostrat: mostrat, fillimi: fillimi };
})(typeof window !== 'undefined' ? window : globalThis);
