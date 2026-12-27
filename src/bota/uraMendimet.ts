// The part of the bridge that lets the places come out of the figure (the owner's choice, 22 Dec 2026: the app has no menu).
// Like the rest of the bridge it runs inside the scene's page and never edits the scene file (contract rules 3 and 46). It works only with
// what the page already has: the scene's own "thoughts" (`.obj`, let out by a stroke upward or by the ArrowUp key), its four names
// (`#tags .tag`), the sentences that circle (`#words .word`) and the class names that say what is on screen.
//
// What it adds: one sentence in the sky, one small light over the head (the visible button for the stroke, rule 4) and one line under the feet.
// What it stops: every way from the figure into the scene's own SAMPLE library, reader and sheets. The app's places open instead.
// The reader's sentences are written into the page as plain text and kept in its memory only, never in its storage (rule 77).

import { NGJYRA, NGJYRA_E_VENDIT } from '../kontrata/tema';

/** A stroke upward longer than this part of the screen opens the book when it is let go (a shorter or a quick one lets the thoughts out). */
export const GJATESIA_E_RRESHQITJES_TE_LIBRI = 0.26;
/** ... and only if the finger is slow or still beyond it this long, so a quick flick across the whole screen still brings the thoughts. The
 *  words "Lësho për ta lexuar" come only after it, so letting go always does what they say. */
export const QENDRIMI_TE_LIBRI_MS = 110;
/** Slower than this (points per millisecond) a finger is no longer flicking. */
export const SHPEJTESIA_E_NDALESES = 0.9;
/** The bridge's own storage key: the thoughts have come out at least once, so they need no introduction. Holds "1", nothing about the reader. */
export const CELESI_I_NJOHJES = 'ngjyhja.ura.mendimet';
/** The day and how full the light over the head was then (`2026-12-22|0.4`): it grows from there, also after the app was closed (rule 77). */
export const CELESI_I_DITES = 'ngjyhja.ura.dita';
/** How long the figure stands alone before the thoughts come out by themselves, the first time only. */
export const PRITJA_E_NJOHJES_MS = 1800;

/** Where a touch speaks of the stone or of the water (rule 140), in the scene's own units (its figure stands in 320 by 400) from the middle of
 *  the figure's place on the screen: `x` to either side, `y` down. Measured on pictures of the real scene at 360x740, 412x915 and 820x1180: the
 *  stone's front lies between 155 and 235 down and 155 to either side, the rings of gold reach about 300 down and 210 to the side. The body above
 *  is left out: there only the four places answer. */
export const ZONA_E_GURIT = { y: 195, rx: 155, ry: 40 } as const;
export const ZONA_E_UJIT = { y: 180, rx: 230, ry: 130, trupiRx: 140, trupiFundi: 180 } as const;
/** How long the line of the stone, the rings or a seam stays. */
export const KOHA_E_ARIT_MS = 6000;

/** How long a drop takes from the light to the crown, where the scene's own drop goes on through the body. */
export const BIE_MS = 720;

const STILI = [
  // the letters carry a soft light of the sky's own colour: names and sentences pass over bright clouds and dark water in the same minute
  ':root{--ngj-drite:0 0 2px var(--bg),0 0 3px var(--bg),0 0 5px var(--bg),0 0 8px var(--bg),0 0 14px var(--bg)}',
  // the scene's own sample rooms, its desk buttons and its own hint never show; the app has the real ones
  '.sheet,.scrim,.spark,.summon,.nogl-note,.toast{display:none!important}',
  // at rest nothing but the figure: its four names come with a touch
  '.stage:not(.awake):not(.reading) .tag,.stage:not(.awake):not(.reading) .leads{opacity:0}',
  '.obj .nm{font-size:calc(12.5px*var(--ngj-sh,1));line-height:1.25;max-width:min(104px,25.5vw);text-shadow:var(--ngj-drite)}.obj .nm small{font-size:calc(11.5px*var(--ngj-sh,1));color:var(--fg);opacity:.86}.obj.book .nm{max-width:176px;padding:0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.tag{text-shadow:var(--ngj-drite)}.tag b{font-size:calc(10.5px*var(--ngj-sh,1))}.tag span.w{font-size:calc(12px*var(--ngj-sh,1))}.word{font-size:calc(15px*var(--ngj-sh,1));width:min(12em,56%);text-shadow:var(--ngj-drite)}', // the scene measures a sentence before the reader's own words are in it: one width for all keeps them on screen
  // while sentences circle the chosen name steps back like the other three (the scene dims only those), so a sentence that passes over it can be read; the line under the feet names the place
  '.tag b,.tag span.w{transition:opacity .45s}.stage.reading .tag[aria-pressed="true"] b,.stage.reading .tag[aria-pressed="true"] span.w{opacity:.22}',
  '.ngj{position:absolute;z-index:5;margin:0;border:0;background:none;color:var(--fg);font-family:var(--f-body);cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent;transition:opacity .35s}',
  '.ngj:focus{outline:none}.ngj:focus-visible{outline:2px solid var(--focus);outline-offset:3px;border-radius:14px}.ngj:active{opacity:.72}.ngj:disabled{cursor:default}',
  '.ngj-fsheh{opacity:0!important;pointer-events:none!important;visibility:hidden;transition:opacity .35s,visibility 0s .35s}',
  '.ngj-qiell{left:26px;right:26px;top:max(calc(var(--ngj-siper,0px) + 10px),calc(11vh - 40px));padding:10px 4px;text-align:center;text-shadow:0 0 14px var(--bg),0 0 4px var(--bg)}',
  '.ngj-qiell b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden;font:500 calc(25px*var(--ngj-sh,1))/1.22 var(--f-quote);text-wrap:balance}.ngj-qiell[data-m="1"] b{font-size:calc(21px*var(--ngj-sh,1))}.ngj-qiell[data-m="2"] b{font-size:18px}.ngj-qiell[data-m="3"] b{font-size:18px;-webkit-line-clamp:3}.ngj-qiell[data-m="4"]{padding-top:2px}.ngj-qiell[data-m="4"] b{font-size:17px;-webkit-line-clamp:2}',
  '.ngj-qiell small{display:block;margin-top:8px;font-weight:600;font-size:calc(13px*var(--ngj-sh,1));line-height:1.35}.ngj-qiell small:empty{display:none}.ngj-qiell[data-m="4"] small{margin-top:4px;font-size:12px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.ngj-qiell i{display:inline-block;width:9px;height:9px;margin-right:8px;border-radius:50% 50% 50% 0;transform:rotate(135deg);background:var(--c)}',
  '.ngj-drita{left:0;top:0;width:56px;height:56px;margin:-28px 0 0 -28px;padding:0}',
  // the light holds the day: `b` is the light itself (22 px when today's goal is read, 10 px at none of it), the ring around it is the goal
  '.ngj-drita i{position:absolute;left:50%;top:50%;width:28px;height:28px;margin:-14px;animation:ngjfryme 4.2s ease-in-out infinite}',
  '.ngj-drita i::before{content:"";position:absolute;inset:0;border-radius:50%;border:1.25px solid var(--fg);opacity:0;transition:opacity .6s}.ngj-drita[data-d] i::before{opacity:.34}.ngj-drita[data-d="1"] i::before{border-color:' + NGJYRA.drite + ';opacity:.9}',
  '.ngj-drita b{position:absolute;inset:3px;border-radius:50%;background:' + NGJYRA.drite + ';box-shadow:0 2px 22px 6px ' + NGJYRA.drite + 'bf;box-shadow:0 0 0 3px color-mix(in srgb,var(--fg) 45%,transparent),0 2px 22px 6px ' + NGJYRA.drite + 'bf;transform:scale(var(--sa,.455));transition:transform 1.5s cubic-bezier(.3,.6,.2,1),background-color .35s}',
  '.ngj-drita.ngj-tani b{transition:none}',
  '.ngj-drita.ngj-lesho b{background-color:var(--c);transition-duration:1.5s,.2s}',
  '@keyframes ngjfryme{0%,100%{transform:translateY(3px) scale(.94);opacity:.8}50%{transform:translateY(-3px) scale(1.04);opacity:1}}',
  // the goal was reached a moment ago: one ring of light leaves the lamp
  '.ngj-drita.ngj-mbush i::after{content:"";position:absolute;inset:0;border-radius:50%;border:1.5px solid ' + NGJYRA.drite + ';animation:ngjvale 1.6s ease-out 1.1s both}@keyframes ngjvale{0%{transform:scale(.8);opacity:.9}100%{transform:scale(3.2);opacity:0}}',
  // a new idea: one drop in the colour of its place gathers under the light, lets go and falls into the crown
  '.ngj-pike{position:absolute;left:0;top:0;z-index:5;width:12px;height:12px;margin:-6px;pointer-events:none}.ngj-pike i{position:absolute;inset:0;border-radius:50%;background:var(--c);box-shadow:0 0 12px 2px var(--c);animation:ngjbie ' + BIE_MS + 'ms linear both}',
  '@keyframes ngjbie{0%{transform:translateY(0) scale(.3);opacity:0;animation-timing-function:ease-out}48%{transform:translateY(7px) scale(1);opacity:1;animation-timing-function:cubic-bezier(.5,0,.95,.6)}100%{transform:translateY(var(--h)) scale(.7,1.35);opacity:1}}',
  '.ngj-fundi{left:24px;right:24px;bottom:calc(var(--ngj-poshte,0px) + 14px);min-height:48px;padding:12px 8px;font-weight:600;font-size:calc(14px*var(--ngj-sh,1));line-height:1.4;text-align:center;text-wrap:balance;color:' + NGJYRA.krem + ';text-shadow:0 0 12px ' + NGJYRA.nateThelle + ',0 0 4px ' + NGJYRA.nateThelle + ',0 0 2px ' + NGJYRA.nateThelle + '}', // the water under the feet is dark at every hour,
  '.ngj-fundi u{text-underline-offset:4px;text-decoration-thickness:1.5px}.ngj-fundi span:not(:empty)+u:not(:empty){margin-left:9px}',
  // the long stroke: the book stands forward and says what letting go will do
  '.app.ngj-liber .obj:not(.book) .nm{opacity:0!important}.app.ngj-liber .obj.book .nm{opacity:1!important;font-size:calc(18px*var(--ngj-sh,1));max-width:none;overflow:visible}',
  // something of the app stands over the figure: only the figure itself stays
  '.ngj-mbi .tag,.ngj-mbi .leads,.ngj-mbi .objs,.ngj-mbi .words,.ngj-mbi .ngj{opacity:0!important;pointer-events:none!important;visibility:hidden;transition:opacity .25s,visibility 0s .25s}',
  '@media (prefers-reduced-motion:reduce){.ngj,.ngj-fsheh,.tag b,.tag span.w{transition:none}.ngj-drita i,.ngj-drita.ngj-mbush i::after{animation:none}.ngj-drita.ngj-mbush i::after{opacity:0}.ngj-drita b{transition:none}}',
].join('');

/** ES5 on purpose, like the rest of the bridge; no backticks inside (lesson 65). `U` is the main bridge's object in the page. */
const TRUPI_MENDIMEVE = String.raw`
(function () {
  var U = window.__ngjyhjaUra;
  if (!U || U.mendimet) { return; }
  U.mendimet = true;
  // The scene buzzes when the thoughts come out; whether the phone vibrates is the app's to say (rule 49), and it does so by itself.
  try { window.navigator.vibrate = function () { return false; }; } catch (e) {}
  // The scene leaves its sample sheet through the page's history, which a page given to an iPhone as text does not have: it would stay behind
  // the sheet for ever. The address of the figure itself does the same everywhere.
  try { window.history.back = function () { window.location.replace('#sot'); }; } catch (e) {}
  var MENDIMET = ['rruga', 'biblioteka', 'libri', 'thesari', 'cilesimet'], VENDET = ['koka', 'zemra', 'barku', 'duart'], KODET = ['K', 'Z', 'B', 'D'];
  var BOJA = __BOJA__, KENJOHJES = __NJOHJA__, KEDITA = __KEDITA__, STILI = __STILI__;
  var emrat = null, lesho = '', mesimi = '', trupi = null, perpara = false, gati = false, pa3d = false;
  var qiell = null, drita = null, fundi = null, gisht = null, hesht = 0, daljaFundit = 'asgje', ndriturFundit = null, dritaY = -1, dritaX = -1, masa = null, masaY = -1;
  var liberOn = false, pulsDeri = 0, pulsVendi = -1, njohjaT = 0, mesimiDeri = 0;
  var ari = null, ariCka = '', ariDeri = 0, ariKu = '', zuri = false, GURI = __GURI__, UJI = __UJI__;
  function $(q) { return document.querySelector(q); }
  function tani() { return new Date().getTime(); }
  function ka(el, c) { return !!el && el.classList.contains(c); }
  function lexo(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function shkruaj(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  function reduktuar() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  // The scene listens to the keys itself: ArrowUp lets the thoughts out, ArrowDown and Escape put away what is out.
  function tast(k) { document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }
  function hapur() { return ka($('#objs'), 'open'); }
  function fjaliteJashte() { return ka($('.stage'), 'reading'); }
  function shtypur() {      // which of the four names is chosen
    var t = document.querySelectorAll('#tags .tag');
    for (var i = 0; i < t.length; i++) { if (t[i].getAttribute('aria-pressed') === 'true') { return i; } }
    return -1;
  }
  function pusho() {
    if (hapur()) { tast('ArrowDown'); }
    if (fjaliteJashte()) { tast('Escape'); }
    pulsDeri = 0; mesimiDeri = 0; ariDeri = 0;
  }
  function hap(cka) { pusho(); U.dergo({ t: 'hap', cka: cka }); }
  function nxirr(meTastiere) {
    if (hapur()) { return; }
    tast('ArrowUp');
    // The scene hands the focus to the book. After a touch that would hold the thoughts out and draw a frame around it.
    if (!meTastiere && document.activeElement && document.activeElement.blur) { document.activeElement.blur(); }
  }

  // ---- the stone and the water: a touch there that the figure did not take for one of its places says what the gold is
  function zona(x, y) {
    var k = shkalla(), cy = Math.max(250 * k + 12, window.innerHeight * 0.5), u = (x - window.innerWidth / 2) / k, v = (y - cy) / k;
    function ne(z) { var a = u / z.rx, b = (v - z.y) / z.ry; return a * a + b * b <= 1; }
    if (ne(GURI)) { return 'guri'; }
    return ne(UJI) && !(Math.abs(u) <= UJI.trupiRx && v <= UJI.trupiFundi) ? 'uji' : '';
  }
  function prekAri(z) {
    if (!perpara || !ari || zuri || hapur() || fjaliteJashte() || ka($('.app'), 'sheeted') || $('#tags .tag.pulse')) { return; }   // the figure took the touch
    var cka = z === 'guri' ? 'guri' : 'unaza', t = tani();
    // A second touch while the line stands names the seams, when there are any; a third goes back.
    if (ari.damari && t < ariDeri && ariCka === cka) { cka = 'damari'; }
    ariCka = cka; ariDeri = t + __KOHAARIT__; pulsDeri = 0; mesimiDeri = 0;
    hesht = t + 350;   // the same touch must not also press the line that has just come under the finger
    rrah();
  }

  // ---- what the finger does, seen here before the figure sees it
  function shenoLibrin(on) {
    if (on === liberOn) { return; }
    liberOn = on;
    var a = $('.app'), o = $('.obj.book');
    if (a) { a.classList.toggle('ngj-liber', on); }
    if (o) { o.classList.toggle('cue', on); }
    shkruajEmrat();
  }
  window.addEventListener('pointerdown', function (e) {
    if (gisht || !perpara) { return; }
    gisht = { id: e.pointerId, x: e.clientX, y: e.clientY, l: 0, larg: false, kaluar: -1, t: e.timeStamp, t0: e.timeStamp, koha: tani(), s: [[e.timeStamp, e.clientY]], ishte: hapur(),
      // a touch on a button, or one that only puts something away, says nothing about the gold
      lire: !hapur() && !fjaliteJashte() && !(e.target && e.target.closest && e.target.closest('button')) };
    if (njohjaT) { clearTimeout(njohjaT); njohjaT = 0; }
  }, true);
  window.addEventListener('pointermove', function (e) {
    var g = gisht;
    if (!g || e.pointerId !== g.id) { return; }
    var dx = Math.abs(e.clientX - g.x), lart = g.y - e.clientY;
    g.l = Math.max(g.l, dx, Math.abs(lart));
    // The finger's own clock (e.timeStamp): a slow frame must not turn a flick into a pause. Its speed is that of the last 80 ms.
    g.t = e.timeStamp; g.koha = tani(); g.s.push([g.t, e.clientY]);
    while (g.s.length > 2 && g.t - g.s[0][0] > 80) { g.s.shift(); }
    var ms = g.t - g.s[0][0], shpejt = ms > 0 ? Math.abs(e.clientY - g.s[0][1]) / ms : 0;
    // A stroke that already turns the figure is not a stroke to the book.
    g.larg = !g.ishte && !!emrat && lart > window.innerHeight * __LARG__ && lart > dx * 1.25 && !ka($('.app'), 'turning');
    if (!g.larg || shpejt > __NDALESA__ * (g.kaluar < 0 ? 1 : 1.6)) { g.kaluar = -1; } else if (g.kaluar < 0) { g.kaluar = g.t; }
    shenoLibrin(ketu(g, 0));
    if (g.l > 9) { rrah(); }
  }, true);
  // The words that promise the book come once letting go really opens it, never a moment before; heshtja is how long the finger has sent nothing.
  function ketu(g, heshtja) { return g.larg && g.kaluar >= 0 && g.t - g.kaluar + heshtja >= __QENDRIMI__; }
  function fund(e, anuluar) {
    var g = gisht;
    if (!g || e.pointerId !== g.id) { return; }
    gisht = null;
    if (g.l >= 9) { hesht = tani() + 350; }
    var teLibri = !anuluar && g.larg && e.timeStamp - (g.kaluar < 0 ? g.t : g.kaluar) >= __QENDRIMI__;
    shenoLibrin(false);
    njohja();
    if (teLibri) {
      // The scene is told the stroke was called off, so it does not let the thoughts out as well.
      e.stopImmediatePropagation();
      window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: e.pointerId }));
      hap('libri');
      return;
    }
    // The same touch the scene takes for a tap (not a drag, not held long). It answers it after this: then it is seen whether it chose a place.
    var z = !anuluar && g.lire && g.l < 9 && e.timeStamp - g.t0 <= 600 ? zona(g.x, g.y) : '';
    if (z) {
      var p = $('#tags .tag.pulse');
      if (p) { p.classList.remove('pulse'); }
      zuri = false;
      setTimeout(function () { prekAri(z); }, 0);
    }
  }
  window.addEventListener('pointerup', function (e) { fund(e, false); }, true);
  window.addEventListener('pointercancel', function (e) { fund(e, true); }, true);
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) { return; }
    var o = t.closest('.obj'), n = o ? null : t.closest('#tags .tag'), i;
    if (o) {      // a thought: always one of the app's places, never the scene's sample rooms
      e.stopImmediatePropagation(); e.preventDefault();
      if (tani() < hesht) { return; }
      i = Array.prototype.indexOf.call(document.querySelectorAll('.obj'), o);
      if (MENDIMET[i]) { hap(MENDIMET[i]); }
      return;
    }
    if (n && tani() >= hesht) {      // a name: the first touch lets its sentences circle, the second opens them in the app
      i = Array.prototype.indexOf.call(n.parentNode.children, n);
      if (!trupi || reduktuar() || (fjaliteJashte() && shtypur() === i)) { e.stopImmediatePropagation(); e.preventDefault(); hapVendin(i); }
    }
  }, true);
  function vendi(i) { return trupi && VENDET[i] ? trupi[VENDET[i]] : null; }
  // Without the reader's sentences (the store does not answer) no empty words circle: the place opens and says what is wrong.
  function hapVendin(i) { var v = vendi(i); if (!trupi || (v && v.veprimi)) { hap(VENDET[i]); } else { pulso(i); } }
  function pulso(i) { pulsVendi = i; pulsDeri = tani() + 4000; rrah(); }

  // ---- the app's own words on the scene's things
  function vendosTekst(el, teksti, poshte) {
    var ka1 = el.firstChild && el.firstChild.nodeType === 3 ? el.firstChild.nodeValue : '', s = el.querySelector('small'), ka2 = s ? s.textContent : '';
    if (ka1 === teksti && ka2 === poshte) { return; }
    el.textContent = teksti;
    if (poshte) { s = document.createElement('small'); s.textContent = poshte; el.appendChild(s); }
  }
  function shkruajEmrat() {
    if (!emrat) { return; }
    var o = document.querySelectorAll('.obj');
    for (var i = 0; i < o.length; i++) {
      var e = emrat[MENDIMET[i]], n = o[i].querySelector('.nm'), et;
      if (!e || !n) { continue; }
      vendosTekst(n, liberOn && MENDIMET[i] === 'libri' ? lesho : e.emri, liberOn ? '' : e.poshte);
      et = e.emri + (e.poshte ? ', ' + e.poshte : '');
      if (o[i].getAttribute('aria-label') !== et) { o[i].setAttribute('aria-label', et); }
    }
  }
  function prit(t) { return t.length > 92 ? t.slice(0, 90).replace(/\s+\S*$/, '') + '…' : t; }
  function shkruajFjalite() {      // the scene lets as many sentences circle as there is ink (at most four), newest first; the words are the reader's
    var w = document.querySelectorAll('#words .word'), v = vendi(shtypur()), i, t;
    for (i = 0; i < w.length; i++) { t = v && v.fjalite[i] ? prit(v.fjalite[i]) : ''; if (w[i].textContent !== t) { w[i].textContent = t; } }
  }
  function shkruajNumrat() {      // the scene counts drops of ink; the reader counts sentences. Until the app has told them, no number stands there at all
    var b = document.querySelectorAll('#tags .tag b em');
    for (var i = 0; i < b.length; i++) { var v = vendi(i), t = v ? String(v.numri) : ''; if (b[i].textContent !== t) { b[i].textContent = t; } }
  }
  function vezhgo(el, f, o) { if (el && typeof MutationObserver === 'function') { new MutationObserver(f).observe(el, o || { childList: true }); } }

  // ---- what the bridge adds to the page
  function buton(klasa, f) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'ngj ' + klasa + ' ngj-fsheh';
    b.addEventListener('click', function (e) { if (tani() < hesht) { return; } f(e); });
    ($('.bota') || document.body).appendChild(b);
    return b;
  }
  var fjalia = null;
  function vizatoQiellin() {
    if (!qiell) { return; }
    qiell.textContent = '';
    if (!fjalia) { return; }
    var b = document.createElement('b'), s = document.createElement('small'), i;
    b.textContent = fjalia.teksti;
    if (fjalia.vendi && BOJA[fjalia.vendi]) { i = document.createElement('i'); i.style.setProperty('--c', BOJA[fjalia.vendi]); s.appendChild(i); }
    if (fjalia.poshte) { s.appendChild(document.createTextNode(fjalia.poshte)); }
    qiell.appendChild(b); qiell.appendChild(s);
    masa = null;
    qiell.disabled = !fjalia.hapet;
    qiell.setAttribute('aria-label', fjalia.etiketa || fjalia.teksti);
  }
  function vizatoFundin(teksti, veprimi) {
    var c = teksti + '|' + veprimi;
    if (fundi.getAttribute('data-c') === c) { return; }
    fundi.setAttribute('data-c', c); fundi.textContent = '';
    var a = document.createElement('span'), u = document.createElement('u');
    // "17-të" never breaks at its hyphen.
    a.textContent = teksti.replace(/(\d)-/g, '$1\u2011'); u.textContent = veprimi; fundi.appendChild(a); fundi.appendChild(u);
    fundi.disabled = !veprimi;
  }
  function shtypFundin() {
    var ku = ariKu;
    if (ku) { ariDeri = 0; pusho(); U.dergo({ t: 'hapAri', ku: ku }); rrah(); return; }
    hapVendin(fjaliteJashte() ? shtypur() : pulsVendi);
  }
  // The sentence takes the size that keeps it clear of the light over the head, of its place for a finger too (28 round its middle; the
  // sentence's own box ends 10 below its last line): a long one on a small phone is set smaller, then cut.
  function matQiellin() {
    var c = window.innerWidth + 'x' + window.innerHeight;
    if (!fjalia || dritaY < 0 || (masa === c && Math.abs(dritaY - masaY) < 10)) { return; }   // the light breathes a little: that is no reason to set it again
    masa = c; masaY = dritaY;
    for (var m = fjalia.teksti.length > 64 ? 1 : 0; m < 5; m++) {
      qiell.setAttribute('data-m', String(m));
      if (qiell.offsetTop + qiell.offsetHeight <= dritaY - 18) { return; }
    }
  }
  function fshih(el, v) { if (el && ka(el, 'ngj-fsheh') !== v) { el.classList.toggle('ngj-fsheh', v); el.tabIndex = v ? -1 : 0; if (v) { el.setAttribute('aria-hidden', 'true'); } else { el.removeAttribute('aria-hidden'); } } }

  // ---- the pulse: about ten times a second it reads what is on screen and sets the bridge's own things beside it
  // Above the middle of the head, in the scene's own measure (its figure stands in 320 by 400): the light, and the crown where every drop enters.
  var LARTESIA_E_DRITES = 50, LARTESIA_E_KRYES = 15;
  function shkalla() { return Math.min(window.innerWidth / 320, window.innerHeight * 0.66 / 400); }
  function vendosDriten() {
    var c = $('#leads circle');
    if (!c || pa3d) { return; }
    var r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2 - LARTESIA_E_DRITES * shkalla();
    if (Math.abs(x - dritaX) < 0.6 && Math.abs(y - dritaY) < 0.6) { return; }
    dritaX = x; dritaY = y;
    drita.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
  }
  function rrah() {
    if (!gati) { return; }
    var h = hapur(), f = fjaliteJashte(), levizje = !!gisht && gisht.l > 9, t = tani(), v;
    var dalja = h ? 'mendimet' : f ? 'fjalite' : 'asgje';
    if (dalja !== daljaFundit) { daljaFundit = dalja; U.dergo({ t: 'dalja', cka: dalja }); if (h && njohjaT !== -1) { shkruaj(KENJOHJES, '1'); } }
    var nd = document.documentElement.getAttribute('data-theme') === 'light';
    if (nd !== ndriturFundit) { ndriturFundit = nd; U.dergo({ t: 'drita', ndritur: nd }); }
    if (!perpara) { return; }
    // A finger that stopped sends nothing more: its silence is the pause.
    if (gisht && gisht.larg && t - gisht.koha >= 70) {
      if (gisht.kaluar < 0) { gisht.kaluar = gisht.t; }
      if (ketu(gisht, t - gisht.koha)) { shenoLibrin(true); }
    }
    if (!f) {      // a touched place without ink only pulses in the scene: say in words that nothing lives there yet
      var p = $('#tags .tag.pulse');
      if (p) { pulsVendi = Array.prototype.indexOf.call(p.parentNode.children, p); pulsDeri = t + 4000; ariDeri = 0; }
    }
    vendosDriten();
    matQiellin();
    fshih(drita, h || levizje || pa3d);
    fshih(qiell, !fjalia || h || f || levizje);
    v = f ? vendi(shtypur()) : t < pulsDeri ? vendi(pulsVendi) : null;
    if (f || h) { ariDeri = 0; }
    var a = !v && t < ariDeri && ari ? ari[ariCka] : null;
    ariKu = '';
    if (liberOn && reduktuar()) { vizatoFundin(lesho, ''); fshih(fundi, false); }   // without motion the book does not come forward: the words stand here
    else if (h && t < mesimiDeri) { vizatoFundin(mesimi, ''); fshih(fundi, false); }
    else if (v && !h && !levizje) { vizatoFundin(v.poshte, v.veprimi); fshih(fundi, false); }
    else if (a && !levizje) { ariKu = ariCka === 'guri' ? 'sot' : 'historia'; vizatoFundin(a.teksti, a.veprimi); fshih(fundi, false); }
    else { fshih(fundi, true); }
  }
  // The very first time the thoughts come out by themselves, once, so nobody has to guess that they are there.
  function njohja() {
    if (njohjaT || !gati || pa3d || !perpara || lexo(KENJOHJES) === '1') { return; }
    njohjaT = setTimeout(function () {
      njohjaT = 0;
      if (gisht || hapur() || fjaliteJashte() || U.luan) { njohja(); return; }   // busy now, or drops are falling: it waits again, it is not lost
      if (!perpara || lexo(KENJOHJES) === '1') { return; }
      mesimiDeri = tani() + 9000;
      nxirr(false); rrah();
    }, __PRITJA__);
  }

  // The light over the head holds the day. Its surface follows the minutes: none is the small light of every morning, the whole goal fills the ring.
  var dita = null, ditaT = 0;
  function sa(p) { return Math.sqrt(0.207 + 0.793 * p).toFixed(3); }
  function mbushDriten(p, sapo) { drita.setAttribute('data-d', p >= 1 ? '1' : '0'); drita.style.setProperty('--sa', sa(p)); drita.classList.toggle('ngj-mbush', sapo); }
  function vendosDiten() {
    if (!drita) { return; }
    drita.setAttribute('aria-label', 'Nxirr vendet' + (dita && dita.etiketa ? '. ' + dita.etiketa : ''));
    if (!dita) { return; }
    clearTimeout(ditaT);
    // It stands at once where it stood when it was last seen today (at nothing on a new day), then grows in sight.
    drita.classList.add('ngj-tani'); mbushDriten(dita.nga, false); drita.offsetWidth; drita.classList.remove('ngj-tani');
    if (dita.nga !== dita.pjesa) { ditaT = setTimeout(function () { mbushDriten(dita.pjesa, dita.pjesa >= 1); shenoDiten(); }, 450); } else { shenoDiten(); }
  }
  function shenoDiten() { dita.nga = dita.pjesa; if (dita.sot) { shkruaj(KEDITA, dita.sot + '|' + dita.pjesa); } }
  function merrDiten(u) {
    var v = String(lexo(KEDITA) || '').split('|'), nga = u.sot && v[0] === u.sot ? Number(v[1]) : 0;
    dita = { pjesa: u.pjesa, nga: nga >= 0 && nga <= 1 ? nga : 0, sot: u.sot, etiketa: u.etiketa };
    vendosDiten();
  }
  // A finger is turning the figure, so the light is not there for the moment: a drop waits for it.
  U.zene = function () { return perpara && !pa3d && !reduktuar() && ((!!gisht && gisht.l > 9) || (ka(drita, 'ngj-fsheh') && !hapur())); };
  // One drop from the light into the crown; pasi is called when it gets there. false: nothing falls and pasi is not called, because the light does not
  // stand there (a place over the figure, the thoughts out) or no motion is wanted.
  U.pika = function (r, pasi) {
    var ngjyra = BOJA[VENDET[KODET.indexOf(r)]];
    if (!ngjyra || !drita || dritaY < 0 || !perpara || pa3d || ka(drita, 'ngj-fsheh') || reduktuar()) { return false; }
    var p = document.createElement('div');
    p.className = 'ngj-pike'; p.appendChild(document.createElement('i')); p.setAttribute('aria-hidden', 'true');
    p.style.setProperty('--c', ngjyra); p.style.setProperty('--h', (LARTESIA_E_DRITES - LARTESIA_E_KRYES) * shkalla() + 'px');
    p.style.transform = 'translate(' + dritaX.toFixed(1) + 'px,' + dritaY.toFixed(1) + 'px)';
    drita.style.setProperty('--c', ngjyra); drita.classList.add('ngj-lesho');
    drita.parentNode.appendChild(p);
    setTimeout(function () { drita.classList.remove('ngj-lesho'); }, 420);
    setTimeout(function () { if (p.parentNode) { p.parentNode.removeChild(p); } pasi(); }, __BIE__);
    return true;
  };

  // Called by the main bridge just before it tells the app that the scene is ready.
  U.nis = function (varianti) {
    pa3d = varianti === 'pa3d';
    if (gati) { return; }
    var a = $('.app');
    if (!a) { return; }
    var st = document.createElement('style'); st.textContent = STILI; (document.head || document.documentElement).appendChild(st);
    qiell = buton('ngj-qiell', function () { if (fjalia && fjalia.hapet) { hap('qielli'); } });
    drita = buton('ngj-drita', function (e) { nxirr(e.detail === 0); });
    drita.appendChild(document.createElement('i')).appendChild(document.createElement('b')); vendosDiten();
    fundi = buton('ngj-fundi', shtypFundin);
    fundi.setAttribute('aria-live', 'polite');
    var nm = document.querySelectorAll('.obj .nm'), em = document.querySelectorAll('#tags .tag b em'), i;
    for (i = 0; i < nm.length; i++) { vezhgo(nm[i], shkruajEmrat); }
    for (i = 0; i < em.length; i++) { vezhgo(em[i], shkruajNumrat); }
    vezhgo($('#words'), shkruajFjalite);
    // Whatever still leads into the scene's sample sheets (without motion a touch on the body opens one) is closed at once.
    vezhgo(a, function () { if (ka(a, 'sheeted')) { zuri = true; i = shtypur(); tast('Escape'); if (reduktuar() || pa3d) { hapVendin(i); } } }, { attributes: true, attributeFilter: ['class'] });
    gati = true;
    vizatoQiellin(); shkruajEmrat(); shkruajNumrat();
    setInterval(rrah, 90);
    njohja();
  };
  // The page is about to be replaced: an introduction that has only just begun is not over, the next page gives it again.
  U.paraRinisjes = function () {
    if (njohjaT) { clearTimeout(njohjaT); }
    njohjaT = -1;
    if (tani() < mesimiDeri - 5000) { try { window.localStorage.removeItem(KENJOHJES); } catch (e) {} }
  };
  U.tjera = function (u) {
    if (u.k === 'dita') { merrDiten(u); }
    else if (u.k === 'mendimet') { emrat = u.emrat; lesho = u.lesho; mesimi = u.mesimi; shkruajEmrat(); }
    else if (u.k === 'qielli') { fjalia = u.fjalia; vizatoQiellin(); rrah(); }
    else if (u.k === 'trupi') { trupi = u.vendet; shkruajNumrat(); shkruajFjalite(); rrah(); }
    else if (u.k === 'ari') { ari = u; rrah(); }
    else if (u.k === 'pusho') { pusho(); rrah(); }
    else if (u.k === 'perpara') {
      var d = document.documentElement;
      perpara = u.aktiv === true;
      d.style.setProperty('--ngj-siper', u.siper + 'px'); d.style.setProperty('--ngj-poshte', u.poshte + 'px'); d.style.setProperty('--ngj-sh', String(u.shkalla)); masa = null;
      d.classList.toggle('ngj-mbi', !perpara);
      if (!perpara) { gisht = null; shenoLibrin(false); pusho(); if (njohjaT) { clearTimeout(njohjaT); njohjaT = 0; } } else { rrah(); njohja(); }
    }
  };
})();
`;

/** The script with its values in place. `sigurt` writes a value as JSON that is safe inside a script. */
export function skriptiIMendimeve(sigurt: (v: unknown) => string): string {
  const vlerat: Record<string, string> = {
    __BOJA__: sigurt(NGJYRA_E_VENDIT), __NJOHJA__: sigurt(CELESI_I_NJOHJES), __KEDITA__: sigurt(CELESI_I_DITES), __STILI__: sigurt(STILI), __LARG__: String(GJATESIA_E_RRESHQITJES_TE_LIBRI),
    __QENDRIMI__: String(QENDRIMI_TE_LIBRI_MS), __NDALESA__: String(SHPEJTESIA_E_NDALESES), __PRITJA__: String(PRITJA_E_NJOHJES_MS), __BIE__: String(BIE_MS),
    __GURI__: sigurt(ZONA_E_GURIT), __UJI__: sigurt(ZONA_E_UJIT), __KOHAARIT__: String(KOHA_E_ARIT_MS),
  };
  return TRUPI_MENDIMEVE.replace(/__[A-Z]+__/g, (k) => vlerat[k]);
}
