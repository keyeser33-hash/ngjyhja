// Contract: the ink, counted the way the reader counts it. Owner: orchestrator. One idea is one drop and one done action is one drop, in the
// order they came. The scene draws its ink and earns its stone from a list of drops (its rule `earned`), so the app gives it the reader's own
// drops: the crystal the scene promises "after 17 ideas" really comes with the seventeenth (rule 104).
import type { Vendi } from './mesazhet';
import type { Kur } from './modeli';

/** One drop: when it came, where it lives and what it came from. */
export interface Pike { kur: Kur; vendi: Vendi; lloji: 'ide' | 'veprim'; }

const RENDI: readonly Vendi[] = ['koka', 'zemra', 'barku', 'duart']; // the scene's own order (K, Z, B, D): a tie goes to the first
type Numrat = Record<Vendi, number>;
const zero = (): Numrat => ({ koka: 0, zemra: 0, barku: 0, duart: 0 });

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

/** What stands under the water: nothing yet, the crystal, the coloured stone of the place that leads, or the diamond. */
export type Guri = { lloji: 'pa' } | { lloji: 'kristal' } | { lloji: 'ngjyre'; vendi: Vendi } | { lloji: 'diamant' };

/** The scene's rule, one drop at a time: a step once reached is kept, and the colour goes to whoever takes the lead. */
interface Numeruesi { n: Numrat; sa: number; shkalla: 0 | 1 | 2 | 3; gur: Vendi | null; }
const nga0 = (): Numeruesi => ({ n: zero(), sa: 0, shkalla: 0, gur: null });
function me(x: Numeruesi, v: Vendi): Numeruesi {
  const n = { ...x.n, [v]: x.n[v] + 1 }, sa = x.sa + 1;
  const kryesuesi = RENDI.reduce((a, b) => (n[b] > n[a] ? b : a)), pak = Math.min(n.koka, n.zemra, n.barku, n.duart);
  let { shkalla, gur } = x;
  if (shkalla === 0 && sa >= PIKA_PER_KRISTALIN) shkalla = 1;
  if (shkalla === 1 && sa >= PIKA_PER_NGJYREN && n[kryesuesi] / sa >= PJESA_E_KRYESUESIT) shkalla = 2;
  if (shkalla >= 2 && (gur === null || n[kryesuesi] > n[gur])) gur = kryesuesi;
  if (shkalla >= 1 && sa >= PIKA_PER_DIAMANTIN && pak / sa >= PJESA_ME_E_VOGEL) shkalla = 3;
  return { n, sa, shkalla, gur };
}
function guriI(x: Numeruesi): Guri {
  if (x.shkalla === 3) return { lloji: 'diamant' };
  if (x.shkalla === 2 && x.gur) return { lloji: 'ngjyre', vendi: x.gur };
  return { lloji: x.shkalla >= 1 ? 'kristal' : 'pa' };
}
const iNjejti = (a: Numeruesi, b: Numeruesi) => a.shkalla === b.shkalla && (a.shkalla !== 2 || a.gur === b.gur);

/** The stone the scene shows for a list of drops: a twin of its own `earned`. A test runs both on the same lists
 *  (`__tests__/kontrata-boja.test.ts`): when the scene's rule changes, this one must change with it. */
export function guriNgaPikat(pikat: readonly Vendi[]): Guri { return guriI(pikat.reduce(me, nga0())); }

/** `m` drops in the reader's own proportions, in an order from which the scene earns the same stone the reader has (`x`). */
function rindertuar(x: Numeruesi, m: number): Vendi[] {
  const pjesa = (v: Vendi) => (x.n[v] / x.sa) * m;
  const kreu = x.gur ?? RENDI.reduce((a, b) => (x.n[b] > x.n[a] ? b : a));
  const sipas = [...RENDI].sort((a, b) => (a === kreu ? -1 : b === kreu ? 1 : x.n[b] - x.n[a])); // the leader first, the one furthest behind last
  const sa = zero();
  for (const v of RENDI) sa[v] = Math.max(x.n[v] > 0 ? 1 : 0, Math.floor(pjesa(v)));
  const shuma = () => RENDI.reduce((s, v) => s + sa[v], 0);
  while (shuma() < m) { const v = sipas.reduce((a, b) => (pjesa(b) - sa[b] > pjesa(a) - sa[a] ? b : a)); sa[v]++; }
  while (shuma() > m) { const v = [...sipas].reverse().reduce((a, b) => (sa[b] > sa[a] ? b : a)); sa[v]--; }
  const fundit = sipas[3];
  if (x.shkalla === 3) {
    const duhen = Math.ceil(PJESA_ME_E_VOGEL * m); // the diamond: nobody lags
    for (const v of RENDI) while (sa[v] < duhen) { sa[sipas.reduce((a, b) => (sa[b] > sa[a] ? b : a))]--; sa[v]++; }
  } else if (sa[fundit] / m >= PJESA_ME_E_VOGEL) { sa[fundit]--; sa[kreu]++; } // not yet, and rounding must not say so
  return sipas.flatMap((v) => Array<Vendi>(sa[v]).fill(v));
}

/**
 * The drops the scene draws, from the places of all the reader's drops, oldest first, and which of the reader's drops are among them.
 * Up to 44 (the last stone) every drop is drawn. After that there is room for sixteen more, which fills slowly: a drop that comes stays in the
 * body when there is room and its place holds less than its real part, or none yet. The stone is always the one the reader's real drops earn.
 * New ink never takes away ink that was seen, with one exception: when the scene would show another stone than the reader has earned (or a
 * place got its first drop and the body is full), the whole body is drawn again in the reader's own proportions, and no single drop is theirs.
 */
export function bojaESkenes(vendet: readonly Vendi[]): { pikat: Vendi[]; mbetet: boolean[] } {
  let pikat: Vendi[] = [], real = nga0(), skena = nga0();
  const mbetet: boolean[] = [];
  for (const v of vendet) {
    real = me(real, v);
    const n = real.sa, mePiken = me(skena, v), gjatesia = pikat.length;
    const vend = n <= PIKA_PER_DIAMANTIN ? PIKAT_MAKS
      : PIKA_PER_DIAMANTIN + Math.floor((PIKAT_MAKS - PIKA_PER_DIAMANTIN) * (1 - Math.exp(-(n - PIKA_PER_DIAMANTIN) / RITMI_PAS_DIAMANTIT)));
    const ePara = skena.n[v] === 0 && gjatesia < PIKAT_MAKS;
    const hyn = ePara || (gjatesia < vend && (n <= PIKA_PER_DIAMANTIN || (real.n[v] / n) * (gjatesia + 1) > skena.n[v]));
    const shtohet = hyn && (iNjejti(mePiken, real) || !iNjejti(skena, real));
    if (shtohet) { pikat.push(v); skena = mePiken; }
    mbetet.push(shtohet);
    if (!iNjejti(skena, real) || skena.n[v] === 0) {
      pikat = rindertuar(real, pikat.length);
      skena = pikat.reduce(me, nga0());
      mbetet.fill(false);
    }
  }
  return { pikat, mbetet };
}
export function pikatESkenes(vendet: readonly Vendi[]): Vendi[] { return bojaESkenes(vendet).pikat; }
