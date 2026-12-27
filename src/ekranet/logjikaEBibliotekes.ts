// Pure logic of the shelf: the book in hand, what each bottle says, and a book without its file (phase 7).
import { eshtePaSkedar } from '../kontrata/kopja';
import { GabimDepoje, type LiberNeRaft } from '../kontrata/depo';
import { eshtePaVend, mesazhiPaVend } from '../kontrata/gabimet';
import type { Id, Liber } from '../kontrata/modeli';
import type { Vendi } from '../kontrata/mesazhet';
import { GABIM_JO_LIBER, GABIM_SHUME_I_MADH } from '../kontrata/ndihmese';
import { gjendjaELibrit } from '../kontrata/plani';
import { MESAZHET, perqindjaPerKarten } from './logjika';
import { sugjeroMbarimin } from './logjikaEPlanit';
import { emriIVendit } from './logjikaEVendeve';

export const PA_SKEDAR = 'Pa skedar';

/** "Shkarko përsëri" is offered only for a free book (it has a `burimi`) that has no file. */
export function mundetTeShkarkohetPerseri(l: Liber): boolean {
  return eshtePaSkedar(l) && typeof l.burimi === 'string' && l.burimi !== '';
}

/** What a tap on the bottle does: a book without a file opens the actions sheet, never the reader. */
export function prekjaELibrit(l: Liber): 'lexo' | 'veprime' {
  return eshtePaSkedar(l) ? 'veprime' : 'lexo';
}

export function etiketaEPaSkedar(titulli: string, boja: string | null = null): string {
  return `${[`«${titulli}»`, 'pa skedar', boja].filter(Boolean).join(', ')}. Prek për të shtuar skedarin.`;
}

/** What the colour of the ink says, in words (rules 62 and 116): the place with the most ideas from this book, `null` for a book without any,
 *  `undefined` when the ideas could not be read (then nothing is said). The words name the colour and never claim a count: two places may be
 *  equal; nor do they speak of grey ink: a book not started has none in its bottle. */
export type VendiILibrit = Vendi | null | undefined;
export function fjaliaEBojes(vendi: VendiILibrit): string | null {
  if (vendi === undefined) return null;
  return vendi === null ? 'Ende pa ide nga ky libër.' : `Ngjyra: ${emriIVendit(vendi)}, nga idetë e këtij libri.`;
}

/** Said aloud when it worked (rule 84); a failure is said by the message that shows it. */
export function njoftimIShkarkimitPerseri(titulli: string): string { return `«${titulli}» u shkarkua dhe është gati.`; }
export function njoftimIZgjedhjesSeSkedarit(titulli: string): string { return `Skedari u shtua te «${titulli}».`; }
export function njoftimIEmrit(titulli: string): string { return `Titulli u ruajt: «${titulli}».`; }
export function njoftimIHeqjesNgaRafti(titulli: string): string { return `«${titulli}» u hoq nga rafti.`; }

/** The book in hand: the first of the list (newest reading first) that has been started, is not finished and can be opened. Its index, or
 *  null when there is none. */
export function libriNeDore(libra: readonly LiberNeRaft[]): number | null {
  const i = libra.findIndex((x) => x.pozicioni !== null && x.liber.mbaruar === null && !eshtePaSkedar(x.liber));
  return i < 0 ? null : i;
}

/** The line under a bottle. A finished book says so instead of a percent; one without its file says that first, because it cannot be opened. */
export function gjendjaNeRaft(x: LiberNeRaft): { tekst: string; lexuar: boolean } {
  if (eshtePaSkedar(x.liber)) return { tekst: PA_SKEDAR, lexuar: false };
  if (x.liber.mbaruar !== null) return { tekst: 'I lexuar', lexuar: true };
  return { tekst: x.pozicioni === null ? 'Pa nisur' : perqindjaPerKarten(x.pozicioni), lexuar: false };
}

/** What the screen reader hears on a bottle: also the author, which tells two books of the same name apart. */
export function etiketaNeRaft(x: LiberNeRaft, vendi?: VendiILibrit): string {
  const boja = vendi === undefined ? null : vendi === null ? 'ende pa ide' : `ngjyra: ${emriIVendit(vendi)}`;
  if (eshtePaSkedar(x.liber)) return etiketaEPaSkedar(x.liber.titulli, boja);
  return [`Hap «${x.liber.titulli}»`, x.liber.autori?.trim(), gjendjaNeRaft(x).tekst.toLowerCase(), boja].filter(Boolean).join(', ');
}

export function sasiaELibrave(n: number): string { return n === 1 ? '1 libër' : `${n} libra`; }
/** Beside "Rafti" when the book in hand stands above it: the bottles under the heading are the others (the figure counts them all). */
export function sasiaETeTjereve(n: number): string { return n === 1 ? '1 tjetër' : `${n} të tjerë`; }

// ---- "I finished it": said by the reader alone (rule 38), wherever the book is, also outside the plan

export const E_MBAROVA = 'E mbarova';
export const NUK_E_KAM_MBARUAR = 'Nuk e kam mbaruar';
/** The card of the book in hand offers it from 95%, as the plan does. */
export function eshteNeFund(x: LiberNeRaft): boolean { return sugjeroMbarimin(gjendjaELibrit(x.liber, x.pozicioni)); }

// ---- The + button (rules 142 and 207): one file or many, each through the same door as a file from another app

/** What did not work, in one sentence for the reader; the raw detail goes to the console only (lesson 15). A full phone is said as such, also
 *  when the phone's own file list could not make its copy. */
export function arsyejaE(e: unknown): string | null {
  if (e instanceof GabimDepoje) { console.warn(e.mesazhi, e.detaji); return e.mesazhi; }
  console.warn('skedari nuk u shtua', e);
  return eshtePaVend(e, 0, null) ? mesazhiPaVend(0, null) : null;
}

export interface PerfundimiIShtimit {
  /** Titles: new on the shelf; books that were waiting for this file; books that were there already. */ rinj: string[]; lidhur: string[]; ishin: string[];
  /** The files that did not come, by their own names, and why, when the app can say it. */ deshtuan: { emri: string; arsyeja: string | null }[];
  /** The last book that came or was found. */ liber: Liber | null;
}
export const asgjeNukHyri = (r: PerfundimiIShtimit): boolean => r.liber === null;

/** One file after the other; one that fails does not stop the rest. `paSkedar`: the books that have no file now, because the store says only
 *  whether a book is new. */
export async function shtoNjeNgaNje<T extends { name: string }>(skedaret: readonly T[], paSkedar: ReadonlySet<Id>, veprimet: {
  /** Before each: which one it is. */ hapi: (i: number) => void; prano: (s: T) => Promise<{ liber: Liber; iRi: boolean }>;
}): Promise<PerfundimiIShtimit> {
  const r: PerfundimiIShtimit = { rinj: [], lidhur: [], ishin: [], deshtuan: [], liber: null };
  const presin = new Set(paSkedar);
  for (let i = 0; i < skedaret.length; i++) {
    veprimet.hapi(i + 1);
    try {
      const { liber, iRi } = await veprimet.prano(skedaret[i]);
      (iRi ? r.rinj : presin.delete(liber.id) ? r.lidhur : r.ishin).push(liber.titulli);
      r.liber = liber;
    } catch (e) { r.deshtuan.push({ emri: skedaret[i].name, arsyeja: arsyejaE(e) }); }
  }
  return r;
}

/** "Po shtohet libri…", or which of the many it is. */
export function hapiIShtimit(i: number, n: number): string { return n === 1 ? MESAZHET.shtimiNeRrjedhe : `Po shtohet skedari ${i} nga ${n}…`; }

const EMRA_MAKS = 5;
function renditja(emrat: readonly string[]): string {
  const te = emrat.slice(0, EMRA_MAKS).map((e) => `«${e}»`), mbetur = emrat.length - te.length;
  if (mbetur > 0) return `${te.join(', ')} dhe ${mbetur === 1 ? 'një tjetër' : `${mbetur} të tjerë`}`;
  return te.length < 2 ? te.join('') : `${te.slice(0, -1).join(', ')} dhe ${te[te.length - 1]}`;
}
/** The reasons that speak of "this file", for more than one of them. */
const PER_SHUME: Readonly<Record<string, string>> = { [GABIM_JO_LIBER]: 'nuk janë PDF ose EPUB.', [GABIM_SHUME_I_MADH]: 'janë shumë të mëdhenj për tani (kufiri është 40 MB).' };

/** "Nuk u shtua «a.docx»: ky skedar nuk është PDF ose EPUB." The names are the ones the reader chose; files with one reason stand together. */
export function fjaliaEDeshtimeve(deshtuan: PerfundimiIShtimit['deshtuan']): string {
  const grupet = new Map<string, { arsyeja: string | null; emrat: string[] }>();
  for (const { emri, arsyeja: a } of deshtuan) {
    const arsyeja = a === MESAZHET.gabimShtimi ? null : a; // it says only what the sentence says by itself
    const celesi = (arsyeja ?? '').replace(/\d+/g, '#'); // "Liro rreth 30 MB" and "rreth 40 MB" are one reason
    const g = grupet.get(celesi);
    if (g) { g.emrat.push(emri); g.arsyeja = arsyeja; } else grupet.set(celesi, { arsyeja, emrat: [emri] });
  }
  return [...grupet.values()].map(({ arsyeja, emrat }) => {
    const kush = `${emrat.length === 1 ? 'Nuk u shtua' : 'Nuk u shtuan'} ${renditja(emrat)}`;
    if (arsyeja === null) return `${kush}. Provo përsëri.`;
    const pse = (emrat.length > 1 && PER_SHUME[arsyeja]) || arsyeja;
    return `${kush}: ${pse.charAt(0).toLowerCase()}${pse.slice(1)}`;
  }).join(' ');
}

/** What the + button did, in one line. For one file: "«X» u shtua në raft.", "Skedari u shtua te «X»." or "«X» është tashmë në raft." */
export function fjaliaEShtimit(r: PerfundimiIShtimit): string {
  const nje = (t: readonly string[], fjalia: (titulli: string) => string, shume: string) => (t.length === 0 ? '' : t.length === 1 ? fjalia(t[0]) : `${t.length} libra ${shume}`);
  return [
    nje(r.rinj, (t) => `«${t}» u shtua në raft.`, 'u shtuan në raft.'),
    nje(r.lidhur, njoftimIZgjedhjesSeSkedarit, 'morën skedarin e tyre.'),
    nje(r.ishin, (t) => `«${t}» është tashmë në raft.`, 'ishin tashmë në raft.'),
    fjaliaEDeshtimeve(r.deshtuan),
  ].filter(Boolean).join(' ');
}
