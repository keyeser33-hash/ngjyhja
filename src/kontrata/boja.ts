// Contract: the ink, counted the way the reader counts it. Owner: orchestrator. One idea is one drop and one done action is one drop, in the
// order they came. The scene draws its ink and earns its stone from a list of drops (its rule `earned`), so the app gives it the reader's own
// drops: the crystal the scene promises "after 17 ideas" really comes with the seventeenth (rule 104).
import type { Vendi } from './mesazhet';
import type { Kur } from './modeli';

/** One drop: when it came, where it lives and what it came from. */
export interface Pike { kur: Kur; vendi: Vendi; lloji: 'ide' | 'veprim'; }

const RENDI: readonly Vendi[] = ['koka', 'zemra', 'barku', 'duart']; // the scene's own order (K, Z, B, D): a tie goes to the first

/** The scene's own steps, in drops: the crystal, a coloured stone (when one place holds a large enough part), the diamond (when none lags). */
export const PIKA_PER_KRISTALIN = 17;
export const PIKA_PER_NGJYREN = 24;
export const PIKA_PER_DIAMANTIN = 44;
const PJESA_E_KRYESUESIT = 0.34;
const PJESA_ME_E_VOGEL = 0.18;

/** The scene keeps at most this many drops. */
export const PIKAT_MAKS = 60;
/** How slowly the last sixteen drops of room fill once every stone can be earned: the body keeps changing for a year, and never runs over. */
const RITMI_PAS_DIAMANTIT = 150;

/**
 * The drops the scene draws, from the places of all the reader's drops, oldest first.
 * Up to 44 (the last stone) every drop is drawn. After that a new one is drawn now and then, always for the place that is furthest behind its
 * real part, so the colours keep the reader's own balance. The list only ever grows at its end: ink that was seen is never taken away by new ink.
 * A place with a drop is always drawn.
 */
export function pikatESkenes(vendet: readonly Vendi[]): Vendi[] {
  const dalje: Vendi[] = [];
  const gjithsej = { koka: 0, zemra: 0, barku: 0, duart: 0 }, vizatuar = { koka: 0, zemra: 0, barku: 0, duart: 0 };
  const shto = (v: Vendi) => { dalje.push(v); vizatuar[v]++; };
  vendet.forEach((v, i) => {
    gjithsej[v]++;
    const n = i + 1;
    if (n <= PIKA_PER_DIAMANTIN) { shto(v); return; }
    if (dalje.length >= PIKAT_MAKS) return;
    if (vizatuar[v] === 0) { shto(v); return; }
    const sa = PIKA_PER_DIAMANTIN + Math.floor((PIKAT_MAKS - PIKA_PER_DIAMANTIN) * (1 - Math.exp(-(n - PIKA_PER_DIAMANTIN) / RITMI_PAS_DIAMANTIT)));
    if (dalje.length >= sa) return;
    const mungon = (x: Vendi) => (gjithsej[x] / n) * (dalje.length + 1) - vizatuar[x];
    shto(RENDI.reduce((a, b) => (mungon(b) > mungon(a) ? b : a)));
  });
  return dalje;
}

/** What stands under the water: nothing yet, the crystal, the coloured stone of the place that leads, or the diamond. */
export type Guri = { lloji: 'pa' } | { lloji: 'kristal' } | { lloji: 'ngjyre'; vendi: Vendi } | { lloji: 'diamant' };

/** The stone the scene shows for a list of drops: a twin of its own `earned`, read in order, so a step once reached is kept. A test runs both
 *  on the same lists (`__tests__/kontrata-boja.test.ts`): when the scene's rule changes, this one must change with it. */
export function guriNgaPikat(pikat: readonly Vendi[]): Guri {
  const n = { koka: 0, zemra: 0, barku: 0, duart: 0 };
  let shkalla = pikat.length >= PIKA_PER_KRISTALIN ? 1 : 0;
  let gur: Vendi | null = null;
  pikat.forEach((v, i) => {
    n[v]++;
    const sa = i + 1, rendi = [...RENDI].sort((a, b) => n[b] - n[a]), kryesuesi = rendi[0], iFundit = rendi[3];
    if (shkalla === 1 && sa >= PIKA_PER_NGJYREN && n[kryesuesi] / sa >= PJESA_E_KRYESUESIT) shkalla = 2;
    if (shkalla >= 2 && (gur === null || n[kryesuesi] > n[gur])) gur = kryesuesi;
    if (shkalla >= 1 && sa >= PIKA_PER_DIAMANTIN && n[iFundit] / sa >= PJESA_ME_E_VOGEL) shkalla = 3;
  });
  if (shkalla === 3) return { lloji: 'diamant' };
  if (shkalla === 2 && gur) return { lloji: 'ngjyre', vendi: gur };
  return shkalla >= 1 ? { lloji: 'kristal' } : { lloji: 'pa' };
}
