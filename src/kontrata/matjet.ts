// Contract: phase 10, the measurements the owner reads on his phone (Cilësimet → Rreth → Matjet). Owner: orchestrator.
// Kept in memory only, for this run of the app: a cold start, a book opened, then one screenshot of Cilësimet gives the numbers.
// The clock starts when the JavaScript starts (index.ts imports this module first); Android's own start before it is not counted.

export const KOHA_E_NISJES = Date.now();

export type MatjaELibrit = { ms: number; mb: number; lloji: 'pdf' | 'epub' };
/** Milliseconds from the start of the JavaScript; null until it happened in this run. */
export type Matjet = { butonat: number | null; skena: number | null; libri: MatjaELibrit | null };

const matjet: Matjet = { butonat: null, skena: null, libri: null };

/** The figure screen with its buttons is on screen (fonts and the store ready). Only the first time counts. */
export function shenoButonat(tani: number = Date.now()): void { if (matjet.butonat === null) matjet.butonat = Math.max(0, tani - KOHA_E_NISJES); }
/** The 3D scene said it is ready. Only the first time counts (a later restart is not a start). */
export function shenoSkenen(tani: number = Date.now()): void { if (matjet.skena === null) matjet.skena = Math.max(0, tani - KOHA_E_NISJES); }
/** A book opened: from the tap that opened the reader to the first page shown. The last one replaces the one before. */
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
  const nisja = m.butonat === null ? 'Nisja: ende pa matur.'
    : m.skena === null ? `Nisja: ${sekonda(m.butonat)} deri te butonat; figura ende pa u hapur.`
    : `Nisja: ${sekonda(m.butonat)} deri te butonat, ${sekonda(m.skena)} deri te figura e plotë.`;
  const libri = m.libri === null ? 'Libri: asnjë i hapur që kur u nis app-i.'
    : `Libri i fundit (${m.libri.lloji === 'pdf' ? 'PDF' : 'EPUB'}, ${mb(m.libri.mb)}): u hap në ${sekonda(m.libri.ms)}.`;
  return [nisja, libri];
}
