// Pure logic of the bridge between the app and the 3D scene. No React, no native modules: unit testable.
// The scene file is never edited. Everything here either drives the scene's own page controls (live) or
// writes the keys the scene reads when it starts (then the host restarts the page).
import { DAMARET_MAKS, SEKONDA_FRYMEZIMI, SEKONDA_KREMTIMI } from '../kontrata/figura';
import type { GjendjaBaze } from '../kontrata/figura';
import { FJALI_NE_TRUP, GJATESIA_MAKS_NE_QIELL, MENDIMET, lexoNgaSkena, pastroBojen } from '../kontrata/mesazhet';
import { IDE_NE_BOJE_PLOTE, VENDET } from '../kontrata/ndihmese';
import { SHKALLA_MAKS } from '../kontrata/tema';
import type { Boja, EmriIMendimit, FjaliaNeQiell, Mendimi, MesazhNgaSkena, MesazhPerSkenen, Varianti, Vendi, VendiITrupit } from '../kontrata/mesazhet';
import { skriptiIMendimeve } from './uraMendimet';

/** Fake https origin given to the page so localStorage has a stable, persistent origin on Android and iOS. */
export const BAZA_URL = 'https://bota.ngjyhja.invalid/';

/** How many own ideas a full ink (1.0) stands for in one place. 4 places x 12 stays under the scene's cap of 60. */
export const IDE_PER_VEND_MAKS = IDE_NE_BOJE_PLOTE;

export const KODI_VENDIT: Record<Vendi, 'K' | 'Z' | 'B' | 'D'> = { koka: 'K', zemra: 'Z', barku: 'B', duart: 'D' };

/** The scene keeps at most this many "own" ideas (it drops the oldest beyond it). User entries always win over the bridge's. */
export const IDETE_MAKS_SKENA = 60;

/** Text of every idea the bridge adds. The bridge also tags its entries with `ura: 1`; only tagged entries are ever removed. */
export const MARKA_URES = 'Bojë nga aplikacioni';

/** Storage keys the scene itself uses (found in its build sources). */
export const CELESAT = {
  idete: 'ngjyhja3d.mine',
  lenda: 'ngjyhja3d.mat',
  lehte: 'ngjyhja.bota.lite',
  tema: 'ngjyhja.bota.theme',
  /** The scene's "mood chosen by hand", read only at start. A page that starts with "away" here keeps its land frozen until the next start,
   *  also after the figure has melted (`#mood` does not clear it): the bridge never writes it and removes what an older version left (rule 94). */
  gjendja: 'ngjyhja.bota.mood',
  /** Phase 8: the scene's gold seams ('0'..'4'), read only at start. */
  damare: 'ngjyhja3d.seams',
  /** The bridge's own: the figure's lasting state for the next start ('away'; absent = today). */
  baza: 'ngjyhja.ura.baza',
  /** The bridge's own: a moment waiting for the next start, `{l:'idea'|'done', ska:<ms>}`. Deleted once played or expired. */
  castja: 'ngjyhja.ura.castja',
  /** The bridge's own: the day on which the phone last took the graphics away from the figure. */
  humbja: 'ngjyhja.ura.humbja',
  /** The bridge's own: the moment of that loss (ms). */
  humbjaMs: 'ngjyhja.ura.humbjaMs',
} as const;

/** The light version losing the graphics again within this time: the phone cannot hold the figure now, so the plain list takes over. */
export const HUMBJA_E_RE_MS = 60_000;

/** How long a moment may wait for a restart before it is dropped (it would be stale). */
export const SKADIMI_I_CASTIT_MS = 30000;

/** The scene's own material keys (MAT in its sources). */
export const LENDET = 'qwkdrftslmhubnaoje';

/** What the bridge in the page understands. Already mapped to the scene's own representation. */
export type Urdhri =
  | { k: 'boja'; n: { K: number; Z: number; B: number; D: number } }
  | { k: 'tema'; v: string }
  | { k: 'lenda'; v: string } // a material key or 'auto'
  | { k: 'lite'; v: boolean }
  | { k: 'diag'; v: boolean }
  /** `baza`: the scene's own mood name ('today' = Qetësi, 'away' = Pritje). */
  | { k: 'figura'; baza: 'today' | 'away'; damare: number; tingulli: boolean }
  /** `v`: the scene's own mood name of the moment ('idea' = Frymëzim, 'done' = Kremtim). */
  | { k: 'castja'; v: 'idea' | 'done' }
  // The app without a menu (uraMendimet.ts): these go to the bridge's second part. Every text is plain, cleaned and cut here.
  | { k: 'mendimet'; emrat: Record<Mendimi, EmriIMendimit>; lesho: string; mesimi: string }
  | { k: 'qielli'; fjalia: FjaliaNeQiell | null }
  | { k: 'trupi'; vendet: Record<Vendi, VendiITrupit> }
  | { k: 'perpara'; aktiv: boolean; siper: number; poshte: number; shkalla: number }
  | { k: 'pusho' };

/** Ink 0..1 per place -> number of own ideas per place (what the scene draws ink from). */
export function bojaNeIdete(b: Partial<Record<Vendi, number>>): { K: number; Z: number; B: number; D: number } {
  const p = pastroBojen(b);
  const n = (v: number) => Math.round(v * IDE_PER_VEND_MAKS);
  return { K: n(p.koka), Z: n(p.zemra), B: n(p.barku), D: n(p.duart) };
}

/** Own ideas per place -> ink 0..1 per place (inverse of bojaNeIdete; what the host starts from after a remount). */
export function idetePerBoje(n: Partial<Record<'K' | 'Z' | 'B' | 'D', number>>): Boja {
  const k = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v / IDE_PER_VEND_MAKS : 0);
  return pastroBojen({ koka: k(n.K), zemra: k(n.Z), barku: k(n.B), duart: k(n.D) });
}

/**
 * How many bridge ideas may exist per place, given the wanted counts and how many entries the user's own ideas take.
 * Round-robin so no place starves; never more than the room left under the scene's cap (user entries win).
 * The bridge in the page carries an ES5 twin of this function (`kufizo`): change both together.
 */
export function kufizoIdete(
  deshiruar: { K: number; Z: number; B: number; D: number },
  vendePerdoruesi: number,
  maks: number = IDETE_MAKS_SKENA,
): { K: number; Z: number; B: number; D: number } {
  const c = { K: 0, Z: 0, B: 0, D: 0 };
  const kodet = ['K', 'Z', 'B', 'D'] as const;
  let mbetur = Math.max(0, Math.min(maks, maks - (Number.isFinite(vendePerdoruesi) ? vendePerdoruesi : maks)));
  let ecen = true;
  while (mbetur > 0 && ecen) {
    ecen = false;
    for (const k of kodet) {
      if (mbetur > 0 && c[k] < (deshiruar[k] || 0)) { c[k]++; mbetur--; ecen = true; }
    }
  }
  return c;
}

/** An hour 0-24 -> the scene's nearest fixed theme. null -> 'sun' (the scene follows the real clock). Approximate [S]. */
export function oraNeTeme(ore: number | null): string {
  if (ore === null || !Number.isFinite(ore)) return 'sun';
  const h = ((ore % 24) + 24) % 24;
  if (h < 4) return 'nate';
  if (h < 5.5) return 'ag';
  if (h < 6.5) return 'agim';
  if (h < 8) return 'artm';
  if (h < 17) return 'dite';
  if (h < 18.5) return 'artb';
  if (h < 19.5) return 'muzg';
  return 'nate';
}

/** Longest name or line the page is given (a book's title is cut earlier, at a word). */
const RRESHTI_MAKS = 160;
/** Plain text for the page: control characters and runs of space become one space, cut to `maks`; anything but a string becomes ''. */
export function tekstPerFaqen(v: unknown, maks: number = RRESHTI_MAKS): string {
  return typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\s]+/g, ' ').trim().slice(0, maks).replace(/[\ud800-\udbff]$/, '') : ''; // never half of a two-part character
}
const anesi = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(200, Math.max(0, Math.round(v))) : 0);

function urdhriIMendimeve(m: Extract<MesazhPerSkenen, { t: 'mendimet' }>): Urdhri | null {
  const emrat = {} as Record<Mendimi, EmriIMendimit>;
  for (const k of MENDIMET) {
    const emri = tekstPerFaqen(m.emrat?.[k]?.emri);
    if (!emri) return null; // a thought without a name would be a button nobody can read
    emrat[k] = { emri, poshte: tekstPerFaqen(m.emrat[k].poshte) };
  }
  return { k: 'mendimet', emrat, lesho: tekstPerFaqen(m.lesho), mesimi: tekstPerFaqen(m.mesimi) };
}

function urdhriIQiellit(f: FjaliaNeQiell | null): Urdhri | null {
  const teksti = tekstPerFaqen(f?.teksti, GJATESIA_MAKS_NE_QIELL + 4); // room for the quotation marks and the dots
  if (!f || !teksti) return { k: 'qielli', fjalia: null };
  const vendi = VENDET.some((v) => v.vendi === f.vendi) ? f.vendi : null;
  return { k: 'qielli', fjalia: { teksti, poshte: tekstPerFaqen(f.poshte), vendi, hapet: f.hapet === true, etiketa: tekstPerFaqen(f.etiketa, 400) } };
}

function urdhriITrupit(vendet: Record<Vendi, VendiITrupit>): Urdhri | null {
  const o = {} as Record<Vendi, VendiITrupit>;
  for (const { vendi } of VENDET) {
    const v = vendet?.[vendi];
    if (!v) return null;
    o[vendi] = {
      fjalite: (Array.isArray(v.fjalite) ? v.fjalite : []).slice(0, FJALI_NE_TRUP).map((t) => tekstPerFaqen(t)),
      numri: typeof v.numri === 'number' && Number.isFinite(v.numri) ? Math.max(0, Math.floor(v.numri)) : 0,
      poshte: tekstPerFaqen(v.poshte), veprimi: tekstPerFaqen(v.veprimi),
    };
  }
  return { k: 'trupi', vendet: o };
}

/** Typed app message -> bridge order, or null when the message is not valid. */
export function urdhriPerSkenen(m: MesazhPerSkenen): Urdhri | null {
  switch (m.t) {
    case 'boja': return m.boja && typeof m.boja === 'object' ? { k: 'boja', n: bojaNeIdete(m.boja) } : null;
    case 'ora': return typeof m.ore === 'number' && !Number.isFinite(m.ore) ? null : { k: 'tema', v: oraNeTeme(m.ore) };
    case 'lenda':
      if (m.lenda === null) return { k: 'lenda', v: 'auto' };
      return typeof m.lenda === 'string' && m.lenda.length === 1 && LENDET.includes(m.lenda) ? { k: 'lenda', v: m.lenda } : null;
    case 'cilesia': return m.varianti === 'lehte' || m.varianti === 'plote' ? { k: 'lite', v: m.varianti === 'lehte' } : null;
    case 'diag': return { k: 'diag', v: m.aktiv === true };
    case 'figura': {
      if ((m.baza !== 'qetesi' && m.baza !== 'pritje') || typeof m.tingulli !== 'boolean') return null;
      if (typeof m.damare !== 'number' || !Number.isFinite(m.damare)) return null;
      return { k: 'figura', baza: m.baza === 'pritje' ? 'away' : 'today', damare: Math.min(DAMARET_MAKS, Math.max(0, Math.floor(m.damare))), tingulli: m.tingulli };
    }
    case 'castja':
      return m.lloji === 'frymezim' ? { k: 'castja', v: 'idea' } : m.lloji === 'kremtim' ? { k: 'castja', v: 'done' } : null;
    case 'mendimet': return urdhriIMendimeve(m);
    case 'qielli': return urdhriIQiellit(m.fjalia);
    case 'trupi': return urdhriITrupit(m.vendet);
    case 'perpara': return { k: 'perpara', aktiv: m.aktiv === true, siper: anesi(m.siper), poshte: anesi(m.poshte), shkalla: typeof m.shkalla === 'number' && Number.isFinite(m.shkalla) ? Math.min(SHKALLA_MAKS, Math.max(0.85, m.shkalla)) : 1 };
    case 'pusho': return { k: 'pusho' };
    default: return null;
  }
}

/** JSON that is also safe inside a JavaScript source string. */
export function jsonSigurt(v: unknown): string {
  return JSON.stringify(v).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029').replace(/</g, '\\u003c');
}

/** Script to run in the native WebView to deliver one order. Ends with `true;` as react-native-webview asks. */
export function skriptPerNativ(u: Urdhri): string {
  return `try{window.__ngjyhjaUra&&window.__ngjyhjaUra.merr(${jsonSigurt(u)});}catch(e){}true;`;
}

/** Message to post into the web iframe (the bridge listens for it). */
export function zarfPerUeb(u: Urdhri): { ngjyhjaUra: Urdhri } {
  return { ngjyhjaUra: u };
}

/** `numri`: internal message (not in the contract): the bridge's own ideas per place at start, as ink, so the host starts from the truth. */
/** `rinis-pret`: a restart is on its way (the page asks for it a moment later, `rinis`): the host covers the scene at once, so the old one is not seen for a blink. */
export type NgaUra = { lloji: 'rinis' } | { lloji: 'rinis-pret' } | { lloji: 'numri'; boja: Boja } | { lloji: 'mesazh'; m: MesazhNgaSkena };

/** Read what the page posted: either the bridge's own restart request or a typed scene message. */
export function lexoNgaUra(raw: unknown): NgaUra | null {
  let p: unknown = raw;
  if (typeof raw === 'string') {
    try { p = JSON.parse(raw); } catch { return null; }
  }
  if (p && typeof p === 'object' && (p as { t?: unknown }).t === 'rinis') return { lloji: 'rinis' };
  if (p && typeof p === 'object' && (p as { t?: unknown }).t === 'rinis-pret') return { lloji: 'rinis-pret' };
  if (p && typeof p === 'object' && (p as { t?: unknown }).t === 'numri') {
    const n = (p as { n?: unknown }).n;
    if (!n || typeof n !== 'object') return null;
    return { lloji: 'numri', boja: idetePerBoje(n as Record<'K' | 'Z' | 'B' | 'D', number>) };
  }
  const m = lexoNgaSkena(p);
  return m ? { lloji: 'mesazh', m } : null;
}

export function emriVariantit(v: Varianti): string {
  return v === 'plote' ? 'e plotë' : v === 'lehte' ? 'e lehtë' : 'pa 3D';
}

// What two scripts in the page share: storage, and the bridge's own ideas in the scene's list. ES5, like everything that runs there.
const LISTA_ES5 = String.raw`
  var K = __CELESAT__, KODET = ['K', 'Z', 'B', 'D'], MARKA = __MARKA__, MAKS = __MAKS__;
  function lexo(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function shkruaj(k, v) { try { if (v === null) { window.localStorage.removeItem(k); } else { window.localStorage.setItem(k, v); } } catch (e) {} }
  function listaRuajtur() { try { var a = JSON.parse(lexo(K.idete) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function eIme(m) { return !!m && typeof m === 'object' && m.ura === 1; }
  function numro(a) {
    var c = { K: 0, Z: 0, B: 0, D: 0 };
    for (var i = 0; i < a.length; i++) { if (eIme(a[i]) && Object.prototype.hasOwnProperty.call(c, a[i].r)) { c[a[i].r]++; } }
    return c;
  }
  // ES5 twin of kufizoIdete in ura.ts
  function kufizo(n, vendeP) {
    var c = { K: 0, Z: 0, B: 0, D: 0 }, mbetur = Math.max(0, Math.min(MAKS, MAKS - vendeP)), ecen = true, i, k;
    while (mbetur > 0 && ecen) {
      ecen = false;
      for (i = 0; i < 4; i++) { k = KODET[i]; if (mbetur > 0 && c[k] < (n[k] || 0)) { c[k]++; mbetur--; ecen = true; } }
    }
    return c;
  }
  // Takes out of the list what the bridge has too much of (only its own entries, never an idea the user wrote) and says which ones it lacks.
  function pajto(a, n) {
    var cur = numro(a), cel = kufizo(n, a.length - (cur.K + cur.Z + cur.B + cur.D)), hequr = false, radhe = [], i, j, k;
    for (i = 0; i < 4; i++) {
      k = KODET[i];
      for (j = a.length - 1; j >= 0 && cur[k] > cel[k]; j--) {
        if (eIme(a[j]) && a[j].r === k) { a.splice(j, 1); cur[k]--; hequr = true; }
      }
    }
    for (i = 0; i < 4; i++) { k = KODET[i]; for (j = cur[k]; j < cel[k]; j++) { radhe.push(k); } }
    return { hequr: hequr, radhe: radhe };
  }
  function shto(a, radhe) { for (var i = 0; i < radhe.length; i++) { a.push({ t: MARKA, r: radhe[i], ura: 1 }); } }
  // An older version told the scene "away" in the scene's own key: the land would stay frozen after the figure has melted.
  function kaloGjendjen() {
    var v = lexo(K.gjendja);
    if (v === null) { return; }
    if (v === '"away"' && lexo(K.baza) === null) { shkruaj(K.baza, 'away'); }
    shkruaj(K.gjendja, null);
  }
  function zgjedhesi() { return document.getElementById('mood'); }
  function vendosGjendjen(v) {
    var s = zgjedhesi();
    if (!s) { return; }
    s.value = v;
    s.dispatchEvent(new Event('change', { bubbles: true }));
  }
  // The scene opens in the fourth month of its own sample year, with fifteen ideas that are nobody's: they never count for the reader.
  function hiqShembujt() {
    var muaji = document.getElementById('month');
    if (muaji && String(muaji.value) !== '0') { muaji.value = '0'; muaji.dispatchEvent(new Event('input', { bubbles: true })); }
  }
  // Once, as soon as the scene's script has run (its controls answer from then on) and before it draws anything: the figure is already the
  // reader's when it appears, also under a place, where no ink is sent. The state goes through the scene's control, never through its key.
  // The scene picks its land at its first picture, which comes before the page counts as read: the watcher wakes right after the script, and
  // the list of materials the script fills (#mats) says that it has run.
  var filloi = false, roja = null;
  function skriptiKaloi() { var m = document.getElementById('mats'); return document.readyState !== 'loading' || !!(m && m.firstChild); }
  function fillo() {
    if (filloi || !document.querySelector('.app') || !skriptiKaloi()) { return; }
    filloi = true;
    if (roja) { roja.disconnect(); roja = null; }
    hiqShembujt();
    var s = zgjedhesi();
    if (s && lexo(K.baza) === 'away' && s.value !== 'away') { vendosGjendjen('away'); }
  }
  function priteFillimin() {
    fillo();
    if (!filloi && typeof MutationObserver === 'function') { roja = new MutationObserver(fillo); roja.observe(document, { childList: true, subtree: true }); }
    document.addEventListener('DOMContentLoaded', fillo);
  }
`;

// Runs before the scene's own script: what the app already knows goes into the storage the scene starts from, so a figure that comes back
// after a book opens once, with the new ink, and not twice. If the scene has started already it does nothing: the bridge brings the rest.
// On a phone it stands in the page's own head: Android gives a script "before content loads" no promise to come before the page's scripts.
const TRUPI_I_FILLIMIT = String.raw`
(function () {
  if (document.querySelector('.app')) { return; }
  __LISTA__
  var F = __FILLIMI__;
  kaloGjendjen();
  if (F.n) { var a = listaRuajtur(), r = pajto(a, F.n); shto(a, r.radhe); if (r.hequr || r.radhe.length) { shkruaj(K.idete, JSON.stringify(a)); } }
  if (F.baza) { shkruaj(K.baza, F.baza === 'away' ? 'away' : null); }
  if (F.damare !== null) { shkruaj(K.damare, F.damare); }
  if (F.roje) { priteFillimin(); }
})();
`;

// The bridge that runs inside the page. Plain ES5 on purpose: it is a string, so no transpiler touches it.
// The scene's whole script sits inside one IIFE: its functions and variables (setMood, mine, saveMine, rebuild...) are NOT reachable from
// here, only its DOM and localStorage are (checked in a browser, phase 8). So the "live" ink path (`typeof mine`) never runs and every ink
// change goes through storage + a restart request; `listaLive` stays as a harmless fallback.
// Works from outside: the `#mood` select (value + a bubbling `change` runs the scene's own setMood), the `#sound` toggle button, the
// `#p-gem`/`#p-gemd` plaque (read), and the keys the scene reads at start.
// Restart needed (unless it was already known when the page started, `skriptiIFillimit`): boja, tema, lenda, lite, damare. All requests are merged into ONE `{t:'rinis'}` (kerkoRinis).
// No restart: baza (the `#mood` change), castja, tingulli.
const TRUPI_URES = String.raw`
(function () {
  if (window.__ngjyhjaUra) { return; }
  __LISTA__
  var VENDET = ['koka', 'zemra', 'barku', 'duart'];
  var vAktual = null, pritjeBoja = null, diagOn = false, rafId = 0, kohe = [], gabime = 0;
  var gati = false, rinisT = 0, rinisPritet = false, deshiru = { baza: null, tingulli: null }, castjaT = 0, castjaVlera = null, gjuriFundit = null, gjuriT = 0, vezhguesi = null;
  var KOHA_E_CASTIT = __KOHA__;
  function dergo(m) {
    var s = JSON.stringify(m);
    try {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) { window.ReactNativeWebView.postMessage(s); }
      else if (window.parent && window.parent !== window) { var o = window.location.origin; window.parent.postMessage(s, o && o !== 'null' ? o : '*'); }
    } catch (e) {}
  }
  function varianti() {
    var a = document.querySelector('.app');
    if (!a) { return null; }
    if (a.classList.contains('nogl')) { return 'pa3d'; }
    if (a.classList.contains('ready')) { return a.classList.contains('lite') ? 'lehte' : 'plote'; }
    return null;
  }
  // The scene's own list mine is NOT reachable from here (it lives inside the scene's IIFE), so this returns null in practice.
  function listaLive() { try { if (typeof mine === 'object' && Array.isArray(mine)) { return mine; } } catch (e) {} return null; }
  // One restart for any number of requests made close together (ink + seams + material...). The page is replaced afterwards.
  function kerkoRinis() {
    rinisPritet = true;
    // A moment playing now would be cut by the new page: keep it, so it plays again on the next page (luajTeRuajturin).
    if (castjaVlera) { ruajCastin(castjaVlera); }
    if (rinisT) { return; }
    if (window.__ngjyhjaUra.paraRinisjes) { window.__ngjyhjaUra.paraRinisjes(); }
    dergo({ t: 'rinis-pret' });
    rinisT = setTimeout(function () { dergo({ t: 'rinis' }); }, 250);
  }
  // The phone took the graphics away (short of memory). The scene would reload its own page, which inside an app comes back empty (lesson 6):
  // the host opens it again instead, under its cover. The second time in one day it comes back in the light version, as the scene itself would.
  // The light version comes back the same way (the scene would wait for the phone and draw one empty colour for ever); losing the graphics once
  // more within a minute it stays away, and the app gives the plain list with a way to try again.
  window.addEventListener('webglcontextlost', function (e) {
    e.stopImmediatePropagation(); e.preventDefault();
    var tani = new Date(), sot = tani.toDateString(), para = Number(lexo(K.humbjaMs)) || 0, eLehte = lexo(K.lehte) === '1';
    shkruaj(K.humbjaMs, String(tani.getTime()));
    if (eLehte && para && Math.abs(tani.getTime() - para) < __HUMBJA__) {
      dergo({ t: 'rinis-pret' });
      dergo({ t: 'gabim', mesazhi: 'Telefoni e merr grafikën vazhdimisht.' });
      return;
    }
    if (!eLehte && lexo(K.humbja) === sot) { shkruaj(K.lehte, '1'); }
    shkruaj(K.humbja, sot);
    kerkoRinis();
  }, true);
  function ruaj(a, live) {
    if (live) { mine = a; saveMine(); } else { shkruaj(K.idete, JSON.stringify(a)); }
  }
  function rifresko(live) {
    if (live) { rebuild(); update(); } else { kerkoRinis(); }
  }
  function zbatoBojen(n) {
    if (!document.getElementById('own')) { return false; }
    for (var t = 0; t < kohe.length; t++) { clearTimeout(kohe[t]); }
    kohe = [];
    hiqShembujt();
    var live = false, a = listaLive();
    if (a) { live = true; } else { a = listaRuajtur(); }
    var r0 = pajto(a, n), hequr = r0.hequr, radhe = r0.radhe;
    if (!live) {
      shto(a, radhe);
      if (hequr || radhe.length) { ruaj(a, false); rifresko(false); }
      return true;
    }
    if (hequr) { ruaj(a, true); rifresko(true); }
    var p = 0;
    var hap = function () {
      var l = listaLive();
      if (p >= radhe.length || !l) { return; }
      if (l.length >= MAKS) { return; }   // the user filled the room meanwhile: user entries win
      var r = radhe[p++];
      l.push({ t: MARKA, r: r, ura: 1 }); saveMine(); liveDrop(r, 1000 + l.length - 1); update();
      kohe.push(setTimeout(hap, 110));
    };
    hap();
    return true;
  }
  function rinis(ndryshoi) { if (ndryshoi) { kerkoRinis(); } }
  // ---- Phase 8: the figure ----
  function aplikoBazen() {
    if (!gati || castjaVlera || !deshiru.baza) { return; }
    var s = zgjedhesi();
    if (s && s.value !== deshiru.baza) { vendosGjendjen(deshiru.baza); }
  }
  function aplikoZerin() {
    if (!gati || deshiru.tingulli === null) { return; }
    var b = document.getElementById('sound');
    if (b && (b.getAttribute('aria-pressed') === 'true') !== deshiru.tingulli) { b.click(); }
  }
  function perfundoCastin() {
    castjaT = 0; castjaVlera = null;
    // The scene's "done" returns by itself, but a slow render loop can leave it lingering: put the base back ourselves.
    var s = zgjedhesi();
    if (s && deshiru.baza) { vendosGjendjen(deshiru.baza); }
  }
  function luajCastin(v) {
    var s = zgjedhesi();
    if (!s || !gati) { return false; }
    if (castjaVlera === 'done' || castjaVlera === v) { return true; }   // a Kremtim wins; the same moment is not played twice
    if (castjaT) { clearTimeout(castjaT); }
    castjaVlera = v;
    vendosGjendjen(v);
    castjaT = setTimeout(perfundoCastin, ((v === 'done' ? __KREMTIMI__ : __FRYMEZIMI__) + 1) * 1000);
    return true;
  }
  // Keeps a moment for the next page, with an expiry. A Kremtim already waiting is never replaced by a Frymëzim.
  function ruajCastin(v) {
    var c = null;
    try { c = JSON.parse(lexo(K.castja) || 'null'); } catch (e) { c = null; }
    if (v === 'idea' && c && typeof c === 'object' && c.l === 'done' && typeof c.ska === 'number' && c.ska > new Date().getTime()) { return; }
    shkruaj(K.castja, JSON.stringify({ l: v, ska: new Date().getTime() + KOHA_E_CASTIT }));
  }
  function merrCastin(v) {
    if (v !== 'idea' && v !== 'done') { return; }
    if (gati && !rinisPritet && luajCastin(v)) { return; }
    ruajCastin(v);
  }
  function luajTeRuajturin() {
    var c = null;
    try { c = JSON.parse(lexo(K.castja) || 'null'); } catch (e) { c = null; }
    shkruaj(K.castja, null);
    if (c && typeof c === 'object' && (c.l === 'idea' || c.l === 'done') && typeof c.ska === 'number' && c.ska > new Date().getTime()) { luajCastin(c.l); }
  }
  function merrFiguren(u) {
    if (u.baza !== 'today' && u.baza !== 'away') { return; }
    var dm = String(Math.max(0, Math.min(4, Math.floor(Number(u.damare)) || 0)));
    var vj = lexo(K.damare) || '0';
    deshiru.baza = u.baza;
    deshiru.tingulli = u.tingulli === true;
    shkruaj(K.baza, u.baza === 'away' ? 'away' : null);
    shkruaj(K.damare, dm);
    if (vj !== dm) { kerkoRinis(); }   // the scene reads its seams only at start
    aplikoBazen();
    aplikoZerin();
    // A moment kept for this page plays once the app has said what the figure is (base and sound), not before.
    if (gati && !rinisPritet) { luajTeRuajturin(); }
  }
  // The stone the figure has earned: the scene's own plaque, sent as plain text after the start and whenever it changes.
  function lexoGurin() {
    var a = document.getElementById('p-gem'), b = document.getElementById('p-gemd');
    if (!a) { return; }
    var emri = (a.textContent || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, ''), pershkrimi = b ? (b.textContent || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '') : '';
    if (!emri) { return; }
    var cel = emri + '\u0000' + pershkrimi;
    if (cel === gjuriFundit) { return; }
    gjuriFundit = cel;
    dergo({ t: 'guri', emri: emri.slice(0, 300), pershkrimi: pershkrimi.slice(0, 300) });
  }
  function planifikoGurin() { if (!gjuriT) { gjuriT = setTimeout(function () { gjuriT = 0; lexoGurin(); }, 200); } }
  function vezhgoGurin() {
    if (vezhguesi || typeof MutationObserver !== 'function') { return; }
    var a = document.getElementById('p-gem'), b = document.getElementById('p-gemd');
    if (!a) { return; }
    vezhguesi = new MutationObserver(planifikoGurin);
    var o = { childList: true, characterData: true, subtree: true };
    vezhguesi.observe(a, o);
    if (b) { vezhguesi.observe(b, o); }
  }
  function diag(on) {
    diagOn = on;
    if (!on || rafId) { return; }
    var t0 = 0, t1 = 0, ema = 0;
    var kuader = function (t) {
      if (!diagOn) { rafId = 0; return; }
      if (t0) { var d = t - t0; if (d < 1000) { ema = ema ? ema * 0.9 + d * 0.1 : d; } }
      t0 = t;
      if (t - t1 >= 1000 && ema && vAktual) { t1 = t; dergo({ t: 'diag', msKuader: Math.round(ema * 10) / 10, varianti: vAktual }); }
      rafId = requestAnimationFrame(kuader);
    };
    rafId = requestAnimationFrame(kuader);
  }
  function merr(u) {
    if (!u || typeof u !== 'object') { return; }
    if (u.k === 'boja') { if (!zbatoBojen(u.n)) { pritjeBoja = u.n; } else { pritjeBoja = null; } }
    else if (u.k === 'diag') { diag(u.v === true); }
    else if (u.k === 'tema') { var ri = JSON.stringify(u.v), vj = lexo(K.tema) || '"sun"'; shkruaj(K.tema, ri); rinis(vj !== ri); }
    else if (u.k === 'lenda') { var vl = lexo(K.lenda) || 'auto'; shkruaj(K.lenda, u.v); rinis(vl !== u.v); }
    else if (u.k === 'figura') { merrFiguren(u); }
    else if (u.k === 'castja') { merrCastin(u.v); }
    else if (u.k === 'lite') { var vi = lexo(K.lehte) === '1'; shkruaj(K.lehte, u.v ? '1' : null); rinis(vi !== (u.v === true)); }
    else if (window.__ngjyhjaUra.tjera) { window.__ngjyhjaUra.tjera(u); }   // the thoughts, the sky and the body (uraMendimet.ts)
  }
  window.__ngjyhjaUra = { merr: merr, dergo: dergo };
  window.addEventListener('message', function (e) {
    if (e.source !== window.parent) { return; }
    var d = e.data;
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) { return; } }
    if (d && d.ngjyhjaUra) { merr(d.ngjyhjaUra); }
  });
  window.addEventListener('error', function (e) {
    if (gabime++ < 3) { dergo({ t: 'gabim', mesazhi: String((e && e.message) || 'gabim në faqe').slice(0, 200) }); }
  });
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('#tags .tag') : null;
    if (!b || !b.parentNode) { return; }
    var idx = Array.prototype.indexOf.call(b.parentNode.children, b);
    if (idx >= 0 && idx < 4) { dergo({ t: 'prekje', vendi: VENDET[idx] }); }
  }, true);
  kaloGjendjen();
  priteFillimin();
  setInterval(function () {
    fillo();
    var v = varianti();
    if (v && v !== vAktual) {
      vAktual = v;
      dergo({ t: 'numri', n: numro(listaLive() || listaRuajtur()) });   // the truth from storage, before the host hears 'gati'
      if (window.__ngjyhjaUra.nis) { window.__ngjyhjaUra.nis(v); }   // the second part has its buttons in place before the app answers 'gati'
      dergo({ t: 'gati', varianti: v });
      gati = v !== 'pa3d' && !!zgjedhesi();
      if (gati) { vezhgoGurin(); lexoGurin(); aplikoBazen(); aplikoZerin(); if (deshiru.baza) { luajTeRuajturin(); } }
      if (pritjeBoja && v !== 'pa3d') { if (zbatoBojen(pritjeBoja)) { pritjeBoja = null; } }
    }
  }, 300);
})();
`;

const LISTA = LISTA_ES5.replace('__CELESAT__', jsonSigurt(CELESAT)).replace('__MARKA__', jsonSigurt(MARKA_URES)).replace('__MAKS__', String(IDETE_MAKS_SKENA));

/** What the app knows when a page of the scene is about to start: the ink, the figure's state and its seams. null: not known, the page keeps its own. */
export interface FillimiISkenes { boja: Boja | null; figura: { baza: GjendjaBaze; damare: number } | null }

/** The script that puts it into the scene's storage before the scene reads it. `neFaqe`: it stands in the scene's own page (phones) and also
 *  waits for the scene's script; false: it runs in the app's page before the frame is made (web: the same storage), and touches nothing else. */
export function skriptiIFillimit(f: FillimiISkenes, neFaqe: boolean): string {
  const u = f.figura ? urdhriPerSkenen({ t: 'figura', baza: f.figura.baza, damare: f.figura.damare, tingulli: false }) : null;
  const vlera = { n: f.boja ? bojaNeIdete(f.boja) : null, baza: u?.k === 'figura' ? u.baza : null, damare: u?.k === 'figura' ? String(u.damare) : null, roje: neFaqe };
  return TRUPI_I_FILLIMIT.replace('__LISTA__', () => LISTA).replace('__FILLIMI__', () => jsonSigurt(vlera));
}

/** The whole bridge as one script string for injection (native injectedJavaScriptBeforeContentLoaded, or a script element in the iframe). */
export function ndertoSkriptinURes(): string {
  return TRUPI_URES.replace('__LISTA__', () => LISTA).replace('__KOHA__', String(SKADIMI_I_CASTIT_MS)).replace('__KREMTIMI__', String(SEKONDA_KREMTIMI)).replace('__FRYMEZIMI__', String(SEKONDA_FRYMEZIMI)).replace('__HUMBJA__', String(HUMBJA_E_RE_MS)) + skriptiIMendimeve(jsonSigurt) + '\ntrue;';
}
