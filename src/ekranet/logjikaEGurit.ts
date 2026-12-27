// Pure logic of "Guri yt" on Sot (rules 104 and 140): no React, no I/O. Tested in __tests__/ekranet-guri.test.ts.
import { PIKA_PER_DIAMANTIN, PIKA_PER_KRISTALIN, PIKA_PER_NGJYREN, guriNgaPikat } from '../kontrata/boja';
import type { Vendi } from '../kontrata/mesazhet';
import { VENDET } from '../kontrata/ndihmese';
import { emriIVendit } from './logjikaEVendeve';

const GURI_I_VENDIT: Record<Vendi, string> = { koka: 'safir', zemra: 'rubin', barku: 'topaz', duart: 'smerald' };

/** "duhen edhe 10 pika", "duhet edhe 1 pikë". Only for the crystal: it alone comes with a number of drops, wherever they fall. */
const duhenEdhe = (k: number) => (k === 1 ? 'duhet edhe 1 pikë' : `duhen edhe ${k} pika`);

/** The fewest drops into `vendi` alone after which the scene shows the diamond, asked of the scene's own rule. Null when that place alone
 *  cannot bring it: every other drop makes the rest smaller, so a second place may fall behind first. */
export function pikaPerDiamantin(pikat: readonly Vendi[], vendi: Vendi): number | null {
  const eSjell = (k: number) => guriNgaPikat([...pikat, ...Array<Vendi>(k).fill(vendi)]).lloji === 'diamant';
  // A place that has nothing needs under 22 percent of what there is (0.18 / 0.82), so a quarter is room enough.
  let poshte = 1, lart = Math.ceil(pikat.length / 4) + 1;
  if (!eSjell(lart)) return null;
  // A diamond once earned stays, so halving finds the first count; counting one by one would freeze Sot after years of drops.
  while (poshte < lart) {
    const mes = Math.floor((poshte + lart) / 2);
    if (eSjell(mes)) lart = mes;
    else poshte = mes + 1;
  }
  return lart;
}

/** Phase 8, "Guri yt" on Sot: what stands under the figure's water, and what the next stone needs, counted from the reader's own drops.
 *  `pikat`: all of them, oldest first; null until the store has answered. */
export function rreshtiIGurit(pikat: readonly Vendi[] | null): { titulli: string; pershkrimi: string } | null {
  if (pikat === null) return null;
  const n = pikat.length;
  const guri = guriNgaPikat(pikat); // the scene shows the same one (rule 104)
  const sa = (v: Vendi) => pikat.filter((x) => x === v).length;
  const iFundit = () => VENDET.map((v) => v.vendi).reduce((a, b) => (sa(b) < sa(a) ? b : a));
  const EKUILIBRI = 'Diamanti vjen kur të katër vendet të jenë në ekuilibër';
  /** Under 44 drops no countdown: with all of them in one place the forty-fourth brings nothing, so it says what is needed and what there is.
   *  From 44 on: the number that is missing when one place can bring it, else only who lags most. */
  const diamanti = (): { fjalia: string; meNumer: boolean } => {
    if (n < PIKA_PER_DIAMANTIN) return { fjalia: `Diamanti kërkon të paktën ${PIKA_PER_DIAMANTIN} pika, afërsisht njësoj te katër vendet. Ke ${n}.`, meNumer: false };
    const v = iFundit();
    const k = pikaPerDiamantin(pikat, v);
    return k === null ? { fjalia: `${EKUILIBRI}.`, meNumer: false } : { fjalia: `Edhe ${k} ${k === 1 ? 'pikë' : 'pika'} te ${emriIVendit(v)} dhe vjen diamanti.`, meNumer: true };
  };
  switch (guri.lloji) {
    case 'pa':
      return { titulli: 'Guri yt: ende ujë', pershkrimi: n === 0
        ? `Çdo ide që kap dhe çdo veprim që kryen lë një pikë bojë. Kristali vjen me pikën e ${PIKA_PER_KRISTALIN}-të.`
        : `Ke ${n} ${n === 1 ? 'pikë' : 'pika'} bojë, një për çdo ide dhe për çdo veprim të kryer. Kristali vjen me pikën e ${PIKA_PER_KRISTALIN}-të: ${duhenEdhe(PIKA_PER_KRISTALIN - n)}.` };
    case 'kristal':
      return { titulli: 'Guri yt: ujë dhe kristal', pershkrimi: n < PIKA_PER_NGJYREN
        ? `Erdhi me pikën e ${PIKA_PER_KRISTALIN}-të. Guri merr ngjyrë pas ${PIKA_PER_NGJYREN} pikash, kur një vend kryeson. Ke ${n}.`
        : `Asnjë vend nuk kryeson ende. Kur njëri merr kryet, guri merr ngjyrën e tij. ${diamanti().fjalia}` };
    case 'ngjyre': {
      const d = diamanti();
      return { titulli: `Guri yt: ujë dhe ${GURI_I_VENDIT[guri.vendi]}`, pershkrimi: `${emriIVendit(guri.vendi)} ${guri.vendi === 'duart' ? 'kryesojnë' : 'kryeson'}. ${d.fjalia}${d.meNumer ? '' : ` Më pak bojë ka te ${emriIVendit(iFundit())}.`}` };
    }
    case 'diamant': return { titulli: 'Guri yt: ujë dhe diamant', pershkrimi: 'Të katër vendet arritën ekuilibrin.' };
  }
}
