// Contract: phase 10, the measurements the owner reads on his phone (Cilësimet → Rreth → Matjet). Owner: orchestrator.
// Kept in memory only, for this run of the app: a cold start, a book opened, then one screenshot of Cilësimet gives the numbers.
// The clock starts when the app's own JavaScript starts (index.ts imports this module first). Android's start before it
// (the process, the bundle, React Native's setup) is not counted, so a stopwatch from the icon always shows more.

export const KOHA_E_NISJES = Date.now();

export type MatjaELibrit = { ms: number; mb: number; lloji: 'pdf' | 'epub' };
/** Milliseconds from the start of the JavaScript; null until it happened in this run.
 *  `skena` is 'nderprere' when the first scene never finished loading (a place opened over it, or it failed): a later
 *  scene's time would count the time spent elsewhere, so it is not shown. */
export type Matjet = { butonat: number | null; skena: number | 'nderprere' | null; libri: MatjaELibrit | null };

const matjet: Matjet = { butonat: null, skena: null, libri: null };

/** The fonts are settled: the figure screen and its buttons are on screen (they do not wait for the store). Only the first time counts. */
export function shenoButonat(tani: number = Date.now()): void { if (matjet.butonat === null) matjet.butonat = Math.max(0, tani - KOHA_E_NISJES); }
/** The 3D scene said it is ready. Only the first scene of this run counts, and only if it was not interrupted. */
export function shenoSkenen(tani: number = Date.now()): void { if (matjet.skena === null) matjet.skena = Math.max(0, tani - KOHA_E_NISJES); }
/** The first scene stopped before it was ready (it was unmounted or it failed). */
export function nderpritSkenen(): void { if (matjet.skena === null) matjet.skena = 'nderprere'; }
/** A book opened: from the reader opening to the first page shown. The last one replaces the one before. */
export function shenoLibrin(m: MatjaELibrit): void {
  if (!(m.ms >= 0) || !(m.mb >= 0)) return;
  matjet.libri = { ms: Math.round(m.ms), mb: m.mb, lloji: m.lloji };
}
export function merrMatjet(): Matjet { return { ...matjet, libri: matjet.libri ? { ...matjet.libri } : null }; }
/** For tests only. */
export function pastroMatjet(): void { matjet.butonat = null; matjet.skena = null; matjet.libri = null; }

const sekonda = (ms: number) => (ms / 1000).toFixed(1).replace('.', ',') + ' s';
const mb = (x: number) => x.toFixed(1).replace('.', ',') + ' MB';

/** The lines shown in Cilësimet, in Albanian. */
export function rreshtatEMatjeve(m: Matjet): string[] {
  const figura = m.skena === null ? 'figura ende po hapet' : m.skena === 'nderprere' ? 'figura nuk u mat (u ndërpre para se të hapej)' : `${sekonda(m.skena)} deri te figura e plotë`;
  const nisja = m.butonat === null ? 'Nisja: ende pa matur.' : `Nisja (pa sekondat e para të Android-it): ${sekonda(m.butonat)} deri te butonat, ${figura}.`;
  const libri = m.libri === null ? 'Libri: asnjë i hapur që kur u nis aplikacioni.'
    : `Libri i fundit (${m.libri.lloji === 'pdf' ? 'PDF' : 'EPUB'}, ${mb(m.libri.mb)}): u hap në ${sekonda(m.libri.ms)}.`;
  return [nisja, libri];
}
