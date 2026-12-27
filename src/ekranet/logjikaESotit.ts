// Pure logic of the day's review on Sot: the portion (rule 134) and "Zhbëj" (rule 135). No React, no I/O. Tested in __tests__/ekranet-porcioni.test.ts.
import type { IdePerRikujtim, RikujtimetESotme } from '../kontrata/depo';
import type { Kur } from '../kontrata/modeli';
import { bashkoPerZe, ditaVendore } from '../kontrata/ndihmese';
import { porcioniISotem, saPerSot, type Porcioni } from '../kontrata/porcioni';
import { PREKJA_MIN } from '../kontrata/tema';
import { dataShkurter, tekstiBoshIIdeve } from './logjika';
import { mesazhiIGabimit } from './logjikaEPlanit';

export const MJAFTON_PER_SOT = 'Mjafton për sot.';
export const TE_TJERAT_VIJNE = 'Të tjerat dalin vetë, në ditët në vazhdim.';
export const EDHE_PAK = 'Edhe pak';
export const E_MESOVE = 'E mësove. Fjalia mbetet te Thesari.';
/** The same where the title row has no room for more than two lines of it; a screen reader always says the whole. */
export const E_MESOVE_SHKURT = 'E mësove.';
export const ZHBEJ = 'Zhbëj';
/** Where the button stands, for someone who hears that it is there: it comes before the sentence, in the title row. */
export const KU_ESHTE_ZHBEJ = `${ZHBEJ}: butoni lart, te titulli.`;
export const PERGJIGJJA_U_ZHBE = 'Përgjigjja u zhbë.';
export const GABIM_ZHBERJA = 'Nuk u zhbë. Provo përsëri.';
/** How long "Zhbëj" stands; with a screen reader much longer, as the reader's own notices do (finding it and getting there takes a while). */
export const AFATI_ZHBERJES_MS = 5000;
export const AFATI_ZHBERJES_ME_ZE_MS = 45_000;

/** What an answer did, in the place of "it was saved": when the sentence comes back. The two buttons differ in this alone, so it is what has to
 *  be said. `radha`: the stored moment; null when the sentence is learnt. */
export function tekstiIKthimit(radha: Kur | null, tani: Date): string {
  if (radha === null) return E_MESOVE;
  const neser = ditaVendore(new Date(tani.getFullYear(), tani.getMonth(), tani.getDate() + 1, 12));
  return ditaVendore(radha) <= neser ? 'Kthehet nesër.' : `Kthehet më ${dataShkurter(radha)}.`;
}

/** After the thing on the page has changed (another sentence, "enough for today"), its buttons take no touch for this long: the second of two
 *  quick touches was meant for what stood there before. */
export const PRITJA_PAS_NDRYSHIMIT_MS = 450;
export function eshteHeret(ndryshoi: number, tani: number): boolean {
  return tani >= ndryshoi && tani - ndryshoi < PRITJA_PAS_NDRYSHIMIT_MS;
}

/** What a failed write says: the store's own sentence when it knows why (no room left), ours when all it says is to try again. */
export function arsyejaOse(e: unknown, rezerva: string): string {
  const m = mesazhiIGabimit(e, rezerva);
  return / Provo përsëri\.$/.test(m) ? rezerva : m;
}

/** How large the day's sentence stands: the largest of the three sizes at which it takes about the same room as a short one, so that the two
 *  answers stay in sight under it on a small phone and with larger text too. `gjeresia`: the width of a line. */
export type MadhesiaEFjalise = 'madhe' | 'mesme' | 'leximi';
export const MADHESITE_E_FJALISE: Record<MadhesiaEFjalise, { fontSize: number; lineHeight: number }> = {
  madhe: { fontSize: 26, lineHeight: 37 }, mesme: { fontSize: 22, lineHeight: 32 }, leximi: { fontSize: 19, lineHeight: 28 },
};
/** The room a letter takes, as a part of its size (Literata, measured over Albanian sentences, with what is lost at the end of each line). */
const GJERESIA_E_SHKRONJES = 0.53;
/** Four large lines, or five of the middle size. */
const LARTESIA_E_FJALISE = 160;
export function madhesiaEFjalise(shkronja: number, gjeresia: number, shkalla: number): MadhesiaEFjalise {
  const nxihet = (m: MadhesiaEFjalise) => {
    const { fontSize, lineHeight } = MADHESITE_E_FJALISE[m];
    return Math.ceil((shkronja * fontSize * shkalla * GJERESIA_E_SHKRONJES) / Math.max(1, gjeresia)) * lineHeight * shkalla <= LARTESIA_E_FJALISE;
  };
  return nxihet('madhe') ? 'madhe' : nxihet('mesme') ? 'mesme' : 'leximi';
}

/** The title row of the idea's place, whose height is the same before an answer, while "Zhbëj" stands in it and after: its room is there from the
 *  first paint, and never more than the title and two small lines take. `poshte`: what an answer did does not fit beside the title, so it takes
 *  the place of "2 nga 5" under it for as long as it stands. `gjeresia`: of the whole row. */
export function rreshtiITitullit(gjeresia: number, shkalla: number): { poshte: boolean; lartesia: number; eMesove: string } {
  const { titulli, rreshti, zhbej } = MASAT_E_TITULLIT;
  const pas = (gjeresia > 0 ? gjeresia : 360) /* not measured yet */ - (zhbej.shkronjat * shkalla + zhbej.anet); // what the button leaves
  const rreshta = (vendi: number) => vendi <= 0 ? Infinity : Math.ceil((E_MESOVE.length * 7.3 * shkalla) / vendi); // small text: 14, half of it wide
  const anash = rreshta(pas - titulli.gjeresia * shkalla - 12);
  if (anash <= 3) return { poshte: false, lartesia: Math.ceil(Math.max(PREKJA_MIN, (titulli.lartesia + rreshti) * shkalla, anash * rreshti * shkalla)), eMesove: E_MESOVE };
  return { poshte: true, lartesia: Math.ceil(titulli.lartesia * shkalla + Math.max(PREKJA_MIN, 2 * rreshti * shkalla)), eMesove: rreshta(pas) <= 2 ? E_MESOVE : E_MESOVE_SHKURT };
}
/** Measured at the normal text size: "Ideja e ditës", a small line, and "Zhbëj" with what stands around its letters (the sides, the gap before it). */
const MASAT_E_TITULLIT = { titulli: { gjeresia: 99, lartesia: 24 }, rreshti: 20, zhbej: { shkronjat: 43, anet: 34 } } as const;

/** What the idea's place on Sot shows: a sentence to answer, "enough for today" (more are due, the portion is done), or nothing due. */
export type DitaEIdese = { lloji: 'ide'; ide: IdePerRikujtim; numri: string | null } | { lloji: 'mjafton' } | { lloji: 'bosh' };

export function ditaEIdese(r: RikujtimetESotme, p: Porcioni | null, tani: Date): DitaEIdese {
  if (r.sot.length === 0) return { lloji: 'bosh' };
  const pret = saPerSot(r.sot.length, p, tani);
  if (pret === 0) return { lloji: 'mjafton' };
  // "2 nga 5" counts the portion, never the pile behind it.
  const { bere } = porcioniISotem(p, tani);
  return { lloji: 'ide', ide: r.sot[0], numri: bere + pret > 1 ? `${bere + 1} nga ${bere + pret}` : null };
}

/** Said aloud when another sentence (or none) stands where the answered one was. */
export function njoftimiIDites(r: RikujtimetESotme, p: Porcioni | null, tani: Date): string {
  const d = ditaEIdese(r, p, tani);
  if (d.lloji === 'bosh') return tekstiBoshIIdeve(r);
  if (d.lloji === 'mjafton') return `${MJAFTON_PER_SOT} ${TE_TJERAT_VIJNE}`;
  return bashkoPerZe(`Ideja tjetër${d.numri === null ? '' : `, ${d.numri}`}`, d.ide.ide.teksti, d.ide.ide.shenimi && `Shënimi yt: ${d.ide.ide.shenimi}`);
}

/** The list after an answer is undone: the idea stands first again. */
export function listaPasZhberjes(r: RikujtimetESotme, i: IdePerRikujtim): RikujtimetESotme {
  return { sot: [i, ...r.sot.filter((x) => x.ide.id !== i.ide.id)], tjetra: r.tjetra, kaIde: true };
}
