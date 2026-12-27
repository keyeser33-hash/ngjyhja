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

/** The book in hand: of those that have been started, are not finished and can be opened, the one read last. Not the first of the list: that is also
 *  ordered by the day a book was added. A time more than a day ahead was written by a wrong clock and counts only when there is no other. Its
 *  index, or null when there is none. */
export function libriNeDore(libra: readonly LiberNeRaft[], tani: number = Date.now()): number | null {
  const kufiri = new Date(tani + 86_400_000).toISOString();
  let i: number | null = null, eFundit = '';
  libra.forEach((x, k) => {
    if (x.pozicioni === null || x.liber.mbaruar !== null || eshtePaSkedar(x.liber)) return;
    const kur = x.pozicioni.ndryshuar <= kufiri ? x.pozicioni.ndryshuar : '';
    if (i === null || kur > eFundit) { i = k; eFundit = kur; }
  });
  return i;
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
/** After "E mbarova", or when the line over the shelf goes, the page takes no touch for this long: another book stands in the same place, and the
 *  second of two quick touches was meant for what stood there before. The same wait as on Sot. */
export const PRITJA_PAS_NDRYSHIMIT_MS = 450;

// ---- The + button (rules 142 and 207): one file or many, each through the same door as a file from another app

/** What did not work, in one sentence for the reader; the raw detail goes to the console only (lesson 15). A full phone is said as such, also
 *  when the phone's own file list could not make its copy. */
export function arsyejaE(e: unknown): string | null {
  if (e instanceof GabimDepoje) { console.warn(e.mesazhi, e.detaji); return e.mesazhi; }
  console.warn('skedari nuk u shtua', e);
  return eshtePaVend(e, 0, null) ? mesazhiPaVend(0, null) : null;
}

/** The store could not read the file at all: what keeps it (another app, Drive without network) did not give it. */
export const GABIM_LEXIMI = 'Ky skedar nuk mund të hapet.';
/** The same with what still works, for a file that was chosen in the phone's list. */
export function meRrugedalje(arsyeja: string | null): string | null { return arsyeja === GABIM_LEXIMI ? `${arsyeja} Ruaje në telefon, pastaj provo përsëri.` : arsyeja; }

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

/** The line stands over the shelf, so it stays short whatever was chosen: two names, and of a long one the start and the end (which says what kind
 *  of file it is). */
const EMRA_MAKS = 2, SHKRONJAT_E_EMRIT = 30, FUNDI_I_EMRIT = 10;
export function emriShkurt(emri: string): string {
  const x = [...emri.normalize('NFC')];
  return x.length <= SHKRONJAT_E_EMRIT ? x.join('') : `${x.slice(0, SHKRONJAT_E_EMRIT - FUNDI_I_EMRIT - 1).join('').trimEnd()}…${x.slice(-FUNDI_I_EMRIT).join('').trimStart()}`;
}
function renditja(emrat: readonly string[]): string {
  const te = emrat.slice(0, EMRA_MAKS).map((e) => `«${emriShkurt(e)}»`), mbetur = emrat.length - te.length;
  return mbetur === 0 ? te.join(' dhe ') : `${te.join(', ')} dhe ${mbetur === 1 ? 'një tjetër' : `${mbetur} të tjerë`}`;
}
/** The reasons that speak of "this file" or "this book", for more than one of them: why, and what to do. */
const PER_SHUME: Readonly<Record<string, readonly [pse: string, pastaj?: string]>> = {
  [GABIM_JO_LIBER]: ['nuk janë PDF ose EPUB'],
  [GABIM_SHUME_I_MADH]: ['janë shumë të mëdhenj për tani (kufiri është 40 MB)'],
  [GABIM_LEXIMI]: ['nuk mund të hapen', 'Ruaji në telefon, pastaj provo përsëri.'],
  'Libri nuk u ruajt. Provo përsëri.': ['nuk u ruajtën', 'Provo përsëri.'],
  'Ky libër është i kyçur nga dyqani ku u ble dhe nuk hapet këtu.': ['janë të kyçur nga dyqani ku u blenë dhe nuk hapen këtu'],
  'Ky skedar EPUB është i dëmtuar ose nuk u shkarkua i tëri. Zgjidh një skedar tjetër.': ['janë të dëmtuar ose nuk u shkarkuan të tërë', 'Zgjidh skedarë të tjerë.'],
};
const iVogel = (t: string): string => `${t.charAt(0).toLowerCase()}${t.slice(1)}`;
/** A reason nobody wrote for many: its first sentence says why, the rest what to do ("S’ka vend në telefon." "Liro rreth 40 MB dhe provo përsëri."). */
function paraDhePas(arsyeja: string): readonly [string, string?] {
  const i = arsyeja.search(/\.(\s|$)/);
  return i < 0 ? [iVogel(arsyeja)] : [iVogel(arsyeja.slice(0, i)), arsyeja.slice(i + 1).trim()];
}

/** "Nuk u shtua «a.docx»: ky skedar nuk është PDF ose EPUB.", and for many first how many and why: "7 skedarë nuk u shtuan, sepse nuk janë PDF ose
 *  EPUB: «a.docx», «b.zip» dhe 5 të tjerë." The names are the ones the reader chose; files with one reason stand together. */
export function fjaliaEDeshtimeve(deshtuan: PerfundimiIShtimit['deshtuan']): string {
  const grupet = new Map<string, { arsyeja: string | null; emrat: string[] }>();
  for (const { emri, arsyeja: a } of deshtuan) {
    const arsyeja = a === MESAZHET.gabimShtimi ? null : a; // it says only what the sentence says by itself
    const celesi = (arsyeja ?? '').replace(/\d+/g, '#'); // "Liro rreth 30 MB" and "rreth 40 MB" are one reason
    const g = grupet.get(celesi);
    if (g) { g.emrat.push(emri); g.arsyeja = arsyeja; } else grupet.set(celesi, { arsyeja, emrat: [emri] });
  }
  return [...grupet.values()].map(({ arsyeja, emrat }) => {
    if (emrat.length === 1) return `Nuk u shtua ${renditja(emrat)}${arsyeja === null ? '. Provo përsëri.' : `: ${iVogel(meRrugedalje(arsyeja)!)}`}`;
    const [pse, pastaj] = arsyeja === null ? [null, 'Provo përsëri.'] : PER_SHUME[arsyeja] ?? paraDhePas(arsyeja);
    return `${emrat.length} skedarë nuk u shtuan${pse === null ? '' : `, sepse ${pse}`}: ${renditja(emrat)}.${pastaj ? ` ${pastaj}` : ''}`;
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
