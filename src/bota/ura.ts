// Pure logic of the bridge between the app and the 3D scene. No React, no native modules: unit testable.
// The scene file is not edited from here (its two edits with the owner's yes: rule 3). Everything here either drives the scene's own page controls (live) or
// writes the keys the scene reads when it starts (then the host restarts the page).
import { DAMARET_MAKS, PIKA_QE_BIEN, SEKONDA_FRYMEZIMI, SEKONDA_KREMTIMI, UNAZAT_MAKS } from '../kontrata/figura';
import type { PamjaEFigures, PikaQeBie } from '../kontrata/figura';
import { PIKAT_MAKS } from '../kontrata/boja';
import { FJALI_NE_TRUP, GJATESIA_MAKS_NE_QIELL, MENDIMET, lexoNgaSkena } from '../kontrata/mesazhet';
import { VENDET, kufizo01 } from '../kontrata/ndihmese';
import type { GjendjaEZgjedhur } from '../kontrata/pamjaEZgjedhur';
import { SHKALLA_MAKS } from '../kontrata/tema';
import type { EmriIMendimit, FjaliaNeQiell, Mendimi, MesazhNgaSkena, MesazhPerSkenen, Varianti, Vendi, VendiITrupit } from '../kontrata/mesazhet';
import { skriptiIMendimeve } from './uraMendimet';

/** Fake https origin given to the page so localStorage has a stable, persistent origin on Android and iOS. */
export const BAZA_URL = 'https://bota.ngjyhja.invalid/';

export const KODI_VENDIT: Record<Vendi, 'K' | 'Z' | 'B' | 'D'> = { koka: 'K', zemra: 'Z', barku: 'B', duart: 'D' };

/** Text of every idea the bridge adds, never the reader's own words (rule 77). An entry with this text or the tag `ura: 1` is the bridge's: a drop
 *  that falls goes through the scene's own form, which keeps no tag. Only the bridge's entries are ever removed. */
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
  /** The rings of gold on the water, one for every finished book ('0'..'40'): the scene reads them at start and takes a new number live (#books). */
  unaza: 'ngjyhja3d.books',
  /** The bridge's own: the figure's lasting state for the next start ('away', 'reading'; absent = today). */
  baza: 'ngjyhja.ura.baza',
  /** The bridge's own: the day on which the phone last took the graphics away from the figure. */
  humbja: 'ngjyhja.ura.humbja',
  /** The bridge's own: the moment of that loss (ms). */
  humbjaMs: 'ngjyhja.ura.humbjaMs',
} as const;

/** The light version losing the graphics again within this time: the phone cannot hold the figure now, so the plain list takes over. */
export const HUMBJA_E_RE_MS = 60_000;

/** From one falling drop to the next: the light over the head lets one go, it falls to the crown, and the next one gathers. */
export const HAPI_I_PIKAVE_MS = 900;
/** The same when a drop to Duart is among those that fall: its way down both arms is the longest, and the scene remembers only three drops on
 *  their way, so with the short step the fourth would put out the first one before it reaches the hands. */
export const HAPI_ME_DUART_MS = 1500;
/** A Kremtim comes after the last drop has reached its place. */
export const PAS_PIKAVE_MS = 1600;

/** The scene's own material keys (MAT in its sources). */
export const LENDET = 'qwkdrftslmhubnaoje';

/** The scene's own names for the figure's lasting states. */
export type BazaESkenes = 'today' | 'reading' | 'away';

/** The gold as the page takes it: the line under the feet for each, and the words that lead on. Bridge and screen only, not the scene's contract. */
export interface RreshtiIPrekur { teksti: string; veprimi: string; }
export type MesazhiIArit = { t: 'ari'; guri: RreshtiIPrekur; unaza: RreshtiIPrekur; damari: RreshtiIPrekur | null };
/** The state chosen by hand (rule 145); null: the reading decides again. */
export type MesazhiIGjendjes = { t: 'gjendja'; gjendja: GjendjaEZgjedhur | null };
export type MesazhPerBoten = MesazhPerSkenen | MesazhiIArit | MesazhiIGjendjes;
/** A touch on the line of the stone, the rings or a seam. */
export type MesazhNgaBota = MesazhNgaSkena | { t: 'hapAri'; ku: 'sot' | 'historia' };

/** What the bridge in the page understands. Already mapped to the scene's own representation. */
export type Urdhri =
  /** `p`: the figure's drops, oldest first, one letter each (KODI_VENDIT). */
  | { k: 'boja'; p: string }
  | { k: 'tema'; v: string }
  | { k: 'lenda'; v: string } // a material key or 'auto'
  /** The scene's own mood name, chosen by hand ('done' plays once), or '' = the reading decides. */
  | { k: 'gjendja'; v: BazaESkenes | 'idea' | 'done' | '' }
  | { k: 'lite'; v: boolean }
  | { k: 'diag'; v: boolean }
  /** `baza`: the scene's own mood name ('today' = Qetësi, 'reading' = Përqendrim, 'away' = Pritje). */
  | { k: 'figura'; baza: BazaESkenes; damare: number; unaza: number; tingulli: boolean }
  /** What is new, shown before the reader's eyes: the drops of `bien` one by one (a capital letter: it stays in the body; a small one: it falls as
   *  light only), then the moment `v`, the scene's own mood name ('idea' = Frymëzim, 'done' = Kremtim, '' = none). `p`, `baza`, `damare`, `unaza`:
   *  the figure afterwards. */
  | { k: 'ngjarja'; bien: string; avull: boolean; ari: boolean; v: 'idea' | 'done' | ''; p: string; baza: BazaESkenes; damare: number; unaza: number }
  // The app without a menu (uraMendimet.ts): these go to the bridge's second part. Every text is plain, cleaned and cut here.
  | { k: 'dita'; pjesa: number; sot: string; etiketa: string }
  | { k: 'mendimet'; emrat: Record<Mendimi, EmriIMendimit>; lesho: string; mesimi: string }
  | { k: 'qielli'; fjalia: FjaliaNeQiell | null }
  | { k: 'trupi'; vendet: Record<Vendi, VendiITrupit> }
  | { k: 'perpara'; aktiv: boolean; siper: number; poshte: number; shkalla: number }
  | { k: 'ari'; guri: RreshtiIPrekur; unaza: RreshtiIPrekur; damari: RreshtiIPrekur | null }
  | { k: 'pusho' };

/** Drops as the page takes them: one letter each, at most as many as the scene keeps. Anything that is not a place is left out. */
export function pikatNeKode(pikat: readonly Vendi[]): string {
  return (Array.isArray(pikat) ? pikat : []).map((v) => KODI_VENDIT[v as Vendi] ?? '').join('').slice(0, PIKAT_MAKS);
}

/** The drops that fall, one letter each: capital when the drop stays in the body. */
function bieNeKode(bien: readonly PikaQeBie[]): string {
  return (Array.isArray(bien) ? bien : []).slice(0, PIKA_QE_BIEN).map((p: PikaQeBie) => { const k: string = KODI_VENDIT[p?.vendi] ?? ''; return p?.mbetet === true ? k : k.toLowerCase(); }).join('');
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

function urdhriIArit(m: MesazhiIArit): Urdhri | null {
  const rreshti = (r: RreshtiIPrekur | null | undefined): RreshtiIPrekur | null => {
    const teksti = tekstPerFaqen(r?.teksti);
    return teksti ? { teksti, veprimi: tekstPerFaqen(r?.veprimi) } : null;
  };
  const guri = rreshti(m.guri), unaza = rreshti(m.unaza);
  return guri && unaza ? { k: 'ari', guri, unaza, damari: rreshti(m.damari) } : null;
}

const gjendjaESkenes = (b: unknown): BazaESkenes | null => (b === 'qetesi' ? 'today' : b === 'perqendrim' ? 'reading' : b === 'pritje' ? 'away' : null);
const numriDeri = (n: unknown, maks: number): number | null => (typeof n === 'number' && Number.isFinite(n) ? Math.min(maks, Math.max(0, Math.floor(n))) : null);

function urdhriINgjarjes(m: Extract<MesazhPerSkenen, { t: 'ngjarja' }>): Urdhri | null {
  const baza = gjendjaESkenes(m.pas?.baza), damare = numriDeri(m.pas?.damare, DAMARET_MAKS), unaza = numriDeri(m.pas?.unaza, UNAZAT_MAKS);
  const v = m.castja === 'frymezim' ? 'idea' : m.castja === 'kremtim' ? 'done' : m.castja === null ? '' : null;
  if (baza === null || damare === null || unaza === null || v === null) return null;
  return { k: 'ngjarja', bien: bieNeKode(m.bien), avull: m.avull === true, ari: m.ari === true, v, p: pikatNeKode(m.pas.pikat), baza, damare, unaza };
}

/** Typed app message -> bridge order, or null when the message is not valid. */
export function urdhriPerSkenen(m: MesazhPerBoten): Urdhri | null {
  switch (m.t) {
    case 'ari': return urdhriIArit(m);
    case 'gjendja': {
      const v = m.gjendja === null ? '' : m.gjendja === 'frymezim' ? 'idea' : m.gjendja === 'kremtim' ? 'done' : gjendjaESkenes(m.gjendja);
      return v === null ? null : { k: 'gjendja', v };
    }
    case 'boja': return Array.isArray(m.pikat) ? { k: 'boja', p: pikatNeKode(m.pikat) } : null;
    case 'ora': return typeof m.ore === 'number' && !Number.isFinite(m.ore) ? null : { k: 'tema', v: oraNeTeme(m.ore) };
    case 'lenda':
      if (m.lenda === null) return { k: 'lenda', v: 'auto' };
      return typeof m.lenda === 'string' && m.lenda.length === 1 && LENDET.includes(m.lenda) ? { k: 'lenda', v: m.lenda } : null;
    case 'cilesia': return m.varianti === 'lehte' || m.varianti === 'plote' ? { k: 'lite', v: m.varianti === 'lehte' } : null;
    case 'diag': return { k: 'diag', v: m.aktiv === true };
    case 'figura': {
      const baza = gjendjaESkenes(m.baza), damare = numriDeri(m.damare, DAMARET_MAKS), unaza = numriDeri(m.unaza, UNAZAT_MAKS);
      return baza === null || damare === null || unaza === null || typeof m.tingulli !== 'boolean' ? null : { k: 'figura', baza, damare, unaza, tingulli: m.tingulli };
    }
    case 'ngjarja': return urdhriINgjarjes(m);
    case 'dita': return { k: 'dita', pjesa: kufizo01(m.pjesa), sot: /^\d{4}-\d\d-\d\d$/.test(String(m.sot)) ? m.sot : '', etiketa: tekstPerFaqen(m.etiketa) };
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

/** `rinis-pret`: a restart is on its way (the page asks for it a moment later, `rinis`): the host covers the scene at once, so the old one is not seen for a blink. */
export type NgaUra = { lloji: 'rinis' } | { lloji: 'rinis-pret' } | { lloji: 'mesazh'; m: MesazhNgaBota };

/** Read what the page posted: either the bridge's own restart request or a typed scene message. */
export function lexoNgaUra(raw: unknown): NgaUra | null {
  let p: unknown = raw;
  if (typeof raw === 'string') {
    try { p = JSON.parse(raw); } catch { return null; }
  }
  if (p && typeof p === 'object' && (p as { t?: unknown }).t === 'rinis') return { lloji: 'rinis' };
  if (p && typeof p === 'object' && (p as { t?: unknown }).t === 'rinis-pret') return { lloji: 'rinis-pret' };
  const a = p as { t?: unknown; ku?: unknown } | null;
  if (a && typeof a === 'object' && a.t === 'hapAri') return a.ku === 'sot' || a.ku === 'historia' ? { lloji: 'mesazh', m: { t: 'hapAri', ku: a.ku } } : null;
  const m = lexoNgaSkena(p);
  return m ? { lloji: 'mesazh', m } : null;
}

export function emriVariantit(v: Varianti): string {
  return v === 'plote' ? 'e plotë' : v === 'lehte' ? 'e lehtë' : 'pa 3D';
}

// What two scripts in the page share: storage, and the bridge's own ideas in the scene's list. ES5, like everything that runs there.
const LISTA_ES5 = String.raw`
  var K = __CELESAT__, MARKA = __MARKA__, MAKS = __MAKS__;
  function lexo(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function shkruaj(k, v) { try { if (v === null) { window.localStorage.removeItem(k); } else { window.localStorage.setItem(k, v); } } catch (e) {} }
  function listaRuajtur() { try { var a = JSON.parse(lexo(K.idete) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function eIme(m) { return !!m && typeof m === 'object' && (m.ura === 1 || m.t === MARKA); }
  // The scene's list with the app's drops in it, in their order: the seed of a drop is its place in the list, so ink that stays keeps its shape.
  // An idea the user once wrote in the scene itself stays, first.
  function listaMe(a, p) {
    var te = [], i;
    for (i = 0; i < a.length; i++) { if (!eIme(a[i])) { te.push(a[i]); } }
    for (i = 0; i < p.length && te.length < MAKS; i++) { te.push({ t: MARKA, r: p.charAt(i), ura: 1 }); }
    return te;
  }
  function numrat(a) {      // how many drops lie in each place, and which one reached the most first (the stone takes its colour), as text to compare
    var c = { K: 0, Z: 0, B: 0, D: 0 }, kreu = '', i, r;
    for (i = 0; i < a.length; i++) {
      r = a[i] && a[i].r;
      if (Object.prototype.hasOwnProperty.call(c, r)) { c[r]++; if (!kreu || c[r] > c[kreu]) { kreu = r; } }
    }
    return c.K + '|' + c.Z + '|' + c.B + '|' + c.D + '|' + kreu;
  }
  // An older version told the scene "away" in the scene's own key: the land would stay frozen after the figure has melted.
  function kaloGjendjen() {
    var v = lexo(K.gjendja);
    if (v === null) { return; }
    if (v === '"away"' && lexo(K.baza) === null) { shkruaj(K.baza, 'away'); }
    shkruaj(K.gjendja, null);
  }
  function bazeRuajtur(v) { shkruaj(K.baza, v === 'away' || v === 'reading' ? v : null); }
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
    var s = zgjedhesi(), b = lexo(K.baza);
    if (s && (b === 'away' || b === 'reading') && s.value !== b) { vendosGjendjen(b); }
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
  if (F.p !== null) { shkruaj(K.idete, JSON.stringify(listaMe(listaRuajtur(), F.p))); }
  if (F.baza) { bazeRuajtur(F.baza); }
  if (F.damare !== null) { shkruaj(K.damare, F.damare); }
  if (F.unaza !== null) { shkruaj(K.unaza, F.unaza); }
  if (F.roje) { priteFillimin(); }
})();
`;

// The bridge that runs inside the page. Plain ES5 on purpose: it is a string, so no transpiler touches it.
// The scene's whole script sits inside one IIFE: its functions and variables (setMood, mine, saveMine, rebuild...) are NOT reachable from
// here, only its DOM and localStorage are (checked in a browser, phase 8).
// Works from outside: the `#mood` select (value + a bubbling `change` runs the scene's own setMood), `#books` (the same way: how many rings of
// gold lie on the water), the `#sound` toggle button, the scene's
// form for an idea of one's own (`#own`: its submit lets a drop fall through the body, melts the ice and lays the gold of a return), and the
// keys the scene reads at start.
// Restart needed (unless it was already known when the page started, `skriptiIFillimit`): boja, tema, lite, damare; lenda only before the scene has run. All requests are merged into ONE `{t:'rinis'}` (kerkoRinis).
// No restart: baza and a state chosen by hand (the `#mood` change), lenda (the scene's own buttons, `#mats`), tingulli, and everything an `ngjarja` brings.
const TRUPI_URES = String.raw`
(function () {
  if (window.__ngjyhjaUra) { return; }
  __LISTA__
  var VENDET = ['koka', 'zemra', 'barku', 'duart'];
  // The state chosen by hand (a mood name), or null. It stands over the one from the reading, is never stored, and yields to every event.
  var zgjedhur = null;
  var vAktual = null, diagOn = false, rafId = 0, gabime = 0;
  var gati = false, rinisT = 0, deshiru = { baza: null, tingulli: null }, castjaT = 0, castjaVlera = null;
  // An event is being shown: what the app says about the figure meanwhile waits for its end. A Kremtim that has not begun when a place comes over the
  // figure, or that finds the app out of sight, is called off (nobody would see it): the app then still holds it as new. So is an event that has not
  // begun (nisT: it waits for the finger that turns the figure). rinisPas: the figure must be drawn again after the moment.
  var luan = false, ngjarja = null, kremtimT = 0, nisT = 0, rinisPas = false, pritet = { boja: null, figura: null };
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
  // One restart for any number of requests made close together (ink + seams + material...). The page is replaced afterwards.
  function kerkoRinis() {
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
  function zbatoBojen(p) {
    hiqShembujt();
    var a = listaRuajtur(), b = listaMe(a, p);
    shkruaj(K.idete, JSON.stringify(b));
    if (numrat(a) !== numrat(b)) { kerkoRinis(); }
  }
  function rinis(ndryshoi) { if (ndryshoi) { kerkoRinis(); } }
  // ---- Phase 8: the figure ----
  function aplikoBazen() {
    var b = zgjedhur || deshiru.baza, s = zgjedhesi();
    if (!gati || castjaVlera || !b) { return; }
    if (s && s.value !== b) { vendosGjendjen(b); }
  }
  function aplikoZerin() {
    if (!gati || deshiru.tingulli === null) { return; }
    var b = document.getElementById('sound');
    if (b && (b.getAttribute('aria-pressed') === 'true') !== deshiru.tingulli) { b.click(); }
  }
  function perfundoCastin() {
    castjaT = 0; castjaVlera = null;
    // The scene's "done" returns by itself, but a slow render loop can leave it lingering: put the base back ourselves.
    var s = zgjedhesi(), b = zgjedhur || deshiru.baza;
    if (s && b) { vendosGjendjen(b); }
    rinisPasCastit();
  }
  // The reader chose a state by hand. An event that is playing goes on: it is what the reading says, and the choice yields to it.
  function zgjidhGjendjen(v) {
    if (luan) { return; }
    if (v === 'done') { luajCastin('done'); return; }
    if (!zgjedhur && !v) { return; }
    zgjedhur = v || null;
    if (castjaT) { clearTimeout(castjaT); castjaT = 0; }
    castjaVlera = null;
    aplikoBazen();
  }
  // The material changes before the reader's eyes by the scene's own button: it grows over the body from the base, and the land follows. The scene
  // keeps it in its storage by itself. Before the scene has run there is no button: then it starts from the storage.
  function zbatoLenden(v) {
    if ((lexo(K.lenda) || 'auto') === v) { return; }
    var b = gati ? document.querySelector('#mats button[data-m="' + v + '"]') : null;
    if (b) { b.click(); return; }
    shkruaj(K.lenda, v);
    if ((lexo(K.lenda) || 'auto') === v) { kerkoRinis(); }
  }
  function rinisPasCastit() { if (rinisPas && !luan && !castjaVlera) { rinisPas = false; kerkoRinis(); } }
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
  // One drop has reached the crown. A drop that stays enters the body by the scene's own form. The form also lifts the figure in steam, and when it
  // stands in ice melts it and lays the gold of the return: ari puts it in ice first (nothing is drawn in between). Without new gold the ice is
  // lifted before the drop, or the scene would lay a seam nobody earned; a done action (no avull) falls without steam, and the figure keeps its
  // state. A drop that does not stay is only light: with an idea it melts the ice and lifts the steam, and leaves no ink.
  function leshoPiken(r, mbetet, avull, ari) {
    var f = document.getElementById('own'), t = document.getElementById('own-text'), c = document.getElementById('reg-' + r), s = zgjedhesi();
    if (!f || !t || !c || !s) { return; }
    if (!mbetet) { if (avull && s.value !== 'idea') { vendosGjendjen('idea'); } return; }
    var para = s.value === 'away' || s.value === 'reading' ? s.value : 'today';
    if (ari !== (para === 'away')) { vendosGjendjen(ari ? 'away' : 'today'); }
    // The form also chooses the place of the drop. While a place's sentences circle, the reader's own choice stays.
    var st = document.querySelector('.stage'), tags = st && st.classList.contains('reading') ? document.querySelectorAll('#tags .tag') : [], shtypur = [], i;
    for (i = 0; i < tags.length; i++) { shtypur.push(tags[i].getAttribute('aria-pressed')); }
    c.checked = true; t.value = MARKA;
    f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    for (i = 0; i < tags.length; i++) { if (shtypur[i] !== null) { tags[i].setAttribute('aria-pressed', shtypur[i]); } }
    if (!avull && !castjaVlera) { vendosGjendjen(para); }
  }
  // The event is over: the figure is what the app says it is. The scene has written the rest (its gold), the list goes back to the app's order. When
  // the drops that stayed do not bring the scene there (a full body drawn again in new proportions), it is drawn again after the moment.
  function perfundoNgjarjen(u) {
    if (u.bien) {
      var a = listaRuajtur(), b = listaMe(a, u.p);
      shkruaj(K.idete, JSON.stringify(b));
      if (numrat(a) !== numrat(b)) { rinisPas = true; }
    }
    lirohu();
  }
  function lirohu() {
    luan = false; ngjarja = null; window.__ngjyhjaUra.luan = false;
    var p = pritet; pritet = { boja: null, figura: null };
    if (p.figura) { merrFiguren(p.figura); }
    if (p.boja) { zbatoBojen(p.boja.p); }
    rinisPasCastit();
  }
  function luajNgjarjen(u) {
    if (!gati || luan || rinisT || document.hidden) { return; }   // unanswered: the app shows it again when the page can
    var i = 0, pritje = 0, ari = u.ari && (Number(lexo(K.damare)) || 0) < u.damare, bien = String(u.bien || ''), ra = false;
    luan = true; ngjarja = u; window.__ngjyhjaUra.luan = true;
    // While a finger turns the figure the light rests, and nothing could fall from it: the drops wait for it (but never for ever).
    function neGisht() { return pritje < 100 && !!window.__ngjyhjaUra.zene && window.__ngjyhjaUra.zene(); }
    function nis() {
      nisT = 0;
      if (neGisht()) { pritje++; nisT = setTimeout(nis, 200); return; }
      if (zgjedhur) { zgjedhur = null; aplikoBazen(); }   // the drops fall on the figure as the reading left it (ice melts, gold is laid)
      deshiru.baza = u.baza;
      bazeRuajtur(u.baza);
      dergo({ t: 'luan', cka: 'ngjarja' });
      if (!bien && u.v === 'idea') { luajCastin('idea'); }
      tjetra();
    }
    function kremtimi() {
      kremtimT = 0;
      if (document.hidden) { u.v = ''; perfundoNgjarjen(u); return; }
      luajCastin('done'); vendosUnazat(u.unaza);   // the scene lights the new ring when its three rings of light have left the body
      dergo({ t: 'luan', cka: 'kremtim' });
      perfundoNgjarjen(u);
    }
    function tjetra() {
      if (i >= bien.length) {
        if (u.v !== 'done') { perfundoNgjarjen(u); }
        else if (ra) { kremtimT = setTimeout(kremtimi, __PASPIKAVE__); }
        else { kremtimi(); }
        return;
      }
      if (neGisht()) { pritje++; setTimeout(tjetra, 200); return; }
      var k = bien.charAt(i), r = k.toUpperCase(), mbetet = k === r, meAr = ari && mbetet, bjer = function () {
        if (u.avull) { if (castjaT) { clearTimeout(castjaT); } castjaVlera = 'idea'; castjaT = setTimeout(perfundoCastin, (__FRYMEZIMI__ + 1) * 1000); }   // the scene times its own steam; the base must not cut it short
        leshoPiken(r, mbetet, u.avull, meAr);
      };
      if (meAr) { ari = false; }
      i++;
      // A drop that is seen falling takes its time; one that nobody can see (no motion wanted, the light covered) is in the body at once.
      if (window.__ngjyhjaUra.pika && window.__ngjyhjaUra.pika(r, bjer)) { ra = true; setTimeout(tjetra, bien.toUpperCase().indexOf('D') >= 0 ? __HAPIDUART__ : __HAPI__); }
      else { bjer(); tjetra(); }
    }
    nis();
  }
  function ndalNgjarjen() {      // a place comes over the figure: what has not begun is called off
    if (nisT) { clearTimeout(nisT); nisT = 0; lirohu(); return; }
    if (!ngjarja || ngjarja.v !== 'done') { return; }
    ngjarja.v = '';
    if (kremtimT) { clearTimeout(kremtimT); kremtimT = 0; perfundoNgjarjen(ngjarja); }
  }
  function vendosUnazat(n) {
    var v = String(Math.max(0, Math.min(__UNAZAT__, Math.floor(Number(n)) || 0))), b = document.getElementById('books');
    if ((lexo(K.unaza) || '0') === v) { return; }
    shkruaj(K.unaza, v);
    if (b) { b.value = v; b.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  function merrFiguren(u) {
    if (u.baza !== 'today' && u.baza !== 'reading' && u.baza !== 'away') { return; }
    var dm = String(Math.max(0, Math.min(4, Math.floor(Number(u.damare)) || 0)));
    var vj = lexo(K.damare) || '0';
    deshiru.baza = u.baza;
    deshiru.tingulli = u.tingulli === true;
    bazeRuajtur(u.baza);
    vendosUnazat(u.unaza);
    shkruaj(K.damare, dm);
    if (vj !== dm) { kerkoRinis(); }   // the scene reads its seams only at start
    aplikoBazen();
    aplikoZerin();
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
    if (u.k === 'boja') { if (gati && !luan) { zbatoBojen(u.p); } else { pritet.boja = u; } }
    else if (u.k === 'diag') { diag(u.v === true); }
    else if (u.k === 'tema') { var ri = JSON.stringify(u.v), vj = lexo(K.tema) || '"sun"'; shkruaj(K.tema, ri); rinis(vj !== ri && lexo(K.tema) === ri); }   // a storage that keeps nothing would ask for ever
    else if (u.k === 'lenda') { zbatoLenden(u.v); }
    else if (u.k === 'gjendja') { zgjidhGjendjen(u.v); }
    else if (u.k === 'figura') { if (luan) { pritet.figura = u; } else { merrFiguren(u); } }
    else if (u.k === 'ngjarja') { luajNgjarjen(u); }
    else if (u.k === 'lite') { var vi = lexo(K.lehte) === '1'; shkruaj(K.lehte, u.v ? '1' : null); rinis(vi !== (u.v === true)); }
    else if (u.k === 'perpara' && u.aktiv !== true) { ndalNgjarjen(); if (window.__ngjyhjaUra.tjera) { window.__ngjyhjaUra.tjera(u); } }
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
      if (window.__ngjyhjaUra.nis) { window.__ngjyhjaUra.nis(v); }   // the second part has its buttons in place before the app answers 'gati'
      dergo({ t: 'gati', varianti: v });
      gati = v !== 'pa3d' && !!zgjedhesi();
      if (gati && !luan) {
        aplikoBazen(); aplikoZerin();
        if (pritet.boja) { var pb = pritet.boja; pritet.boja = null; zbatoBojen(pb.p); }
      }
    }
  }, 300);
})();
`;

const LISTA = LISTA_ES5.replace('__CELESAT__', jsonSigurt(CELESAT)).replace('__MARKA__', jsonSigurt(MARKA_URES)).replace('__MAKS__', String(PIKAT_MAKS));

/** What the app knows when a page of the scene is about to start: the figure's drops, its state, its seams and its rings, as the reader last saw it. null: not
 *  known, the page keeps its own. */
export type FillimiISkenes = PamjaEFigures | null;

/** The script that puts it into the scene's storage before the scene reads it. `neFaqe`: it stands in the scene's own page (phones) and also
 *  waits for the scene's script; false: it runs in the app's page before the frame is made (web: the same storage), and touches nothing else. */
export function skriptiIFillimit(f: FillimiISkenes, neFaqe: boolean): string {
  const u = f ? urdhriPerSkenen({ t: 'figura', baza: f.baza, damare: f.damare, unaza: f.unaza, tingulli: false }) : null;
  const vlera = { p: f ? pikatNeKode(f.pikat) : null, baza: u?.k === 'figura' ? u.baza : null, damare: u?.k === 'figura' ? String(u.damare) : null, unaza: u?.k === 'figura' ? String(u.unaza) : null, roje: neFaqe };
  return TRUPI_I_FILLIMIT.replace('__LISTA__', () => LISTA).replace('__FILLIMI__', () => jsonSigurt(vlera));
}

/** The whole bridge as one script string for injection (native injectedJavaScriptBeforeContentLoaded, or a script element in the iframe). */
export function ndertoSkriptinURes(): string {
  return TRUPI_URES.replace('__LISTA__', () => LISTA).replace('__KREMTIMI__', String(SEKONDA_KREMTIMI)).replace(/__FRYMEZIMI__/g, String(SEKONDA_FRYMEZIMI)).replace('__PASPIKAVE__', String(PAS_PIKAVE_MS)).replace('__HAPIDUART__', String(HAPI_ME_DUART_MS)).replace('__HAPI__', String(HAPI_I_PIKAVE_MS)).replace('__HUMBJA__', String(HUMBJA_E_RE_MS)).replace('__UNAZAT__', String(UNAZAT_MAKS)) + skriptiIMendimeve(jsonSigurt) + '\ntrue;';
}
