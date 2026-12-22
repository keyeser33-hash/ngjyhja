// Pure logic of the settings screen and the first steps (phase 7): no React, no I/O. Tested in __tests__/ekranet-cilesimet.test.ts and ekranet-hapat.test.ts.
import { oraSiTekst, type GjendjaEKujteses, type OraEKujteses, type Preferencat } from '../kontrata/aplikacioni';
import { PIKA_PER_DIAMANTIN, PIKA_PER_KRISTALIN, PIKA_PER_NGJYREN, guriNgaPikat, pikatESkenes } from '../kontrata/boja';
import type { PermbledhjaERikthimit } from '../kontrata/kopja';
import type { Vendi } from '../kontrata/mesazhet';
import type { Kur } from '../kontrata/modeli';
import { VENDET } from '../kontrata/ndihmese';
import { dataShkurter } from './logjika';
import { emriIVendit } from './logjikaEVendeve';

/** "1 libër" / "3 libra". Albanian nouns differ only for one; the count is whole. */
export function numriMeEmrin(n: number, njejes: string, shumes: string): string {
  return `${n} ${n === 1 ? njejes : shumes}`;
}

/** The counts of a restore, in the order the design lists them; zero counts are left out. */
export function pjeset(p: PermbledhjaERikthimit): string[] {
  const te: [number, string, string][] = [
    [p.libra, 'libër', 'libra'],
    [p.idete, 'ide', 'ide'],
    [p.planet, 'veprim', 'veprime'],
    [p.seancat, 'seancë', 'seanca'],
    [p.vazot, 'vend në plan', 'vende në plan'],
  ];
  return te.filter(([n]) => n > 0).map(([n, nj, sh]) => numriMeEmrin(n, nj, sh));
}

export const ASGJE_E_RE = 'Asgjë e re: gjithçka ishte tashmë në telefon.';

/** The lines shown after a restore: what was added (or that nothing was), where to put the file of books that came back without one,
 *  pots left out because the book already has a place (not damage), and damaged rows left out. */
export function rreshtatERikthimit(p: PermbledhjaERikthimit): string[] {
  const lista = pjeset(p);
  const sasia = p.libra + p.idete + p.planet + p.seancat + p.vazot;
  const rreshtat: string[] = [lista.length === 0 ? ASGJE_E_RE : `${sasia === 1 ? 'U shtua' : 'U shtuan'} ${lista.join(', ')}.`];
  if (p.libraPaSkedar > 0) {
    rreshtat.push(p.libraPaSkedar === 1
      ? '1 libër është pa skedar: hapi te Biblioteka për ta shtuar.'
      : `${p.libraPaSkedar} libra janë pa skedar: hapi te Biblioteka për t'i shtuar.`);
  }
  if (p.vazotMeVend > 0) {
    rreshtat.push(p.vazotMeVend === 1
      ? '1 libër e kishte tashmë vendin në plan; u la ashtu.'
      : `${p.vazotMeVend} libra e kishin tashmë vendin në plan; u lanë ashtu.`);
  }
  if (p.teAnashkaluara > 0) {
    rreshtat.push(p.teAnashkaluara === 1 ? '1 rresht i dëmtuar u la jashtë.' : `${p.teAnashkaluara} rreshta të dëmtuar u lanë jashtë.`);
  }
  return rreshtat;
}

/** "Kopja e fundit: 6 dhj" or "Ende pa kopje". */
export function tekstiIKopjesSeFundit(kur: Kur | null): string {
  if (!kur) return 'Ende pa kopje';
  const d = dataShkurter(kur);
  return d === '' ? 'Ende pa kopje' : `Kopja e fundit: ${d}`;
}

/** "Çdo ditë në 20:00. Kur e ke arritur qëllimin e ditës, s'të kujton." */
export function fjaliaEKujteses(ora: OraEKujteses): string {
  return `Çdo ditë në ${oraSiTekst(ora)}. Kur e ke arritur qëllimin e ditës, s'të kujton.`;
}

export const PA_LEJE_TITULLI = 'Njoftimet janë të fikura për Ngjyhjen';
export const PA_LEJE_BUTONI = 'Hap cilësimet e telefonit';
export const KUJTESA_VETEM_NE_TELEFON = 'Kujtesa punon vetëm në telefon.';
export const KUJTESA_GABIM = 'Kujtesa nuk u vendos. Provo përsëri.';
/** First steps: a refusal costs nothing, the switch is in Cilësimet. */
export const LEJA_E_REFUZUAR = 'Pa problem. Mund ta ndezësh më vonë te Cilësimet.';
/** Cilësimet: the person is already there, so the way out is the phone's settings. */
export const LEJA_E_REFUZUAR_NE_CILESIME = "Njoftimet nuk u lejuan. Mund t'i lejosh te cilësimet e telefonit.";
export const MESAZHI_I_FSHEHTE_KOPJES = 'Ky skedar nuk është kopje e Ngjyhjes.';
export const PYETJA_E_KOPJES = 'A u ruajt kopja?';

export type VendiIKerkeses = 'hapat' | 'cilesimet';

/** What the switch does after the user turned it on and the phone answered: only `ok` leaves it on; anything else says so plainly. */
export function pasKerkeses(g: GjendjaEKujteses, ku: VendiIKerkeses = 'cilesimet'): { ndezur: boolean; mesazhi: string | null } {
  switch (g) {
    case 'ok': return { ndezur: true, mesazhi: null };
    case 'pa-leje': return { ndezur: false, mesazhi: ku === 'hapat' ? LEJA_E_REFUZUAR : LEJA_E_REFUZUAR_NE_CILESIME };
    case 'pa-mbeshtetje': return { ndezur: false, mesazhi: KUJTESA_VETEM_NE_TELEFON };
    default: return { ndezur: false, mesazhi: KUJTESA_GABIM }; // 'gabim', and 'pa-pyetur' (the question should have been answered)
  }
}

/** What the reminder section shows for each state of the phone (null: not answered yet).
 *  `rreshti`: the switch row; `kutiaPaLeje`: the warning box with the button to the phone's settings; `mesazhi`: a line under the row. */
export interface ShfaqjaEKujteses { rreshti: boolean; kutiaPaLeje: boolean; mesazhi: string | null; }
export function shfaqjaEKujteses(g: GjendjaEKujteses | null): ShfaqjaEKujteses {
  switch (g) {
    case 'pa-mbeshtetje': return { rreshti: false, kutiaPaLeje: false, mesazhi: KUJTESA_VETEM_NE_TELEFON };
    case 'pa-leje': return { rreshti: true, kutiaPaLeje: true, mesazhi: null };
    case 'gabim': return { rreshti: true, kutiaPaLeje: false, mesazhi: KUJTESA_GABIM };
    default: return { rreshti: true, kutiaPaLeje: false, mesazhi: null }; // 'ok', 'pa-pyetur' (the switch asks), null
  }
}
/** The switch is shown on only when it is stored on and the phone allows it (or has not been asked yet: then it is off, and turning it on asks). */
export function ndezurNeFakt(ruajtur: boolean, g: GjendjaEKujteses | null): boolean {
  return ruajtur && g !== 'pa-leje' && g !== 'pa-mbeshtetje' && g !== 'pa-pyetur';
}

/** Where a backup that was handed to the share sheet is recorded: the browser download counts at once, a phone asks first
 *  (the sheet resolves the same way whether the file was sent or the sheet dismissed). */
export function kopjaDuhetPyetur(platforma: string): boolean {
  return platforma !== 'web';
}

/** Phase 8, the "Figura" section: two switches. The words are the design's. */
export type FushaEFigures = 'tingulli' | 'dridhjet';
export interface RreshtiIFigures { fusha: FushaEFigures; etiketa: string; shpjegimi: string; ndezur: boolean }
export const TITULLI_I_FIGURES = 'Figura';
export function rreshtatEFigures(prefs: Pick<Preferencat, 'tingulli' | 'dridhjet'>): RreshtiIFigures[] {
  return [
    { fusha: 'tingulli', etiketa: 'Tingulli i figurës', ndezur: prefs.tingulli === true,
      shpjegimi: 'Një tingull i lehtë kur hapet figura dhe kur mbaron një libër. Nëse nuk dëgjohet, prek figurën.' },
    { fusha: 'dridhjet', etiketa: 'Dridhjet e lehta', ndezur: prefs.dridhjet === true,
      shpjegimi: 'Kur kap një fjali dhe kur mbaron një libër.' },
  ];
}
/** The preference change a switch makes. */
export function ndryshimiIFigures(fusha: FushaEFigures, v: boolean): Partial<Preferencat> {
  return fusha === 'tingulli' ? { tingulli: v } : { dridhjet: v };
}

const GURI_I_VENDIT: Record<Vendi, string> = { koka: 'safir', zemra: 'rubin', barku: 'topaz', duart: 'smerald' };

/** Phase 8, "Guri yt" on Sot: what stands under the figure's water, and what the next stone needs, counted from the reader's own drops (rule 104).
 *  `pikat`: all of them, oldest first; null until the store has answered. */
export function rreshtiIGurit(pikat: readonly Vendi[] | null): { titulli: string; pershkrimi: string } | null {
  if (pikat === null) return null;
  const n = pikat.length;
  const teVizatuar = pikatESkenes(pikat);
  const guri = guriNgaPikat(teVizatuar);
  const diamanti = `Diamanti vjen kur të katër vendet të jenë në ekuilibër${n < PIKA_PER_DIAMANTIN ? `, pas ${PIKA_PER_DIAMANTIN} pikave: edhe ${PIKA_PER_DIAMANTIN - n}` : ''}.`;
  switch (guri.lloji) {
    case 'pa':
      return { titulli: 'Guri yt: ende ujë', pershkrimi: n === 0
        ? `Çdo ide që kap dhe çdo veprim që kryen lë një pikë bojë. Kristali vjen me pikën e ${PIKA_PER_KRISTALIN}-të.`
        : `Ke ${n} ${n === 1 ? 'pikë' : 'pika'} bojë, një për çdo ide dhe për çdo veprim të kryer. Kristali vjen me pikën e ${PIKA_PER_KRISTALIN}-të: edhe ${PIKA_PER_KRISTALIN - n}.` };
    case 'kristal':
      return { titulli: 'Guri yt: ujë dhe kristal', pershkrimi: n < PIKA_PER_NGJYREN
        ? `Erdhi me pikën e ${PIKA_PER_KRISTALIN}-të. Pas ${PIKA_PER_NGJYREN} pikave guri merr ngjyrën e vendit që kryeson: edhe ${PIKA_PER_NGJYREN - n}.`
        : `Asnjë vend nuk kryeson ende. Kur njëri merr kryet, guri merr ngjyrën e tij. ${diamanti}` };
    case 'ngjyre': {
      const sa = (v: Vendi) => teVizatuar.filter((x) => x === v).length;
      const iFundit = VENDET.map((v) => v.vendi).reduce((a, b) => (sa(b) < sa(a) ? b : a));
      return { titulli: `Guri yt: ujë dhe ${GURI_I_VENDIT[guri.vendi]}`, pershkrimi: `${emriIVendit(guri.vendi)} ${guri.vendi === 'duart' ? 'kryesojnë' : 'kryeson'}. ${diamanti} Më pak bojë ka te ${emriIVendit(iFundit)}.` };
    }
    case 'diamant': return { titulli: 'Guri yt: ujë dhe diamant', pershkrimi: 'Të katër vendet janë në ekuilibër.' };
  }
}
